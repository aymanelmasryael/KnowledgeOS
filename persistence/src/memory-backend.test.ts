import { describe, it, expect, beforeEach } from "vitest";
import { MemoryBackend } from "./memory-backend.js";
import type { PersistenceSnapshot } from "./types.js";

function makeSnapshot(overrides?: Partial<PersistenceSnapshot>): PersistenceSnapshot {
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
    ...overrides,
  };
}

function makeEvent(): import("./types.js").PersistedEvent {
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

describe("MemoryBackend", () => {
  let backend: MemoryBackend;

  beforeEach(() => {
    backend = new MemoryBackend();
  });

  describe("lifecycle", () => {
    it("should start in created state", () => {
      expect(backend.getLifecycleState()).toBe("created");
    });

    it("should transition to connected on init", async () => {
      const result = await backend.init({ backend: "memory" });
      expect(result.success).toBe(true);
      expect(backend.getLifecycleState()).toBe("connected");
    });

    it("should be idempotent on init", async () => {
      await backend.init({ backend: "memory" });
      const result = await backend.init({ backend: "memory" });
      expect(result.success).toBe(true);
    });

    it("should transition to disconnected on close", async () => {
      await backend.init({ backend: "memory" });
      await backend.close();
      expect(backend.getLifecycleState()).toBe("disconnected");
    });
  });

  describe("save and load", () => {
    it("should save and load a snapshot", async () => {
      await backend.init({ backend: "memory" });

      const snapshot = makeSnapshot();
      const saveResult = await backend.save(snapshot);
      expect(saveResult.success).toBe(true);
      expect(saveResult.bytesWritten).toBeGreaterThan(0);

      const loadResult = await backend.load();
      expect(loadResult.success).toBe(true);
      expect(loadResult.snapshot).not.toBeNull();
      expect(loadResult.snapshot!.graph.id).toBe(snapshot.graph.id);
      expect(loadResult.bytesRead).toBeGreaterThan(0);
    });

    it("should return null on load when nothing saved", async () => {
      await backend.init({ backend: "memory" });
      const result = await backend.load();
      expect(result.success).toBe(true);
      expect(result.snapshot).toBeNull();
      expect(result.bytesRead).toBe(0);
    });

    it("should overwrite previous snapshot on save", async () => {
      await backend.init({ backend: "memory" });

      const s1 = makeSnapshot({ graph: { ...makeSnapshot().graph, name: "Graph1" } });
      const s2 = makeSnapshot({ graph: { ...makeSnapshot().graph, name: "Graph2" } });

      await backend.save(s1);
      await backend.save(s2);

      const loaded = await backend.load();
      expect(loaded.snapshot!.graph.name).toBe("Graph2");
    });

    it("should throw when not connected", async () => {
      await expect(backend.save(makeSnapshot())).rejects.toThrow("not initialized");
    });
  });

  describe("events", () => {
    it("should append and load events", async () => {
      await backend.init({ backend: "memory" });

      const e1 = makeEvent();
      const e2 = { ...makeEvent(), eventId: "00000000-0000-4000-8000-000000000011" };

      const r1 = await backend.appendEvent(e1);
      expect(r1.success).toBe(true);
      expect(r1.eventId).toBe(e1.eventId);

      const r2 = await backend.appendEvent(e2);
      expect(r2.success).toBe(true);

      const loaded = await backend.loadEvents();
      expect(loaded.success).toBe(true);
      expect(loaded.eventCount).toBe(2);
      expect(loaded.events).toHaveLength(2);
      expect(loaded.events[0]!.eventId).toBe(e1.eventId);
      expect(loaded.events[1]!.eventId).toBe(e2.eventId);
    });

    it("should return empty array when no events", async () => {
      await backend.init({ backend: "memory" });
      const result = await backend.loadEvents();
      expect(result.events).toHaveLength(0);
      expect(result.eventCount).toBe(0);
    });
  });

  describe("clear", () => {
    it("should clear all data", async () => {
      await backend.init({ backend: "memory" });
      await backend.save(makeSnapshot());
      await backend.appendEvent(makeEvent());

      const result = await backend.clear();
      expect(result.success).toBe(true);

      const loaded = await backend.load();
      expect(loaded.snapshot).toBeNull();

      const events = await backend.loadEvents();
      expect(events.eventCount).toBe(0);
    });
  });

  describe("health", () => {
    it("should report healthy when connected", async () => {
      await backend.init({ backend: "memory" });
      const health = await backend.health();
      expect(health.status).toBe("healthy");
      expect(health.backend).toBe("memory");
    });

    it("should report unhealthy when not connected", async () => {
      const health = await backend.health();
      expect(health.status).toBe("unhealthy");
    });
  });

  describe("capabilities", () => {
    it("should report correct capabilities", () => {
      const caps = backend.getCapabilities();
      expect(caps.supportsTransactions).toBe(false);
      expect(caps.supportsSnapshots).toBe(true);
      expect(caps.supportsEvents).toBe(true);
      expect(caps.supportsAtomicWrite).toBe(true);
      expect(caps.persistentStorage).toBe(false);
    });
  });
});
