/**
 * Persistence Runtime — Lifecycle and operation pipeline
 *
 * Manages the persistence subsystem lifecycle and serializes operations.
 * Aligned with Persistence Runtime Specification (Document 8.3).
 *
 * @see specs/Persistence-Runtime-Specification.md
 */

import type { BackendConfig, PersistedEvent, PersistenceSnapshot } from "./types.js";
import type { PersistenceBackend, BackendHealth } from "./backend.js";
import type { PersistenceErrorCode } from "./errors.js";

// ─── Runtime Lifecycle States ────────────────────────────────

export type RuntimeState = "uninitialized" | "ready" | "busy" | "closed";

// ─── Runtime Result Types ────────────────────────────────────

export interface RuntimeResult<T = void> {
  readonly success: boolean;
  readonly data?: T;
  readonly error?: {
    readonly code: PersistenceErrorCode;
    readonly message: string;
    readonly retryable: boolean;
  };
}

export interface SaveRuntimeResult {
  readonly bytesWritten: number;
  readonly persistedAt: string;
}

export interface LoadRuntimeResult {
  readonly snapshot: PersistenceSnapshot | null;
  readonly bytesRead: number;
}

export interface EventRuntimeResult {
  readonly eventId: string;
}

export interface EventsRuntimeResult {
  readonly events: PersistedEvent[];
  readonly eventCount: number;
}

// ─── Retry Configuration ─────────────────────────────────────

export interface RetryConfig {
  readonly maxRetries: number;
  readonly baseDelayMs: number;
  readonly backoffMultiplier: number;
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelayMs: 100,
  backoffMultiplier: 3,
};

// ─── Persistence Runtime ─────────────────────────────────────

export class PersistenceRuntime {
  private state: RuntimeState = "uninitialized";
  private backend: PersistenceBackend | null = null;
  private retryConfig: RetryConfig;
  private queueDepth = 0;
  private startTime: number | null = null;

  constructor(retryConfig?: Partial<RetryConfig>) {
    this.retryConfig = { ...DEFAULT_RETRY_CONFIG, ...retryConfig };
  }

  getState(): RuntimeState {
    return this.state;
  }

  getQueueDepth(): number {
    return this.queueDepth;
  }

  getUptime(): number {
    return this.startTime ? Date.now() - this.startTime : 0;
  }

  // ─── Initialization ────────────────────────────────────────

  async init(backend: PersistenceBackend, config?: BackendConfig): Promise<RuntimeResult> {
    if (this.state !== "uninitialized") {
      return {
        success: false,
        error: {
          code: "ALREADY_INITIALIZED",
          message: `Persistence runtime is in ${this.state} state`,
          retryable: false,
        },
      };
    }

    try {
      const result = await backend.init(config ?? { backend: "memory" });
      if (!result.success) {
        this.state = "closed";
        return {
          success: false,
          error: {
            code: "BACKEND_UNAVAILABLE",
            message: result.error?.message ?? "Backend init failed",
            retryable: result.error?.retryable ?? false,
          },
        };
      }

      this.backend = backend;
      this.state = "ready";
      this.startTime = Date.now();

      return { success: true };
    } catch (err) {
      this.state = "closed";
      return {
        success: false,
        error: {
          code: "BACKEND_UNAVAILABLE",
          message: err instanceof Error ? err.message : String(err),
          retryable: false,
        },
      };
    }
  }

  // ─── Save ──────────────────────────────────────────────────

  async save(snapshot: PersistenceSnapshot): Promise<RuntimeResult<SaveRuntimeResult>> {
    if (!this.assertReady()) return this.notReadyError<SaveRuntimeResult>();
    if (!this.backend) return this.notReadyError<SaveRuntimeResult>();

    this.state = "busy";
    this.queueDepth++;

    try {
      const result = await this.executeWithRetry(async () => {
        return this.backend!.save(snapshot);
      });

      return {
        success: true,
        data: {
          bytesWritten: result.bytesWritten,
          persistedAt: result.persistedAt,
        },
      };
    } catch (err) {
      return this.toRuntimeError<SaveRuntimeResult>(err, "PERSIST_FAILED");
    } finally {
      this.queueDepth--;
      if (this.state === "busy") {
        this.state = "ready";
      }
    }
  }

  // ─── Load ──────────────────────────────────────────────────

  async load(): Promise<RuntimeResult<LoadRuntimeResult>> {
    if (!this.assertReady()) return this.notReadyError<LoadRuntimeResult>();
    if (!this.backend) return this.notReadyError<LoadRuntimeResult>();

    this.state = "busy";
    this.queueDepth++;

    try {
      const result = await this.executeWithRetry(async () => {
        return this.backend!.load();
      });

      return {
        success: true,
        data: {
          snapshot: result.snapshot,
          bytesRead: result.bytesRead,
        },
      };
    } catch (err) {
      return this.toRuntimeError<LoadRuntimeResult>(err, "BACKEND_UNAVAILABLE");
    } finally {
      this.queueDepth--;
      if (this.state === "busy") {
        this.state = "ready";
      }
    }
  }

  // ─── Save Event ────────────────────────────────────────────

  async saveEvent(event: PersistedEvent): Promise<RuntimeResult<EventRuntimeResult>> {
    if (!this.assertReady()) return this.notReadyError<EventRuntimeResult>();
    if (!this.backend) return this.notReadyError<EventRuntimeResult>();

    this.state = "busy";
    this.queueDepth++;

    try {
      const result = await this.executeWithRetry(async () => {
        return this.backend!.appendEvent(event);
      });

      return {
        success: true,
        data: { eventId: result.eventId },
      };
    } catch (err) {
      return this.toRuntimeError<EventRuntimeResult>(err, "PERSIST_FAILED");
    } finally {
      this.queueDepth--;
      if (this.state === "busy") {
        this.state = "ready";
      }
    }
  }

  // ─── Load Events ───────────────────────────────────────────

  async loadEvents(): Promise<RuntimeResult<EventsRuntimeResult>> {
    if (!this.assertReady()) return this.notReadyError<EventsRuntimeResult>();
    if (!this.backend) return this.notReadyError<EventsRuntimeResult>();

    this.state = "busy";
    this.queueDepth++;

    try {
      const result = await this.executeWithRetry(async () => {
        return this.backend!.loadEvents();
      });

      return {
        success: true,
        data: {
          events: result.events,
          eventCount: result.eventCount,
        },
      };
    } catch (err) {
      return this.toRuntimeError<EventsRuntimeResult>(err, "BACKEND_UNAVAILABLE");
    } finally {
      this.queueDepth--;
      if (this.state === "busy") {
        this.state = "ready";
      }
    }
  }

  // ─── Health ────────────────────────────────────────────────

  async health(): Promise<BackendHealth> {
    if (!this.backend) {
      return {
        status: "unhealthy",
        backend: "memory",
        lastWrite: null,
        lastRead: null,
        error: "Not initialized",
      };
    }

    return this.backend.health();
  }

  // ─── Clear ─────────────────────────────────────────────────

  async clear(): Promise<RuntimeResult> {
    if (!this.assertReady()) return this.notReadyError();
    if (!this.backend) return this.notReadyError();

    this.state = "busy";
    this.queueDepth++;

    try {
      await this.executeWithRetry(async () => {
        return this.backend!.clear();
      });

      return { success: true };
    } catch (err) {
      return this.toRuntimeError(err, "CLEAR_FAILED");
    } finally {
      this.queueDepth--;
      if (this.state === "busy") {
        this.state = "ready";
      }
    }
  }

  // ─── Shutdown ──────────────────────────────────────────────

  async close(): Promise<RuntimeResult> {
    if (this.state === "closed") {
      return { success: true };
    }

    if (this.state === "uninitialized") {
      this.state = "closed";
      return { success: true };
    }

    // Wait for busy state to resolve (drain queue)
    while (this.state === "busy") {
      await new Promise((r) => setTimeout(r, 10));
    }

    if (this.backend) {
      try {
        await this.backend.close();
      } catch {
        // Close is best-effort
      }
    }

    this.state = "closed";
    this.backend = null;

    return { success: true };
  }

  // ─── Private ───────────────────────────────────────────────

  private assertReady(): boolean {
    return this.state === "ready";
  }

  private notReadyError<T = void>(): RuntimeResult<T> {
    return {
      success: false,
      error: {
        code: "BACKEND_NOT_INITIALIZED",
        message: `Persistence runtime is in ${this.state} state`,
        retryable: false,
      },
    };
  }

  private toRuntimeError<T = void>(err: unknown, defaultCode: PersistenceErrorCode): RuntimeResult<T> {
    const message = err instanceof Error ? err.message : String(err);

    // Check if it's already a PersistenceError with a specific code
    if (
      err != null &&
      typeof err === "object" &&
      "persistenceCode" in err &&
      "retryable" in err &&
      typeof (err as Record<string, unknown>).persistenceCode === "string"
    ) {
      const code = (err as { persistenceCode: PersistenceErrorCode }).persistenceCode;
      const retryable = (err as { retryable: boolean }).retryable;
      return {
        success: false,
        error: { code, message, retryable },
      };
    }

    return {
      success: false,
      error: {
        code: defaultCode,
        message,
        retryable: true,
      },
    };
  }

  private async executeWithRetry<T>(fn: () => Promise<T>): Promise<T> {
    let lastError: unknown;

    for (let attempt = 0; attempt <= this.retryConfig.maxRetries; attempt++) {
      try {
        return await fn();
      } catch (err) {
        lastError = err;

        // Check if error is retryable
        if (
          err != null &&
          typeof err === "object" &&
          "retryable" in err &&
          !(err as { retryable: boolean }).retryable
        ) {
          throw err;
        }

        if (attempt < this.retryConfig.maxRetries) {
          const delay =
            this.retryConfig.baseDelayMs *
            Math.pow(this.retryConfig.backoffMultiplier, attempt);
          await new Promise((r) => setTimeout(r, delay));
        }
      }
    }

    throw lastError;
  }
}
