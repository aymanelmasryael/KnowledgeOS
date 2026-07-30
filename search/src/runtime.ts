/**
 * Search Runtime
 *
 * Core state machine managing search lifecycle, indexing, and queries.
 *
 * @see specs/Search-Runtime-Specification.md
 */

import type {
  ISOTimestamp,
  SearchDocument,
  SearchField,
  SearchIndex,
  SearchIndexMetadata,
  SearchResult,
  SearchQuery,
  SuggestQuery,
  Suggestion,
  CountQuery,
  SearchMetadata,
  SearchConfig,
  SearchRuntimeState,
  ConsistencyState,
  GraphReadAdapter,
  GraphEntity,
  EntityType,
} from "./types.js";
import { createUUID } from "./types.js";
import { IndexStore } from "./index-store.js";
import { StandardTokenizer } from "./tokenizer.js";
import type { Tokenizer } from "./tokenizer.js";
import { TfIdfScorer } from "./scorer.js";
import type { Scorer } from "./scorer.js";
import { searchError } from "./errors.js";
import type { SearchEvent } from "./events.js";

// ─── Search Runtime ──────────────────────────────────────────

export class SearchRuntime {
  private _state: SearchRuntimeState = "Uninitialized";
  private _store: IndexStore;
  private _tokenizer: Tokenizer;
  private _scorer: Scorer;
  private _graphAdapter: GraphReadAdapter | null = null;
  private _config: SearchConfig | null = null;
  private _index: SearchIndex | null = null;
  private _indexMetadata: SearchIndexMetadata | null = null;
  private _eventSubscribers = new Map<string, Set<(event: SearchEvent) => void>>();
  private _globalSubscribers = new Set<(event: SearchEvent) => void>();
  private _eventQueue: SearchEvent[] = [];
  private _initializedAt: ISOTimestamp | null = null;
  private _totalQueries = 0;
  private _totalQueryTimeMs = 0;

  constructor() {
    this._store = new IndexStore();
    this._tokenizer = new StandardTokenizer();
    this._scorer = new TfIdfScorer();
  }

  // ── Lifecycle ────────────────────────────────────────────

  get state(): SearchRuntimeState {
    return this._state;
  }

  get index(): SearchIndex | null {
    return this._index;
  }

  get isReady(): boolean {
    return this._state === "Ready" || this._state === "Updating";
  }

  initialize(config: SearchConfig, graphAdapter: GraphReadAdapter): SearchIndex {
    if (this._state !== "Uninitialized") {
      throw searchError("ALREADY_INITIALIZED", "Search runtime is already initialized");
    }

    this._config = config;
    this._graphAdapter = graphAdapter;
    this._state = "Initializing";

    const indexId = createUUID();
    const now = new Date().toISOString();
    this._index = {
      id: indexId,
      name: config.indexName ?? "default",
      graphId: config.graphId,
      documentCount: 0,
      fieldNames: [],
      state: "building",
      createdAt: now,
      lastUpdatedAt: now,
      schemaVersion: "1.0.0",
    };

    this._indexMetadata = {
      indexId,
      totalDocuments: 0,
      totalTokens: 0,
      totalFieldEntries: 0,
      indexSizeBytes: 0,
      averageDocumentSize: 0,
      lastQueryTime: null,
      averageQueryTimeMs: 0,
      queryCount: 0,
      errorCount: 0,
      consistencyState: "synchronized",
    };

    this.buildIndex(graphAdapter);
    this._index = { ...this._index, state: "ready" };
    this._state = "Ready";
    this._initializedAt = now;

    return this._index;
  }

  shutdown(): void {
    if (this._state === "Closed") return;
    this.processEventQueue();
    this._state = "Closed";
    this._graphAdapter = null;
  }

  suspend(): void {
    this.requireReady();
    this._state = "Suspended";
  }

  resume(): void {
    if (this._state !== "Suspended") {
      throw searchError("SEARCH_INTERNAL_ERROR", "Can only resume from Suspended state");
    }
    this._state = "Ready";
  }

  private requireReady(): void {
    if (this._state !== "Ready" && this._state !== "Updating") {
      throw searchError(
        this._state === "Uninitialized" ? "NOT_INITIALIZED" : "INDEX_UNAVAILABLE",
        `Search runtime is in state "${this._state}"; expected Ready or Updating`,
      );
    }
  }

  // ── Index Building ───────────────────────────────────────

  buildIndex(adapter: GraphReadAdapter): void {
    const nodes = adapter.getNodes();
    for (const node of nodes) {
      const doc = this.createDocumentFromEntity(node, "Node");
      this._store.addDocument(doc);
    }

    const edges = adapter.getEdges();
    for (const edge of edges) {
      const doc = this.createDocumentFromEntity(edge, "Edge");
      this._store.addDocument(doc);
    }

    this.updateIndexMetadata();
  }

  rebuildIndex(): void {
    this.requireReady();
    this._state = "Rebuilding";
    if (this._index !== null) {
      this._index = { ...this._index, state: "building" };
    }

    this._store.clear();
    if (this._graphAdapter !== null) {
      this.buildIndex(this._graphAdapter);
    }

    if (this._index !== null) {
      this._index = { ...this._index, state: "ready" };
    }
    this._state = "Ready";
  }

  clearIndex(): number {
    this.requireReady();
    const count = this._store.clear();
    this.updateIndexMetadata();
    return count;
  }

  // ── Event Processing ─────────────────────────────────────

  handleEvent(event: SearchEvent): void {
    if (this._state === "Closed") return;
    this._eventQueue.push(event);
    if (this._state === "Ready") {
      this.processEventQueue();
    }
  }

  private processEventQueue(): void {
    while (this._eventQueue.length > 0) {
      const event = this._eventQueue.shift()!;
      this.processEvent(event);
    }
  }

  private processEvent(event: SearchEvent): void {
    switch (event.eventType) {
      case "DocumentIndexed":
      case "DocumentReindexed": {
        if (this._graphAdapter === null) break;
        const entityId = event.payload.entityId;
        const entity = this._graphAdapter.getNode(entityId) ?? this._graphAdapter.getEdge(entityId);
        if (entity !== undefined) {
          const existing = this._store.getDocumentByEntity(entityId);
          if (existing !== undefined) {
            this._store.removeDocument(existing.id);
          }
          const entityType: EntityType = this._graphAdapter.hasNode(entityId) ? "Node" : "Edge";
          const doc = this.createDocumentFromEntity(entity, entityType);
          this._store.addDocument(doc);
        }
        break;
      }
      case "DocumentRemoved": {
        const existing = this._store.getDocumentByEntity(event.payload.entityId);
        if (existing !== undefined) {
          this._store.removeDocument(existing.id);
        }
        break;
      }
    }
    this.updateIndexMetadata();
    this.emitEvent(event);
  }

  // ── Search Operations ────────────────────────────────────

  search(query: SearchQuery): { results: SearchResult[]; metadata: SearchMetadata } {
    this.requireReady();
    const startTime = Date.now();

    const queryTokens = this._tokenizer.tokenize(query.query);
    const tokenTexts = queryTokens.map((t) => t.text);

    const allDocs = this._store.getAllDocuments();
    const filteredDocs = this.applyFilters(allDocs, query.filters);

    const results: SearchResult[] = [];
    const maxResults = query.options?.maxResults ?? this._config?.maxResults ?? 100;
    const offset = query.options?.offset ?? 0;

    for (const doc of filteredDocs) {
      const relevance = this._scorer.score(doc, tokenTexts, filteredDocs.length);

      if (relevance.rawScore > 0) {
        const matchedFields = this.findMatchedFields(doc, tokenTexts);
        const highlights = query.options?.includeHighlights !== false
          ? this.generateHighlights(doc, tokenTexts, query.options?.highlightTag)
          : {};

        results.push({
          documentId: doc.id,
          entityId: doc.entityId,
          entityType: doc.entityType,
          score: relevance.normalizedScore,
          matchedFields,
          highlights,
          relevanceMetadata: relevance,
        });
      }
    }

    results.sort((a, b) => b.score - a.score);

    const paginatedResults = results.slice(offset, offset + maxResults);
    const queryTimeMs = Date.now() - startTime;

    this._totalQueries++;
    this._totalQueryTimeMs += queryTimeMs;

    if (this._indexMetadata !== null) {
      this._indexMetadata = {
        ...this._indexMetadata,
        lastQueryTime: new Date().toISOString(),
        queryCount: this._totalQueries,
        averageQueryTimeMs: this._totalQueryTimeMs / this._totalQueries,
      };
    }

    return {
      results: paginatedResults,
      metadata: {
        count: paginatedResults.length,
        totalMatches: results.length,
        truncated: offset + maxResults < results.length,
        queryTimeMs,
        indexState: this._indexMetadata?.consistencyState ?? "synchronized",
      },
    };
  }

  suggest(query: SuggestQuery): Suggestion[] {
    this.requireReady();
    const allDocs = this._store.getAllDocuments();
    const suggestions: Suggestion[] = [];
    const maxSuggestions = query.maxSuggestions ?? 10;

    for (const doc of allDocs) {
      for (const [fieldName, field] of Object.entries(doc.fields)) {
        if (field.type !== "text" && field.type !== "keyword") continue;
        if (typeof field.value !== "string") continue;

        const fieldValue = field.value.toLowerCase();
        if (fieldValue.startsWith(query.prefix.toLowerCase())) {
          suggestions.push({
            text: field.value,
            field: fieldName,
            score: 1.0,
          });
        }
      }
    }

    return suggestions
      .sort((a, b) => b.score - a.score)
      .slice(0, maxSuggestions);
  }

  count(query: CountQuery): number {
    this.requireReady();
    const allDocs = this._store.getAllDocuments();
    const filteredDocs = this.applyFilters(allDocs, query.filters);

    if (!query.query || query.query.length === 0) {
      return filteredDocs.length;
    }

    const queryTokens = this._tokenizer.tokenize(query.query);
    const tokenTexts = queryTokens.map((t) => t.text);

    let count = 0;
    for (const doc of filteredDocs) {
      const relevance = this._scorer.score(doc, tokenTexts, filteredDocs.length);
      if (relevance.rawScore > 0) count++;
    }
    return count;
  }

  // ── Health & Status ──────────────────────────────────────

  health(): {
    status: string;
    initialized: boolean;
    indexCount: number;
    consistencyState: ConsistencyState;
    lastQueryTime: ISOTimestamp | null;
    errors: string[];
  } {
    return {
      status: this._state === "Ready" || this._state === "Updating" ? "healthy" : "degraded",
      initialized: this._state !== "Uninitialized",
      indexCount: this._index !== null ? 1 : 0,
      consistencyState: this._indexMetadata?.consistencyState ?? "synchronized",
      lastQueryTime: this._indexMetadata?.lastQueryTime ?? null,
      errors: [],
    };
  }

  getStatus(): {
    initialized: boolean;
    indexCount: number;
    queueDepth: number;
    uptime: number;
  } {
    return {
      initialized: this._state !== "Uninitialized",
      indexCount: this._index !== null ? 1 : 0,
      queueDepth: this._eventQueue.length,
      uptime: this._initializedAt !== null
        ? Date.now() - new Date(this._initializedAt).getTime()
        : 0,
    };
  }

  statistics(): {
    totalQueries: number;
    totalResults: number;
    averageQueryTimeMs: number;
    averageResultsPerQuery: number;
    indexCount: number;
    totalDocuments: number;
    totalTokens: number;
  } {
    return {
      totalQueries: this._totalQueries,
      totalResults: 0,
      averageQueryTimeMs: this._totalQueries > 0
        ? this._totalQueryTimeMs / this._totalQueries
        : 0,
      averageResultsPerQuery: 0,
      indexCount: this._index !== null ? 1 : 0,
      totalDocuments: this._store.getDocumentCount(),
      totalTokens: this._store.getInvertedIndexSize(),
    };
  }

  // ── Event System ─────────────────────────────────────────

  subscribe(type: string, handler: (event: SearchEvent) => void): () => void {
    let subs = this._eventSubscribers.get(type);
    if (subs === undefined) {
      subs = new Set();
      this._eventSubscribers.set(type, subs);
    }
    subs.add(handler);
    return () => { subs!.delete(handler); };
  }

  subscribeAll(handler: (event: SearchEvent) => void): () => void {
    this._globalSubscribers.add(handler);
    return () => { this._globalSubscribers.delete(handler); };
  }

  private emitEvent(event: SearchEvent): void {
    const typeSubs = this._eventSubscribers.get(event.eventType);
    if (typeSubs !== undefined) {
      for (const handler of typeSubs) handler(event);
    }
    for (const handler of this._globalSubscribers) handler(event);
  }

  // ── Internal Helpers ─────────────────────────────────────

  private createDocumentFromEntity(entity: GraphEntity, entityType: EntityType): SearchDocument {
    const docId = createUUID();
    const fields: Record<string, SearchField> = {};

    for (const [key, value] of Object.entries(entity.properties)) {
      const fieldType = this.inferFieldType(value);
      const field: SearchField = {
        name: key,
        value,
        tokens: fieldType === "text" && typeof value === "string"
          ? this._tokenizer.tokenize(value)
          : [],
        type: fieldType,
        searchable: fieldType === "text" || fieldType === "keyword",
        sortable: fieldType !== "text",
        boost: 1.0,
      };
      fields[key] = field;
    }

    return {
      id: docId,
      entityId: entity.id,
      entityType,
      graphId: this._config?.graphId ?? "",
      fields,
      labels: [...entity.labels],
      version: 1,
    };
  }

  private inferFieldType(value: unknown): "text" | "keyword" | "number" | "boolean" | "date" {
    if (typeof value === "string") return "text";
    if (typeof value === "number") return "number";
    if (typeof value === "boolean") return "boolean";
    return "keyword";
  }

  private applyFilters(
    docs: SearchDocument[],
    filters?: { labels?: string[]; properties?: Record<string, unknown>; entityType?: EntityType | "any" },
  ): SearchDocument[] {
    if (filters === undefined) return docs;

    return docs.filter((doc) => {
      if (filters.entityType !== undefined && filters.entityType !== "any") {
        if (doc.entityType !== filters.entityType) return false;
      }

      if (filters.labels !== undefined && filters.labels.length > 0) {
        for (const label of filters.labels) {
          if (!doc.labels.includes(label)) return false;
        }
      }

      if (filters.properties !== undefined) {
        for (const [key, value] of Object.entries(filters.properties)) {
          if (doc.fields[key] === undefined) return false;
          if (doc.fields[key]!.value !== value) return false;
        }
      }

      return true;
    });
  }

  private findMatchedFields(doc: SearchDocument, tokenTexts: string[]): string[] {
    const matched = new Set<string>();
    for (const [fieldName, field] of Object.entries(doc.fields)) {
      if (field.type !== "text") continue;
      for (const token of field.tokens) {
        if (tokenTexts.includes(token.text)) {
          matched.add(fieldName);
          break;
        }
      }
    }
    return Array.from(matched);
  }

  private generateHighlights(
    doc: SearchDocument,
    tokenTexts: string[],
    tag: string = "<em>",
  ): Record<string, string> {
    const highlights: Record<string, string> = {};
    for (const [fieldName, field] of Object.entries(doc.fields)) {
      if (field.type !== "text" || typeof field.value !== "string") continue;

      let highlighted = field.value;
      for (const token of tokenTexts) {
        const regex = new RegExp(`\\b${token}\\b`, "gi");
        highlighted = highlighted.replace(regex, `${tag}$&${tag.replace("<", "</")}`);
      }
      if (highlighted !== field.value) {
        highlights[fieldName] = highlighted;
      }
    }
    return highlights;
  }

  private updateIndexMetadata(): void {
    if (this._indexMetadata === null) return;
    this._indexMetadata = {
      ...this._indexMetadata,
      totalDocuments: this._store.getDocumentCount(),
      totalTokens: this._store.getInvertedIndexSize(),
      totalFieldEntries: this._store.getFieldIndexSize(),
    };
    if (this._index !== null) {
      this._index = {
        ...this._index,
        documentCount: this._store.getDocumentCount(),
        fieldNames: this._store.getFieldNames(),
        lastUpdatedAt: new Date().toISOString(),
      };
    }
  }
}
