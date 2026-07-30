/**
 * Search & Indexing Event Types
 *
 * @see specs/Search-Architecture-Specification.md §10.1
 */

import type { UUID, ISOTimestamp } from "./types.js";

// ─── Base Event ──────────────────────────────────────────────

export interface SearchEventBase {
  readonly eventId: UUID;
  readonly eventType: string;
  readonly timestamp: ISOTimestamp;
  readonly indexId: UUID;
}

// ─── Index Lifecycle Events ──────────────────────────────────

export interface IndexBuiltEvent extends SearchEventBase {
  readonly eventType: "IndexBuilt";
  readonly payload: {
    readonly indexId: UUID;
    readonly documentCount: number;
  };
}

export interface IndexRebuiltEvent extends SearchEventBase {
  readonly eventType: "IndexRebuilt";
  readonly payload: {
    readonly indexId: UUID;
    readonly documentCount: number;
  };
}

export interface IndexClearedEvent extends SearchEventBase {
  readonly eventType: "IndexCleared";
  readonly payload: {
    readonly indexId: UUID;
    readonly clearedDocuments: number;
  };
}

// ─── Document Events ─────────────────────────────────────────

export interface DocumentIndexedEvent extends SearchEventBase {
  readonly eventType: "DocumentIndexed";
  readonly payload: {
    readonly documentId: UUID;
    readonly entityId: UUID;
    readonly entityType: string;
  };
}

export interface DocumentReindexedEvent extends SearchEventBase {
  readonly eventType: "DocumentReindexed";
  readonly payload: {
    readonly documentId: UUID;
    readonly entityId: UUID;
    readonly version: number;
  };
}

export interface DocumentRemovedEvent extends SearchEventBase {
  readonly eventType: "DocumentRemoved";
  readonly payload: {
    readonly documentId: UUID;
    readonly entityId: UUID;
  };
}

// ─── Query Events ────────────────────────────────────────────

export interface QueryExecutedEvent extends SearchEventBase {
  readonly eventType: "QueryExecuted";
  readonly payload: {
    readonly query: string;
    readonly resultCount: number;
    readonly queryTimeMs: number;
  };
}

// ─── Union Type ──────────────────────────────────────────────

export type SearchEvent =
  | IndexBuiltEvent
  | IndexRebuiltEvent
  | IndexClearedEvent
  | DocumentIndexedEvent
  | DocumentReindexedEvent
  | DocumentRemovedEvent
  | QueryExecutedEvent;

export const SEARCH_EVENT_TYPES = [
  "IndexBuilt",
  "IndexRebuilt",
  "IndexCleared",
  "DocumentIndexed",
  "DocumentReindexed",
  "DocumentRemoved",
  "QueryExecuted",
] as const;

export type SearchEventType = (typeof SEARCH_EVENT_TYPES)[number];
