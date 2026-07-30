import { describe, it, expect } from "vitest";
import { createPluginContext } from "./context.js";
import { DEFAULT_PERMISSIONS } from "./types.js";

describe("createPluginContext", () => {
  it("creates context with plugin ID", () => {
    const ctx = createPluginContext("test-plugin", ["graph:read"], DEFAULT_PERMISSIONS);
    expect(ctx.pluginId).toBe("test-plugin");
  });

  it("creates isolated storage", () => {
    const ctx = createPluginContext("test", [], DEFAULT_PERMISSIONS);
    ctx.storage.set("key", "value");
    expect(ctx.storage.get("key")).toBe("value");
  });

  it("creates logger", () => {
    const ctx = createPluginContext("test", [], DEFAULT_PERMISSIONS);
    expect(ctx.logger).toBeDefined();
    expect(typeof ctx.logger.info).toBe("function");
  });

  it("creates event bus proxy", () => {
    const ctx = createPluginContext("test", ["event:publish", "event:subscribe"], DEFAULT_PERMISSIONS);
    const sub = ctx.eventBus.subscribe("topic", () => {});
    expect(sub.topic).toBe("topic");
    ctx.eventBus.unsubscribe(sub);
  });

  it("creates graph proxy", () => {
    const ctx = createPluginContext("test", ["graph:read"], DEFAULT_PERMISSIONS);
    expect(ctx.graph.getNodes()).toEqual([]);
  });

  it("creates search proxy", () => {
    const ctx = createPluginContext("test", ["search:query"], DEFAULT_PERMISSIONS);
    expect(ctx.search.count("test")).toBe(0);
  });
});
