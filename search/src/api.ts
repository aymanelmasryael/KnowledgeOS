/**
 * Search API
 *
 * Public facade over SearchRuntime. All 12 operations from Document 9.4.
 *
 * @see specs/Search-API-Specification.md
 */

import type {
  SearchIndex,
  SearchQuery,
  SuggestQuery,
  CountQuery,
  SearchResult,
  Suggestion,
  SearchMetadata,
  SearchConfig,
  SearchRuntimeState,
  GraphReadAdapter,
} from "./types.js";
import { SearchRuntime } from "./runtime.js";
import type { SearchEvent } from "./events.js";

// ─── Search API ──────────────────────────────────────────────

export class SearchAPI {
  private _runtime: SearchRuntime;

  constructor(runtime?: SearchRuntime) {
    this._runtime = runtime ?? new SearchRuntime();
  }

  get state(): SearchRuntimeState {
    return this._runtime.state;
  }

  get index(): SearchIndex | null {
    return this._runtime.index;
  }

  // ── Lifecycle ────────────────────────────────────────────

  initialize(config: SearchConfig, graphAdapter: GraphReadAdapter): SearchIndex {
    return this._runtime.initialize(config, graphAdapter);
  }

  shutdown(): void {
    this._runtime.shutdown();
  }

  suspend(): void {
    this._runtime.suspend();
  }

  resume(): void {
    this._runtime.resume();
  }

  // ── Search Operations ────────────────────────────────────

  search(query: SearchQuery): { results: SearchResult[]; metadata: SearchMetadata } {
    return this._runtime.search(query);
  }

  suggest(query: SuggestQuery): Suggestion[] {
    return this._runtime.suggest(query);
  }

  count(query: CountQuery): number {
    return this._runtime.count(query);
  }

  // ── Index Management ─────────────────────────────────────

  buildIndex(adapter: GraphReadAdapter): void {
    this._runtime.buildIndex(adapter);
  }

  rebuildIndex(): void {
    this._runtime.rebuildIndex();
  }

  removeIndex(): void {
    this._runtime.clearIndex();
  }

  clearIndex(): number {
    return this._runtime.clearIndex();
  }

  // ── Health & Status ──────────────────────────────────────

  health(): {
    status: string;
    initialized: boolean;
    indexCount: number;
  } {
    return this._runtime.health();
  }

  searchHealth(): {
    initialized: boolean;
    indexCount: number;
    queueDepth: number;
    uptime: number;
  } {
    return this._runtime.getStatus();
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
    return this._runtime.statistics();
  }

  // ── Events ───────────────────────────────────────────────

  handleEvent(event: SearchEvent): void {
    this._runtime.handleEvent(event);
  }

  subscribe(type: string, handler: (event: SearchEvent) => void): () => void {
    return this._runtime.subscribe(type, handler);
  }

  subscribeAll(handler: (event: SearchEvent) => void): () => void {
    return this._runtime.subscribeAll(handler);
  }
}
