import { describe, it, expect, beforeEach } from "vitest";
import { PersistenceAPI } from "./api.js";
import { MemoryBackend } from "./memory-backend.js";
import type { PersistenceSnapshot, PersistedEvent } from "./types.js";

function makeSnapshot(): PersistenceSnapshot {
  return {
    formatVersion: "1.0.0",
    graph: {
      id: "00000000-0000-4000-8000-000000000001",
      name: "Test Graph",
      description: null,
      version: "1.0.0",
      properties: {},
      configuration: { allowSelfLoops: false },
      metadata: {
        createdAt: "2025-01-01T00:00:00.000Z",
        createdBy: "00000000-0000-4000-8000-000000000002",
        modifiedAt: "2025-01-01T00:00:00.000Z",
        modifiedBy: "00000000-0000-4000-8000-000000000002",
        version: 0,
        revision: null,
      },
    },
    nodes: [],
    edges: [],
    participants: [],
    counters: { nodeCount: 0, edgeCount: 0 },
  };
}

function makeEvent(): PersistedEvent {
  return {
    eventId: "00000000-0000-4000-8000-000000000010",
    eventType: "NodeCreated",
    timestamp: "2025-01-01T00:00:00.000Z",
    graphId: "00000000-0000-4000-8000-000000000001",
    payload: {},
    metadata: {
      causationId: "00000000-0000-4000-8000-000000000002",
      correlationId: "00000000-0000-4000-8000-000000000002",
      schemaVersion: "1.0.0",
      emittedAt: "2025-01-01T00:00:00.000Z",
    },
  };
}

describe("PersistenceAPI", () => {
  let api: PersistenceAPI;
  let backend: MemoryBackend;

  beforeEach(() => {
    api = new PersistenceAPI({ maxRetries: 0 });
    backend = new MemoryBackend();
  });

  describe("initialize", () => {
    it("should initialize successfully", async () => {
      const result = await api.initialize(backend);
      expect(result.success).toBe(true);
      expect(result.backend).toBe("memory");
      expect(result.persistenceId).toBeDefined();
      expect(result.initializedAt).toBeDefined();
    });

    it("should fail on double init", async () => {
      await api.initialize(backend);
      const result = await api.initialize(backend);
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe("ALREADY_INITIALIZED");
    });
  });

  describe("shutdown", () => {
    it("should shutdown successfully", async () => {
      await api.initialize(backend);
      const result = await api.shutdown();
      expect(result.success).toBe(true);
      expect(result.closedAt).toBeDefined();
    });

    it("should report pending operations", async () => {
      await api.initialize(backend);
      const result = await api.shutdown();
      expect(result.pendingOperations).toBe(0);
    });
  });

  describe("save and load", () => {
    it("should save and load a snapshot", async () => {
      await api.initialize(backend);

      const snapshot = makeSnapshot();
      const saveResult = await api.save(snapshot);
      expect(saveResult.success).toBe(true);
      expect(saveResult.bytesWritten).toBeGreaterThan(0);

      const loadResult = await api.load();
      expect(loadResult.success).toBe(true);
      expect(loadResult.snapshot).not.toBeNull();
      expect(loadResult.snapshot!.graph.id).toBe(snapshot.graph.id);
    });

    it("should track save statistics", async () => {
      await api.initialize(backend);
      await api.save(makeSnapshot());

      const stats = await api.statistics();
      expect(stats.totalSaves).toBe(1);
    });

    it("should track load statistics", async () => {
      await api.initialize(backend);
      await api.load();

      const stats = await api.statistics();
      expect(stats.totalLoads).toBe(1);
    });
  });

  describe("createSnapshot", () => {
    it("should create a snapshot with metadata", async () => {
      await api.initialize(backend);
      const result = await api.createSnapshot(makeSnapshot());
      expect(result.success).toBe(true);
      expect(result.snapshotId).toBeDefined();
      expect(result.nodeCount).toBe(0);
      expect(result.edgeCount).toBe(0);
    });
  });

  describe("saveEvent and loadEvents", () => {
    it("should save and load events", async () => {
      await api.initialize(backend);
      const event = makeEvent();

      const saveResult = await api.saveEvent(event);
      expect(saveResult.success).toBe(true);
      expect(saveResult.eventId).toBe(event.eventId);
      expect(saveResult.eventLogSize).toBe(1);

      const loadResult = await api.loadEvents();
      expect(loadResult.success).toBe(true);
      expect(loadResult.eventCount).toBe(1);
      expect(loadResult.events).toHaveLength(1);
    });

    it("should track event statistics", async () => {
      await api.initialize(backend);
      await api.saveEvent(makeEvent());

      const stats = await api.statistics();
      expect(stats.totalEvents).toBe(1);
    });
  });

  describe("health", () => {
    it("should report health", async () => {
      await api.initialize(backend);
      const result = await api.health();
      expect(result.success).toBe(true);
      expect(result.status).toBe("healthy");
      expect(result.backend).toBe("memory");
    });
  });

  describe("status", () => {
    it("should report uninitialized before init", () => {
      const result = api.status();
      expect(result.initialized).toBe(false);
      expect(result.backend).toBeNull();
    });

    it("should report initialized after init", async () => {
      await api.initialize(backend);
      const result = api.status();
      expect(result.initialized).toBe(true);
      expect(result.backend).toBe("memory");
      expect(result.durabilityMode).toBe("immediate");
      expect(result.queueDepth).toBe(0);
    });
  });

  describe("clear", () => {
    it("should clear all data", async () => {
      await api.initialize(backend);
      await api.save(makeSnapshot());

      const result = await api.clear();
      expect(result.success).toBe(true);

      const loaded = await api.load();
      expect(loaded.snapshot).toBeNull();
    });
  });

  describe("statistics", () => {
    it("should return zero stats initially", async () => {
      await api.initialize(backend);
      const stats = await api.statistics();
      expect(stats.success).toBe(true);
      expect(stats.snapshotExists).toBe(false);
      expect(stats.totalSaves).toBe(0);
      expect(stats.totalLoads).toBe(0);
      expect(stats.totalEvents).toBe(0);
    });

    it("should track all operations", async () => {
      await api.initialize(backend);
      await api.save(makeSnapshot());
      await api.save(makeSnapshot());
      await api.load();
      await api.saveEvent(makeEvent());

      const stats = await api.statistics();
      expect(stats.totalSaves).toBe(2);
      expect(stats.totalLoads).toBe(1);
      expect(stats.totalEvents).toBe(1);
      expect(stats.snapshotExists).toBe(true);
    });
  });
});
