import { describe, it, expect, beforeEach } from "vitest";
import { PluginAPI } from "./api.js";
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
    capabilities: ["graph:read", "event:publish", "event:subscribe"],
    dependencies: [],
    entryPoint: "index.js",
    permissions: {
      graph: { read: true, write: false, traverse: false },
      runtime: { create: false, read: false, update: false, delete: false },
      search: { query: false, index: false },
      persistence: { read: false, write: false },
      event: { publish: true, subscribe: true },
      ui: { render: false, interact: false },
    },
  };
}

describe("PluginAPI", () => {
  let api: PluginAPI;

  beforeEach(() => {
    api = new PluginAPI();
  });

  it("installs and queries", () => {
    api.install(testManifest());
    expect(api.has("org.test.plugin")).toBe(true);
    expect(api.getAll()).toHaveLength(1);
  });

  it("full lifecycle", () => {
    api.install(testManifest());
    api.load("org.test.plugin");
    api.initialize("org.test.plugin");
    api.activate("org.test.plugin");
    expect(api.getInfo("org.test.plugin")!.state).toBe("active");

    api.suspend("org.test.plugin");
    expect(api.getInfo("org.test.plugin")!.state).toBe("suspended");

    api.resume("org.test.plugin");
    expect(api.getInfo("org.test.plugin")!.state).toBe("active");

    api.deactivate("org.test.plugin");
    expect(api.getInfo("org.test.plugin")!.state).toBe("deactivated");
  });

  it("uninstalls", () => {
    api.install(testManifest());
    api.uninstall("org.test.plugin");
    expect(api.has("org.test.plugin")).toBe(false);
  });

  it("shuts down", () => {
    api.install(testManifest());
    api.load("org.test.plugin");
    api.initialize("org.test.plugin");
    api.activate("org.test.plugin");
    api.shutdown();
    expect(api.getAll()).toHaveLength(0);
  });
});
