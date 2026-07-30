/**
 * Persistence Data Model Types
 *
 * Canonical types for all persisted Knowledge Graph state.
 * Aligned with Persistence Data Model Specification (Document 8.2).
 *
 * @see specs/Persistence-Data-Model-Specification.md
 */

// ─── Identity ────────────────────────────────────────────────

/** UUID v4 — lowercase hyphenated (RFC 4122) */
export type UUID = string;

/** ISO 8601 UTC timestamp */
export type ISOTimestamp = string;

// ─── Metadata ────────────────────────────────────────────────

export interface MetadataSnapshot {
  readonly createdAt: ISOTimestamp;
  readonly createdBy: UUID;
  readonly modifiedAt: ISOTimestamp;
  readonly modifiedBy: UUID;
  readonly version: number;
  readonly revision: string | null;
}

// ─── Configuration ───────────────────────────────────────────

export interface ConfigurationSnapshot {
  readonly allowSelfLoops: boolean;
}

// ─── Graph Entity ────────────────────────────────────────────

export interface GraphSnapshot {
  readonly id: UUID;
  readonly name: string;
  readonly description: string | null;
  readonly version: string;
  readonly properties: Record<string, unknown>;
  readonly configuration: ConfigurationSnapshot;
  readonly metadata: MetadataSnapshot;
}

// ─── Node Entity ─────────────────────────────────────────────

export interface NodeSnapshot {
  readonly id: UUID;
  readonly objectId: UUID;
  readonly labels: string[];
  readonly properties: Record<string, unknown>;
  readonly metadata: MetadataSnapshot;
}

// ─── Edge Entity ─────────────────────────────────────────────

export interface EdgeSnapshot {
  readonly id: UUID;
  readonly sourceId: UUID;
  readonly targetId: UUID;
  readonly type: string;
  readonly labels: string[];
  readonly properties: Record<string, unknown>;
  readonly metadata: MetadataSnapshot;
}

// ─── Participant Entity ──────────────────────────────────────

export type ParticipantStatus = "Registered" | "Active" | "Deregistered";

export interface ParticipantSnapshot {
  readonly id: UUID;
  readonly status: ParticipantStatus;
  readonly registeredAt: ISOTimestamp;
  readonly activatedAt: ISOTimestamp | null;
  readonly metadata: Record<string, unknown> | null;
}

// ─── Runtime Counters ────────────────────────────────────────

export interface CountersSnapshot {
  readonly nodeCount: number;
  readonly edgeCount: number;
}

// ─── Persisted Event ─────────────────────────────────────────

export interface PersistedEventMetadata {
  readonly causationId: UUID;
  readonly correlationId: UUID;
  readonly schemaVersion: string;
  readonly emittedAt: ISOTimestamp;
}

export interface PersistedEvent {
  readonly eventId: UUID;
  readonly eventType: string;
  readonly timestamp: ISOTimestamp;
  readonly graphId: UUID;
  readonly payload: Record<string, unknown>;
  readonly metadata: PersistedEventMetadata;
}

// ─── Persistence Snapshot (top-level) ────────────────────────

export const CURRENT_FORMAT_VERSION = "1.0.0" as const;

export interface PersistenceSnapshot {
  readonly formatVersion: string;
  readonly graph: GraphSnapshot;
  readonly nodes: NodeSnapshot[];
  readonly edges: EdgeSnapshot[];
  readonly participants: ParticipantSnapshot[];
  readonly counters: CountersSnapshot;
  readonly eventLog?: PersistedEvent[];
}

// ─── Backend Configuration ───────────────────────────────────

export type BackendType = "memory" | "indexeddb" | "file" | "null";

export interface BackendConfig {
  readonly backend: BackendType;
  readonly backendConfig?: Record<string, unknown>;
}

export type DurabilityMode = "immediate" | "deferred" | "snapshot";

export interface PersistenceConfig extends BackendConfig {
  readonly durabilityMode: DurabilityMode;
  readonly snapshotOnCommit: boolean;
}
