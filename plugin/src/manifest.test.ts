import { describe, it, expect } from "vitest";
import { validateManifest, checkPlatformCompatibility } from "./manifest.js";
import type { PluginManifest } from "./types.js";

function validManifest(overrides: Partial<PluginManifest> = {}): PluginManifest {
  return {
    id: "org.test.plugin",
    name: "Test Plugin",
    version: "1.0.0",
    type: "domain",
    description: "A test plugin",
    author: "Test Author",
    platform: { minVersion: "1.0.0", maxVersion: "2.0.0" },
    capabilities: ["graph:read"],
    dependencies: [],
    entryPoint: "index.js",
    permissions: {
      graph: { read: true, write: false, traverse: false },
      runtime: { create: false, read: false, update: false, delete: false },
      search: { query: false, index: false },
      persistence: { read: false, write: false },
      event: { publish: false, subscribe: false },
      ui: { render: false, interact: false },
    },
    ...overrides,
  };
}

describe("validateManifest", () => {
  it("accepts valid manifest", () => {
    const result = validateManifest(validManifest());
    expect(result.valid).toBe(true);
  });

  it("rejects empty id", () => {
    const result = validateManifest(validManifest({ id: "" }));
    expect(result.valid).toBe(false);
  });

  it("rejects invalid version", () => {
    const result = validateManifest(validManifest({ version: "abc" }));
    expect(result.valid).toBe(false);
  });

  it("rejects invalid type", () => {
    const result = validateManifest(validManifest({ type: "unknown" as never }));
    expect(result.valid).toBe(false);
  });

  it("rejects invalid capability", () => {
    const result = validateManifest(validManifest({ capabilities: ["invalid:cap"] as never }));
    expect(result.valid).toBe(false);
  });

  it("rejects empty entryPoint", () => {
    const result = validateManifest(validManifest({ entryPoint: "" }));
    expect(result.valid).toBe(false);
  });

  it("rejects platform minVersion > maxVersion", () => {
    const result = validateManifest(validManifest({ platform: { minVersion: "3.0.0", maxVersion: "2.0.0" } }));
    expect(result.valid).toBe(false);
  });
});

describe("checkPlatformCompatibility", () => {
  it("accepts compatible range", () => {
    expect(checkPlatformCompatibility({ minVersion: "0.9.0", maxVersion: "2.0.0" }).compatible).toBe(true);
  });

  it("rejects minVersion > current", () => {
    const result = checkPlatformCompatibility({ minVersion: "2.0.0", maxVersion: "3.0.0" });
    expect(result.compatible).toBe(false);
  });

  it("rejects maxVersion < current", () => {
    const result = checkPlatformCompatibility({ minVersion: "0.0.1", maxVersion: "0.5.0" });
    expect(result.compatible).toBe(false);
  });
});
