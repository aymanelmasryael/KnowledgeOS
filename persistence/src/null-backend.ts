/**
 * NullBackend — No-op persistence backend for disabling persistence.
 *
 * All write operations return success without persisting anything.
 * All read operations return null or empty results.
 * Aligned with Persistence Backend Interface Spec §12.4.
 *
 * @see specs/Persistence-Backend-Interface-Specification.md
 */

import type { BackendConfig, PersistedEvent } from "./types.js";
import type {
  AppendEventResult,
  BackendCapabilities,
  BackendHealth,
  BackendLifecycleState,
  ClearResult,
  CloseResult,
  InitResult,
  LoadEventsResult,
  LoadResult,
  PersistenceBackend,
  SaveResult,
} from "./backend.js";

export class NullBackend implements PersistenceBackend {
  private state: BackendLifecycleState = "created";

  async init(config: BackendConfig): Promise<InitResult> {
    this.state = "connected";
    return {
      success: true,
      backend: config.backend,
      initializedAt: new Date().toISOString(),
    };
  }

  async save(): Promise<SaveResult> {
    this.assertConnected();
    return {
      success: true,
      bytesWritten: 0,
      persistedAt: new Date().toISOString(),
    };
  }

  async load(): Promise<LoadResult> {
    this.assertConnected();
    return {
      success: true,
      snapshot: null,
      loadedAt: new Date().toISOString(),
      bytesRead: 0,
    };
  }

  async appendEvent(event: PersistedEvent): Promise<AppendEventResult> {
    this.assertConnected();
    return {
      success: true,
      eventId: event.eventId,
      appendedAt: new Date().toISOString(),
    };
  }

  async loadEvents(): Promise<LoadEventsResult> {
    this.assertConnected();
    return {
      success: true,
      events: [],
      loadedAt: new Date().toISOString(),
      eventCount: 0,
    };
  }

  async clear(): Promise<ClearResult> {
    this.assertConnected();
    return {
      success: true,
      clearedAt: new Date().toISOString(),
    };
  }

  async health(): Promise<BackendHealth> {
    return {
      status: "healthy",
      backend: "null",
      lastWrite: null,
      lastRead: null,
      error: null,
    };
  }

  async close(): Promise<CloseResult> {
    this.state = "disconnected";
    return {
      success: true,
      closedAt: new Date().toISOString(),
    };
  }

  getCapabilities(): BackendCapabilities {
    return {
      supportsTransactions: false,
      supportsSnapshots: false,
      supportsEvents: false,
      supportsAtomicWrite: false,
      supportsCompression: false,
      supportsEncryption: false,
      supportsStreaming: false,
      maxSnapshotSize: null,
      maxEventLogSize: null,
      persistentStorage: false,
    };
  }

  getLifecycleState(): BackendLifecycleState {
    return this.state;
  }

  private assertConnected(): void {
    if (this.state !== "connected") {
      throw new Error("Backend not initialized. Call init() first.");
    }
  }
}

export function createNullBackend(): NullBackend {
  return new NullBackend();
}
