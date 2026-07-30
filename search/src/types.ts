/**
 * Search & Indexing Data Model Types
 *
 * Canonical types for the Search subsystem.
 * Aligned with Search Data Model Specification (Document 9.2).
 *
 * @see specs/Search-Data-Model-Specification.md
 */

// ─── Identity ────────────────────────────────────────────────

export type UUID = string;

export function createUUID(): UUID {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export type ISOTimestamp = string;

// ─── SearchToken ─────────────────────────────────────────────

export interface SearchToken {
  readonly text: string;
  readonly position: number;
  readonly startOffset: number;
  readonly endOffset: number;
  readonly termFrequency: number;
}

// ─── SearchField ─────────────────────────────────────────────

export type SearchFieldType = "text" | "keyword" | "number" | "boolean" | "date";

export interface SearchField {
  readonly name: string;
  readonly value: unknown;
  readonly tokens: SearchToken[];
  readonly type: SearchFieldType;
  readonly searchable: boolean;
  readonly sortable: boolean;
  readonly boost: number;
}

// ─── SearchDocument ──────────────────────────────────────────

export type EntityType = "Node" | "Edge";

export interface SearchDocument {
  readonly id: UUID;
  readonly entityId: UUID;
  readonly entityType: EntityType;
  readonly graphId: UUID;
  readonly fields: Record<string, SearchField>;
  readonly labels: string[];
  readonly version: number;
}

// ─── InvertedIndexEntry ──────────────────────────────────────

export interface InvertedIndexEntry {
  readonly tokenText: string;
  readonly documentIds: UUID[];
  readonly documentFrequency: number;
  readonly totalTermFrequency: number;
}

// ─── FieldIndexEntry ─────────────────────────────────────────

export interface FieldIndexEntry {
  readonly fieldName: string;
  readonly fieldValue: string;
  readonly documentIds: UUID[];
  readonly documentFrequency: number;
}

// ─── SearchIndex ─────────────────────────────────────────────

export type IndexState = "building" | "ready" | "updating" | "stale" | "error";

export interface SearchIndex {
  readonly id: UUID;
  readonly name: string;
  readonly graphId: UUID;
  readonly documentCount: number;
  readonly fieldNames: string[];
  readonly state: IndexState;
  readonly createdAt: ISOTimestamp;
  readonly lastUpdatedAt: ISOTimestamp;
  readonly schemaVersion: string;
}

// ─── Search Index Metadata ───────────────────────────────────

export type ConsistencyState = "synchronized" | "updating" | "rebuilding" | "stale";

export interface SearchIndexMetadata {
  readonly indexId: UUID;
  readonly totalDocuments: number;
  readonly totalTokens: number;
  readonly totalFieldEntries: number;
  readonly indexSizeBytes: number;
  readonly averageDocumentSize: number;
  readonly lastQueryTime: ISOTimestamp | null;
  readonly averageQueryTimeMs: number;
  readonly queryCount: number;
  readonly errorCount: number;
  readonly consistencyState: ConsistencyState;
}

// ─── Search Relevance ────────────────────────────────────────

export interface SearchRelevanceMetadata {
  readonly algorithm: string;
  readonly rawScore: number;
  readonly normalizedScore: number;
  readonly fieldScores: Record<string, number>;
  readonly termFrequency: number;
  readonly documentFrequency: number;
  readonly fieldBoosts: Record<string, number>;
  readonly freshnessBoost: number;
}

// ─── SearchResult ────────────────────────────────────────────

export interface SearchResult {
  readonly documentId: UUID;
  readonly entityId: UUID;
  readonly entityType: EntityType;
  readonly score: number;
  readonly matchedFields: string[];
  readonly highlights: Record<string, string>;
  readonly relevanceMetadata: SearchRelevanceMetadata;
}

// ─── Search Query ────────────────────────────────────────────

export interface SearchFilters {
  readonly labels?: string[];
  readonly properties?: Record<string, unknown>;
  readonly entityType?: EntityType | "any";
}

export interface SearchOptions {
  readonly fuzzy?: boolean;
  readonly fuzzyDistance?: number;
  readonly phrase?: boolean;
  readonly operator?: "and" | "or";
  readonly maxResults?: number;
  readonly offset?: number;
  readonly orderBy?: "score" | "relevance" | "freshness";
  readonly orderDirection?: "asc" | "desc";
  readonly includeHighlights?: boolean;
  readonly highlightTag?: string;
}

export interface SearchQuery {
  readonly query: string;
  readonly fields?: string[];
  readonly filters?: SearchFilters;
  readonly options?: SearchOptions;
}

// ─── Suggest Query ───────────────────────────────────────────

export interface SuggestQuery {
  readonly prefix: string;
  readonly fields?: string[];
  readonly maxSuggestions?: number;
  readonly fuzzy?: boolean;
}

export interface Suggestion {
  readonly text: string;
  readonly field: string;
  readonly score: number;
}

// ─── Count Query ─────────────────────────────────────────────

export interface CountQuery {
  readonly query: string;
  readonly filters?: SearchFilters;
}

// ─── Search Metadata ─────────────────────────────────────────

export interface SearchMetadata {
  readonly count: number;
  readonly totalMatches: number;
  readonly truncated: boolean;
  readonly queryTimeMs: number;
  readonly indexState: ConsistencyState;
}

// ─── Runtime States ──────────────────────────────────────────

export type SearchRuntimeState =
  | "Uninitialized"
  | "Initializing"
  | "Ready"
  | "Updating"
  | "Rebuilding"
  | "Suspended"
  | "Closed";

// ─── Configuration ───────────────────────────────────────────

export interface SearchConfig {
  readonly graphId: UUID;
  readonly indexName?: string;
  readonly tokenizer?: string;
  readonly maxResults?: number;
  readonly consistencyMode?: "eventual" | "immediate";
}

// ─── Graph Read Interface (decoupled) ────────────────────────

export interface GraphEntity {
  readonly id: UUID;
  readonly labels: string[];
  readonly properties: Record<string, unknown>;
}

export interface GraphReadAdapter {
  getNode(id: UUID): GraphEntity | undefined;
  getEdge(id: UUID): GraphEntity | undefined;
  getNodes(): GraphEntity[];
  getEdges(): GraphEntity[];
  hasNode(id: UUID): boolean;
  hasEdge(id: UUID): boolean;
}
