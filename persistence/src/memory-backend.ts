/**
 * MemoryBackend — In-memory persistence backend for testing and development.
 *
 * Stores snapshot and events in memory (volatile, lost on process restart).
 * Aligned with Persistence Backend Interface Spec §12.1.
 *
 * @see specs/Persistence-Backend-Interface-Specification.md
 */

import type {
  BackendConfig,
  ISOTimestamp,
  PersistedEvent,
  PersistenceSnapshot,
} from "./types.js";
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

export class MemoryBackend implements PersistenceBackend {
  private state: BackendLifecycleState = "created";
  private snapshot: PersistenceSnapshot | null = null;
  private events: PersistedEvent[] = [];
  private lastWrite: ISOTimestamp | null = null;
  private lastRead: ISOTimestamp | null = null;

  async init(config: BackendConfig): Promise<InitResult> {
    if (this.state === "connected") {
      return {
        success: true,
        backend: config.backend,
        initializedAt: new Date().toISOString(),
      };
    }

    this.state = "connected";

    return {
      success: true,
      backend: config.backend,
      initializedAt: new Date().toISOString(),
    };
  }

  async save(snapshot: PersistenceSnapshot): Promise<SaveResult> {
    this.assertConnected();

    const serialized = JSON.stringify(snapshot);
    const bytesWritten = new TextEncoder().encode(serialized).byteLength;

    this.snapshot = JSON.parse(serialized) as PersistenceSnapshot;
    this.lastWrite = new Date().toISOString();

    return {
      success: true,
      bytesWritten,
      persistedAt: this.lastWrite,
    };
  }

  async load(): Promise<LoadResult> {
    this.assertConnected();

    this.lastRead = new Date().toISOString();

    if (this.snapshot === null) {
      return {
        success: true,
        snapshot: null,
        loadedAt: this.lastRead,
        bytesRead: 0,
      };
    }

    const serialized = JSON.stringify(this.snapshot);
    const bytesRead = new TextEncoder().encode(serialized).byteLength;

    return {
      success: true,
      snapshot: JSON.parse(serialized) as PersistenceSnapshot,
      loadedAt: this.lastRead,
      bytesRead,
    };
  }

  async appendEvent(event: PersistedEvent): Promise<AppendEventResult> {
    this.assertConnected();

    this.events.push(event);
    this.lastWrite = new Date().toISOString();

    return {
      success: true,
      eventId: event.eventId,
      appendedAt: this.lastWrite,
    };
  }

  async loadEvents(): Promise<LoadEventsResult> {
    this.assertConnected();

    this.lastRead = new Date().toISOString();

    return {
      success: true,
      events: [...this.events],
      loadedAt: this.lastRead,
      eventCount: this.events.length,
    };
  }

  async clear(): Promise<ClearResult> {
    this.assertConnected();

    this.snapshot = null;
    this.events = [];
    this.lastWrite = new Date().toISOString();

    return {
      success: true,
      clearedAt: this.lastWrite,
    };
  }

  async health(): Promise<BackendHealth> {
    return {
      status: this.state === "connected" ? "healthy" : "unhealthy",
      backend: "memory",
      lastWrite: this.lastWrite,
      lastRead: this.lastRead,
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
      supportsSnapshots: true,
      supportsEvents: true,
      supportsAtomicWrite: true,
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

export function createMemoryBackend(): MemoryBackend {
  return new MemoryBackend();
}
