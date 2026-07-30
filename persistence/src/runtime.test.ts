import { describe, it, expect, beforeEach } from "vitest";
import { PersistenceRuntime } from "./runtime.js";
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

describe("PersistenceRuntime", () => {
  let runtime: PersistenceRuntime;
  let backend: MemoryBackend;

  beforeEach(async () => {
    runtime = new PersistenceRuntime({ maxRetries: 0 });
    backend = new MemoryBackend();
  });

  describe("lifecycle states", () => {
    it("should start uninitialized", () => {
      expect(runtime.getState()).toBe("uninitialized");
    });

    it("should transition to ready on init", async () => {
      const result = await runtime.init(backend);
      expect(result.success).toBe(true);
      expect(runtime.getState()).toBe("ready");
    });

    it("should reject init if already initialized", async () => {
      await runtime.init(backend);
      const result = await runtime.init(backend);
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe("ALREADY_INITIALIZED");
    });

    it("should transition to closed on close", async () => {
      await runtime.init(backend);
      const result = await runtime.close();
      expect(result.success).toBe(true);
      expect(runtime.getState()).toBe("closed");
    });

    it("should close from uninitialized", async () => {
      const result = await runtime.close();
      expect(result.success).toBe(true);
      expect(runtime.getState()).toBe("closed");
    });

    it("should be idempotent on close", async () => {
      await runtime.init(backend);
      await runtime.close();
      const result = await runtime.close();
      expect(result.success).toBe(true);
    });
  });

  describe("save", () => {
    it("should save a snapshot", async () => {
      await runtime.init(backend);
      const result = await runtime.save(makeSnapshot());
      expect(result.success).toBe(true);
      expect(result.data?.bytesWritten).toBeGreaterThan(0);
      expect(result.data?.persistedAt).toBeDefined();
    });

    it("should fail when not initialized", async () => {
      const result = await runtime.save(makeSnapshot());
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe("BACKEND_NOT_INITIALIZED");
    });

    it("should fail when closed", async () => {
      await runtime.init(backend);
      await runtime.close();
      const result = await runtime.save(makeSnapshot());
      expect(result.success).toBe(false);
    });
  });

  describe("load", () => {
    it("should load null when nothing saved", async () => {
      await runtime.init(backend);
      const result = await runtime.load();
      expect(result.success).toBe(true);
      expect(result.data?.snapshot).toBeNull();
      expect(result.data?.bytesRead).toBe(0);
    });

    it("should load a previously saved snapshot", async () => {
      await runtime.init(backend);
      const snapshot = makeSnapshot();
      await runtime.save(snapshot);

      const result = await runtime.load();
      expect(result.success).toBe(true);
      expect(result.data?.snapshot?.graph.id).toBe(snapshot.graph.id);
    });

    it("should fail when not initialized", async () => {
      const result = await runtime.load();
      expect(result.success).toBe(false);
    });
  });

  describe("saveEvent", () => {
    it("should save an event", async () => {
      await runtime.init(backend);
      const event = makeEvent();
      const result = await runtime.saveEvent(event);
      expect(result.success).toBe(true);
      expect(result.data?.eventId).toBe(event.eventId);
    });

    it("should fail when not initialized", async () => {
      const result = await runtime.saveEvent(makeEvent());
      expect(result.success).toBe(false);
    });
  });

  describe("loadEvents", () => {
    it("should load events", async () => {
      await runtime.init(backend);
      await runtime.saveEvent(makeEvent());

      const result = await runtime.loadEvents();
      expect(result.success).toBe(true);
      expect(result.data?.eventCount).toBe(1);
      expect(result.data?.events).toHaveLength(1);
    });

    it("should return empty when no events", async () => {
      await runtime.init(backend);
      const result = await runtime.loadEvents();
      expect(result.success).toBe(true);
      expect(result.data?.eventCount).toBe(0);
    });
  });

  describe("health", () => {
    it("should report unhealthy when not initialized", async () => {
      const health = await runtime.health();
      expect(health.status).toBe("unhealthy");
    });

    it("should report healthy when initialized", async () => {
      await runtime.init(backend);
      const health = await runtime.health();
      expect(health.status).toBe("healthy");
    });
  });

  describe("clear", () => {
    it("should clear data", async () => {
      await runtime.init(backend);
      await runtime.save(makeSnapshot());
      await runtime.saveEvent(makeEvent());

      const result = await runtime.clear();
      expect(result.success).toBe(true);

      const loaded = await runtime.load();
      expect(loaded.data?.snapshot).toBeNull();
    });

    it("should fail when not initialized", async () => {
      const result = await runtime.clear();
      expect(result.success).toBe(false);
    });
  });

  describe("queue depth", () => {
    it("should track queue depth", async () => {
      await runtime.init(backend);
      expect(runtime.getQueueDepth()).toBe(0);

      await runtime.save(makeSnapshot());
      expect(runtime.getQueueDepth()).toBe(0);
    });
  });

  describe("uptime", () => {
    it("should report 0 before init", () => {
      expect(runtime.getUptime()).toBe(0);
    });

    it("should report positive uptime after init", async () => {
      await runtime.init(backend);
      expect(runtime.getUptime()).toBeGreaterThanOrEqual(0);
    });
  });
});
