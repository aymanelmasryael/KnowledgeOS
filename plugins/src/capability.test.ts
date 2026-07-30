import { describe, it, expect } from "vitest";
import { negotiateCapabilities, derivePermissions, hasCapability } from "./capability.js";
import type { CapabilityName } from "./types.js";

describe("negotiateCapabilities", () => {
  it("grants valid capabilities", () => {
    const { granted } = negotiateCapabilities(["graph:read", "graph:write"]);
    expect(granted).toHaveLength(2);
    expect(granted[0]!.granted).toBe(true);
  });

  it("filters invalid capabilities", () => {
    const { granted } = negotiateCapabilities(["invalid:cap" as CapabilityName]);
    expect(granted).toHaveLength(0);
  });
});

describe("derivePermissions", () => {
  it("derives correct permissions", () => {
    const { granted } = negotiateCapabilities(["graph:read", "graph:write", "event:publish"]);
    const perms = derivePermissions(granted);
    expect(perms.graph.read).toBe(true);
    expect(perms.graph.write).toBe(true);
    expect(perms.graph.traverse).toBe(false);
    expect(perms.event.publish).toBe(true);
    expect(perms.runtime.create).toBe(false);
  });
});

describe("hasCapability", () => {
  it("returns true for granted capability", () => {
    const { granted } = negotiateCapabilities(["graph:read"]);
    const perms = derivePermissions(granted);
    expect(hasCapability(perms, "graph:read")).toBe(true);
  });

  it("returns false for ungranted capability", () => {
    const perms = derivePermissions([]);
    expect(hasCapability(perms, "graph:read")).toBe(false);
  });
});
