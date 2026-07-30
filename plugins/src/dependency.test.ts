import { describe, it, expect } from "vitest";
import { resolveDependencies, satisfiesVersion } from "./dependency.js";

describe("resolveDependencies", () => {
  it("resolves empty dependencies", () => {
    const result = resolveDependencies([{ pluginId: "a", dependencies: [] }]);
    expect(result.resolved).toBe(true);
    if (result.resolved) expect(result.loadOrder).toEqual(["a"]);
  });

  it("resolves linear chain", () => {
    const result = resolveDependencies([
      { pluginId: "c", dependencies: [{ pluginId: "b", versionRange: "", required: true }] },
      { pluginId: "b", dependencies: [{ pluginId: "a", versionRange: "", required: true }] },
      { pluginId: "a", dependencies: [] },
    ]);
    expect(result.resolved).toBe(true);
    if (result.resolved) {
      expect(result.loadOrder.indexOf("a")).toBeLessThan(result.loadOrder.indexOf("b"));
      expect(result.loadOrder.indexOf("b")).toBeLessThan(result.loadOrder.indexOf("c"));
    }
  });

  it("detects circular dependency", () => {
    const result = resolveDependencies([
      { pluginId: "a", dependencies: [{ pluginId: "b", versionRange: "", required: true }] },
      { pluginId: "b", dependencies: [{ pluginId: "a", versionRange: "", required: true }] },
    ]);
    expect(result.resolved).toBe(false);
  });

  it("detects self-dependency", () => {
    const result = resolveDependencies([
      { pluginId: "a", dependencies: [{ pluginId: "a", versionRange: "", required: true }] },
    ]);
    expect(result.resolved).toBe(false);
  });

  it("skips non-required dependencies", () => {
    const result = resolveDependencies([
      { pluginId: "a", dependencies: [{ pluginId: "missing", versionRange: "", required: false }] },
    ]);
    expect(result.resolved).toBe(true);
  });
});

describe("satisfiesVersion", () => {
  it("satisfies >=", () => {
    expect(satisfiesVersion("1.5.0", ">=1.0.0")).toBe(true);
    expect(satisfiesVersion("0.9.0", ">=1.0.0")).toBe(false);
  });

  it("satisfies <=", () => {
    expect(satisfiesVersion("1.0.0", "<=2.0.0")).toBe(true);
    expect(satisfiesVersion("3.0.0", "<=2.0.0")).toBe(false);
  });

  it("returns true for unparseable range", () => {
    expect(satisfiesVersion("1.0.0", "")).toBe(true);
  });
});
