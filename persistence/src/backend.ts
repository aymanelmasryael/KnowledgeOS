/**
 * Persistence Backend Interface
 *
 * Abstract contract that every storage backend must implement.
 * Aligned with Persistence Backend Interface Specification (Document 8.4).
 *
 * @see specs/Persistence-Backend-Interface-Specification.md
 */

import type {
  BackendConfig,
  BackendType,
  ISOTimestamp,
  PersistedEvent,
  PersistenceSnapshot,
  UUID,
} from "./types.js";

// ─── Backend Capabilities ────────────────────────────────────

export interface BackendCapabilities {
  readonly supportsTransactions: boolean;
  readonly supportsSnapshots: boolean;
  readonly supportsEvents: boolean;
  readonly supportsAtomicWrite: boolean;
  readonly supportsCompression: boolean;
  readonly supportsEncryption: boolean;
  readonly supportsStreaming: boolean;
  readonly maxSnapshotSize: number | null;
  readonly maxEventLogSize: number | null;
  readonly persistentStorage: boolean;
}

// ─── Backend Health ──────────────────────────────────────────

export type HealthStatus = "healthy" | "degraded" | "unhealthy";

export interface BackendHealth {
  readonly status: HealthStatus;
  readonly backend: BackendType;
  readonly lastWrite: ISOTimestamp | null;
  readonly lastRead: ISOTimestamp | null;
  readonly error: string | null;
}

// ─── Result Types ────────────────────────────────────────────

export interface BackendError {
  readonly code: string;
  readonly message: string;
  readonly retryable: boolean;
  readonly context?: Record<string, unknown>;
}

export interface InitResult {
  readonly success: boolean;
  readonly backend: BackendType;
  readonly initializedAt: ISOTimestamp;
  readonly error?: BackendError;
}

export interface SaveResult {
  readonly success: boolean;
  readonly bytesWritten: number;
  readonly persistedAt: ISOTimestamp;
  readonly error?: BackendError;
}

export interface LoadResult {
  readonly success: boolean;
  readonly snapshot: PersistenceSnapshot | null;
  readonly loadedAt: ISOTimestamp;
  readonly bytesRead: number;
  readonly error?: BackendError;
}

export interface AppendEventResult {
  readonly success: boolean;
  readonly eventId: UUID;
  readonly appendedAt: ISOTimestamp;
  readonly error?: BackendError;
}

export interface LoadEventsResult {
  readonly success: boolean;
  readonly events: PersistedEvent[];
  readonly loadedAt: ISOTimestamp;
  readonly eventCount: number;
  readonly error?: BackendError;
}

export interface ClearResult {
  readonly success: boolean;
  readonly clearedAt: ISOTimestamp;
  readonly error?: BackendError;
}

export interface CloseResult {
  readonly success: boolean;
  readonly closedAt: ISOTimestamp;
  readonly error?: BackendError;
}

// ─── Backend Lifecycle State ─────────────────────────────────

export type BackendLifecycleState = "created" | "connected" | "disconnected";

// ─── PersistenceBackend Interface ────────────────────────────

export interface PersistenceBackend {
  /** Initialize the backend and establish connection */
  init(config: BackendConfig): Promise<InitResult>;

  /** Persist a complete snapshot atomically */
  save(snapshot: PersistenceSnapshot): Promise<SaveResult>;

  /** Retrieve the persisted snapshot (or null if none) */
  load(): Promise<LoadResult>;

  /** Append a single event to the event log */
  appendEvent(event: PersistedEvent): Promise<AppendEventResult>;

  /** Retrieve all persisted events in insertion order */
  loadEvents(): Promise<LoadEventsResult>;

  /** Remove all persisted data (snapshot + events) */
  clear(): Promise<ClearResult>;

  /** Report backend health status (non-blocking) */
  health(): Promise<BackendHealth>;

  /** Disconnect and release resources */
  close(): Promise<CloseResult>;

  /** Get backend capabilities */
  getCapabilities(): BackendCapabilities;

  /** Get backend lifecycle state */
  getLifecycleState(): BackendLifecycleState;
}
