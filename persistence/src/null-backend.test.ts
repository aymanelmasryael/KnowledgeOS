import { describe, it, expect, beforeEach } from "vitest";
import { NullBackend } from "./null-backend.js";
import type { PersistedEvent } from "./types.js";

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

describe("NullBackend", () => {
  let backend: NullBackend;

  beforeEach(() => {
    backend = new NullBackend();
  });

  it("should start in created state", () => {
    expect(backend.getLifecycleState()).toBe("created");
  });

  it("should init successfully", async () => {
    const result = await backend.init({ backend: "null" });
    expect(result.success).toBe(true);
    expect(result.backend).toBe("null");
    expect(backend.getLifecycleState()).toBe("connected");
  });

  it("should save without storing data", async () => {
    await backend.init({ backend: "null" });
    const result = await backend.save();
    expect(result.success).toBe(true);
    expect(result.bytesWritten).toBe(0);
  });

  it("should load and return null", async () => {
    await backend.init({ backend: "null" });
    const result = await backend.load();
    expect(result.success).toBe(true);
    expect(result.snapshot).toBeNull();
    expect(result.bytesRead).toBe(0);
  });

  it("should append event without storing", async () => {
    await backend.init({ backend: "null" });
    const result = await backend.appendEvent(makeEvent());
    expect(result.success).toBe(true);
  });

  it("should load events and return empty", async () => {
    await backend.init({ backend: "null" });
    const result = await backend.loadEvents();
    expect(result.success).toBe(true);
    expect(result.events).toHaveLength(0);
    expect(result.eventCount).toBe(0);
  });

  it("should clear without error", async () => {
    await backend.init({ backend: "null" });
    const result = await backend.clear();
    expect(result.success).toBe(true);
  });

  it("should report healthy", async () => {
    await backend.init({ backend: "null" });
    const health = await backend.health();
    expect(health.status).toBe("healthy");
    expect(health.backend).toBe("null");
  });

  it("should report capabilities", () => {
    const caps = backend.getCapabilities();
    expect(caps.supportsTransactions).toBe(false);
    expect(caps.supportsSnapshots).toBe(false);
    expect(caps.supportsEvents).toBe(false);
    expect(caps.persistentStorage).toBe(false);
  });

  it("should close successfully", async () => {
    await backend.init({ backend: "null" });
    const result = await backend.close();
    expect(result.success).toBe(true);
    expect(backend.getLifecycleState()).toBe("disconnected");
  });

  it("should throw when operations called before init", async () => {
    await expect(backend.save()).rejects.toThrow("not initialized");
    await expect(backend.load()).rejects.toThrow("not initialized");
  });
});
