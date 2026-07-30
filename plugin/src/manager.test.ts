import { describe, it, expect, beforeEach } from "vitest";
import { PluginManager } from "./manager.js";
import type { PluginManifest } from "./types.js";

function testManifest(id = "org.test.plugin"): PluginManifest {
  return {
    id,
    name: "Test Plugin",
    version: "1.0.0",
    type: "domain",
    description: "A test plugin",
    author: "Test Author",
    platform: { minVersion: "1.0.0", maxVersion: "2.0.0" },
    capabilities: ["graph:read", "graph:write", "event:publish", "event:subscribe"],
    dependencies: [],
    entryPoint: "index.js",
    permissions: {
      graph: { read: true, write: true, traverse: false },
      runtime: { create: false, read: false, update: false, delete: false },
      search: { query: false, index: false },
      persistence: { read: false, write: false },
      event: { publish: true, subscribe: true },
      ui: { render: false, interact: false },
    },
  };
}

describe("PluginManager", () => {
  let manager: PluginManager;

  beforeEach(() => {
    manager = new PluginManager();
  });

  it("installs plugin", () => {
    const entity = manager.install(testManifest());
    expect(entity.state).toBe("installed");
    expect(entity.pluginId).toBe("org.test.plugin");
  });

  it("rejects duplicate installation", () => {
    manager.install(testManifest());
    expect(() => manager.install(testManifest())).toThrow();
  });

  it("loads plugin", () => {
    manager.install(testManifest());
    manager.load("org.test.plugin");
    expect(manager.get("org.test.plugin")!.state).toBe("loaded");
  });

  it("activates plugin", () => {
    manager.install(testManifest());
    manager.load("org.test.plugin");
    manager.initialize("org.test.plugin");
    const ctx = manager.activate("org.test.plugin");
    expect(manager.get("org.test.plugin")!.state).toBe("active");
    expect(ctx.pluginId).toBe("org.test.plugin");
  });

  it("suspends plugin", () => {
    manager.install(testManifest());
    manager.load("org.test.plugin");
    manager.initialize("org.test.plugin");
    manager.activate("org.test.plugin");
    manager.suspend("org.test.plugin");
    expect(manager.get("org.test.plugin")!.state).toBe("suspended");
  });

  it("resumes plugin", () => {
    manager.install(testManifest());
    manager.load("org.test.plugin");
    manager.initialize("org.test.plugin");
    manager.activate("org.test.plugin");
    manager.suspend("org.test.plugin");
    manager.resume("org.test.plugin");
    expect(manager.get("org.test.plugin")!.state).toBe("active");
  });

  it("deactivates plugin", () => {
    manager.install(testManifest());
    manager.load("org.test.plugin");
    manager.initialize("org.test.plugin");
    manager.activate("org.test.plugin");
    manager.deactivate("org.test.plugin");
    expect(manager.get("org.test.plugin")!.state).toBe("deactivated");
  });

  it("uninstalls plugin", () => {
    manager.install(testManifest());
    manager.uninstall("org.test.plugin");
    expect(manager.has("org.test.plugin")).toBe(false);
  });

  it("returns info", () => {
    manager.install(testManifest());
    const info = manager.getInfo("org.test.plugin");
    expect(info).toBeDefined();
    expect(info!.pluginId).toBe("org.test.plugin");
  });

  it("lists all plugins", () => {
    manager.install(testManifest());
    manager.install(testManifest("org.test.other"));
    expect(manager.getAll()).toHaveLength(2);
  });

  it("lists active plugins", () => {
    manager.install(testManifest());
    manager.install(testManifest("org.test.other"));
    manager.load("org.test.plugin");
    manager.initialize("org.test.plugin");
    manager.activate("org.test.plugin");
    expect(manager.getActive()).toHaveLength(1);
  });

  it("shuts down cleanly", () => {
    manager.install(testManifest());
    manager.load("org.test.plugin");
    manager.initialize("org.test.plugin");
    manager.activate("org.test.plugin");
    manager.shutdown();
    expect(manager.getAll()).toHaveLength(0);
  });
});
