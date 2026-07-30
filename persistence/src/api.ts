/**
 * Persistence API — Public surface for other platform components
 *
 * The API delegates to the Persistence Runtime and Backend.
 * Aligned with Persistence API Specification (Document 8.5).
 *
 * @see specs/Persistence-API-Specification.md
 */

import type {
  ISOTimestamp,
  PersistedEvent,
  PersistenceConfig,
  PersistenceSnapshot,
} from "./types.js";
import type { BackendHealth, PersistenceBackend } from "./backend.js";
import type { BackendType } from "./types.js";
import { PersistenceRuntime } from "./runtime.js";
import type { RuntimeState } from "./runtime.js";
import type { PersistenceErrorCode } from "./errors.js";

// ─── API Result Types ────────────────────────────────────────

export interface ApiError {
  readonly code: PersistenceErrorCode;
  readonly message: string;
  readonly retryable: boolean;
  readonly context?: Record<string, unknown>;
}

export interface InitializeResult {
  readonly success: boolean;
  readonly backend: BackendType;
  readonly initializedAt: ISOTimestamp;
  readonly persistenceId: string;
  readonly error?: ApiError;
}

export interface ShutdownResult {
  readonly success: boolean;
  readonly closedAt: ISOTimestamp;
  readonly finalSnapshot: boolean;
  readonly pendingOperations: number;
  readonly error?: ApiError;
}

export interface SaveApiResult {
  readonly success: boolean;
  readonly persistedAt: ISOTimestamp;
  readonly bytesWritten: number;
  readonly error?: ApiError;
}

export interface LoadApiResult {
  readonly success: boolean;
  readonly snapshot: PersistenceSnapshot | null;
  readonly loadedAt: ISOTimestamp;
  readonly bytesRead: number;
  readonly error?: ApiError;
}

export interface CreateSnapshotResult {
  readonly success: boolean;
  readonly snapshotId: string;
  readonly createdAt: ISOTimestamp;
  readonly bytesWritten: number;
  readonly nodeCount: number;
  readonly edgeCount: number;
  readonly error?: ApiError;
}

export interface SaveEventApiResult {
  readonly success: boolean;
  readonly eventId: string;
  readonly appendedAt: ISOTimestamp;
  readonly eventLogSize: number;
  readonly error?: ApiError;
}

export interface LoadEventsApiResult {
  readonly success: boolean;
  readonly events: PersistedEvent[];
  readonly loadedAt: ISOTimestamp;
  readonly eventCount: number;
  readonly error?: ApiError;
}

export interface HealthApiResult {
  readonly success: boolean;
  readonly status: BackendHealth["status"];
  readonly backend: BackendType;
  readonly lastWrite: ISOTimestamp | null;
  readonly lastRead: ISOTimestamp | null;
  readonly error: string | null;
  readonly checkedAt: ISOTimestamp;
}

export interface StatusApiResult {
  readonly success: boolean;
  readonly initialized: boolean;
  readonly backend: BackendType | null;
  readonly durabilityMode: string;
  readonly queueDepth: number;
  readonly uptime: number;
}

export interface ClearApiResult {
  readonly success: boolean;
  readonly clearedAt: ISOTimestamp;
  readonly error?: ApiError;
}

export interface StatisticsApiResult {
  readonly success: boolean;
  readonly snapshotExists: boolean;
  readonly snapshotSize: number;
  readonly totalSaves: number;
  readonly totalLoads: number;
  readonly totalEvents: number;
  readonly retrievedAt: ISOTimestamp;
}

// ─── Persistence API ─────────────────────────────────────────

export class PersistenceAPI {
  private runtime: PersistenceRuntime;
  private persistenceId: string | null = null;
  private config: PersistenceConfig | null = null;
  private totalSaves = 0;
  private totalLoads = 0;
  private totalEvents = 0;

  constructor(retryConfig?: ConstructorParameters<typeof PersistenceRuntime>[0]) {
    this.runtime = new PersistenceRuntime(retryConfig);
  }

  // ─── Initialize ────────────────────────────────────────────

  async initialize(
    backend: PersistenceBackend,
    config?: Partial<PersistenceConfig>,
  ): Promise<InitializeResult> {
    if (this.runtime.getState() !== "uninitialized") {
      return {
        success: false,
        backend: "memory",
        initializedAt: new Date().toISOString(),
        persistenceId: this.persistenceId ?? "",
        error: {
          code: "ALREADY_INITIALIZED",
          message: "Persistence subsystem already initialized",
          retryable: false,
        },
      };
    }

    const fullConfig: PersistenceConfig = {
      backend: "memory",
      durabilityMode: config?.durabilityMode ?? "immediate",
      snapshotOnCommit: config?.snapshotOnCommit ?? true,
      ...config,
    };

    this.config = fullConfig;

    const result = await this.runtime.init(backend, { backend: fullConfig.backend });

    if (!result.success) {
      return {
        success: false,
        backend: fullConfig.backend,
        initializedAt: new Date().toISOString(),
        persistenceId: "",
        error: result.error
          ? {
              code: result.error.code,
              message: result.error.message,
              retryable: result.error.retryable,
            }
          : undefined,
      };
    }

    this.persistenceId = crypto.randomUUID();

    return {
      success: true,
      backend: fullConfig.backend,
      initializedAt: new Date().toISOString(),
      persistenceId: this.persistenceId,
    };
  }

  // ─── Shutdown ──────────────────────────────────────────────

  async shutdown(): Promise<ShutdownResult> {
    const result = await this.runtime.close();

    return {
      success: result.success,
      closedAt: new Date().toISOString(),
      finalSnapshot: false,
      pendingOperations: this.runtime.getQueueDepth(),
      error: result.error
        ? {
            code: result.error.code,
            message: result.error.message,
            retryable: result.error.retryable,
          }
        : undefined,
    };
  }

  // ─── Save ──────────────────────────────────────────────────

  async save(snapshot: PersistenceSnapshot): Promise<SaveApiResult> {
    const result = await this.runtime.save(snapshot);

    if (result.success) {
      this.totalSaves++;
    }

    return {
      success: result.success,
      persistedAt: result.data?.persistedAt ?? new Date().toISOString(),
      bytesWritten: result.data?.bytesWritten ?? 0,
      error: result.error
        ? {
            code: result.error.code,
            message: result.error.message,
            retryable: result.error.retryable,
          }
        : undefined,
    };
  }

  // ─── Load ──────────────────────────────────────────────────

  async load(): Promise<LoadApiResult> {
    const result = await this.runtime.load();

    if (result.success) {
      this.totalLoads++;
    }

    return {
      success: result.success,
      snapshot: result.data?.snapshot ?? null,
      loadedAt: new Date().toISOString(),
      bytesRead: result.data?.bytesRead ?? 0,
      error: result.error
        ? {
            code: result.error.code,
            message: result.error.message,
            retryable: result.error.retryable,
          }
        : undefined,
    };
  }

  // ─── Create Snapshot ───────────────────────────────────────

  async createSnapshot(
    snapshot: PersistenceSnapshot,
  ): Promise<CreateSnapshotResult> {
    const result = await this.runtime.save(snapshot);

    if (result.success) {
      this.totalSaves++;
    }

    return {
      success: result.success,
      snapshotId: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      bytesWritten: result.data?.bytesWritten ?? 0,
      nodeCount: snapshot.nodes.length,
      edgeCount: snapshot.edges.length,
      error: result.error
        ? {
            code: result.error.code,
            message: result.error.message,
            retryable: result.error.retryable,
          }
        : undefined,
    };
  }

  // ─── Save Event ────────────────────────────────────────────

  async saveEvent(event: PersistedEvent): Promise<SaveEventApiResult> {
    const result = await this.runtime.saveEvent(event);

    if (result.success) {
      this.totalEvents++;
    }

    return {
      success: result.success,
      eventId: result.data?.eventId ?? "",
      appendedAt: new Date().toISOString(),
      eventLogSize: this.totalEvents,
      error: result.error
        ? {
            code: result.error.code,
            message: result.error.message,
            retryable: result.error.retryable,
          }
        : undefined,
    };
  }

  // ─── Load Events ───────────────────────────────────────────

  async loadEvents(): Promise<LoadEventsApiResult> {
    const result = await this.runtime.loadEvents();

    return {
      success: result.success,
      events: result.data?.events ?? [],
      loadedAt: new Date().toISOString(),
      eventCount: result.data?.eventCount ?? 0,
      error: result.error
        ? {
            code: result.error.code,
            message: result.error.message,
            retryable: result.error.retryable,
          }
        : undefined,
    };
  }

  // ─── Health ────────────────────────────────────────────────

  async health(): Promise<HealthApiResult> {
    const health = await this.runtime.health();

    return {
      success: true,
      status: health.status,
      backend: health.backend,
      lastWrite: health.lastWrite,
      lastRead: health.lastRead,
      error: health.error,
      checkedAt: new Date().toISOString(),
    };
  }

  // ─── Status ────────────────────────────────────────────────

  status(): StatusApiResult {
    const state = this.runtime.getState();

    return {
      success: true,
      initialized: state !== "uninitialized" && state !== "closed",
      backend: this.config?.backend ?? null,
      durabilityMode: this.config?.durabilityMode ?? "immediate",
      queueDepth: this.runtime.getQueueDepth(),
      uptime: this.runtime.getUptime(),
    };
  }

  // ─── Clear ─────────────────────────────────────────────────

  async clear(): Promise<ClearApiResult> {
    const result = await this.runtime.clear();

    return {
      success: result.success,
      clearedAt: new Date().toISOString(),
      error: result.error
        ? {
            code: result.error.code,
            message: result.error.message,
            retryable: result.error.retryable,
          }
        : undefined,
    };
  }

  // ─── Statistics ────────────────────────────────────────────

  async statistics(): Promise<StatisticsApiResult> {
    return {
      success: true,
      snapshotExists: this.totalSaves > 0,
      snapshotSize: 0,
      totalSaves: this.totalSaves,
      totalLoads: this.totalLoads,
      totalEvents: this.totalEvents,
      retrievedAt: new Date().toISOString(),
    };
  }

  // ─── Accessors ─────────────────────────────────────────────

  getRuntimeState(): RuntimeState {
    return this.runtime.getState();
  }
}
