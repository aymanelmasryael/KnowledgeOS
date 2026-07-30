import { describe, it, expect } from "vitest";
import {
  validateManifestLayer,
  validateCapabilities,
  validateDependencies,
  validateConfiguration,
  validateInterface,
  validateRuntimeState,
} from "./validation.js";
import type { PluginManifest, CapabilityName } from "./types.js";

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

describe("validateManifestLayer", () => {
  it("accepts valid manifest", () => {
    const result = validateManifestLayer(validManifest(), []);
    expect(result.status).toBe("Valid");
  });

  it("rejects duplicate pluginId", () => {
    const result = validateManifestLayer(validManifest(), ["org.test.plugin"]);
    expect(result.status).toBe("Invalid");
  });
});

describe("validateCapabilities", () => {
  it("accepts valid capabilities", () => {
    const result = validateCapabilities(["graph:read"], ["graph:read"]);
    expect(result.status).toBe("Valid");
  });

  it("rejects invalid capability", () => {
    const result = validateCapabilities(["invalid" as CapabilityName], []);
    expect(result.status).toBe("Invalid");
  });
});

describe("validateDependencies", () => {
  it("accepts empty dependencies", () => {
    const result = validateDependencies([], [], new Map());
    expect(result.status).toBe("Valid");
  });

  it("rejects missing required dependency", () => {
    const result = validateDependencies(
      [{ pluginId: "missing", versionRange: ">=1.0.0", required: true }],
      [],
      new Map(),
    );
    expect(result.status).toBe("Invalid");
  });
});

describe("validateConfiguration", () => {
  it("accepts serializable config", () => {
    expect(validateConfiguration({ key: "value" }).status).toBe("Valid");
  });
});

describe("validateInterface", () => {
  const baseMethods = {
    init: () => {},
    activate: () => {},
    deactivate: () => {},
    suspend: () => {},
    resume: () => {},
    shutdown: () => {},
    getInfo: () => ({}),
  };

  it("accepts valid domain plugin exports", () => {
    const result = validateInterface({ ...baseMethods, getRegisteredTypes: () => [] }, "domain");
    expect(result.status).toBe("Valid");
  });

  it("rejects missing methods", () => {
    const result = validateInterface({}, "domain");
    expect(result.status).toBe("Invalid");
  });
});

describe("validateRuntimeState", () => {
  it("accepts valid state", () => {
    expect(validateRuntimeState("active").status).toBe("Valid");
  });

  it("rejects invalid state", () => {
    expect(validateRuntimeState("bogus" as never).status).toBe("Invalid");
  });
});
