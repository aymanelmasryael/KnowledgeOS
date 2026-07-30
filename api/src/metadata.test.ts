import { describe, it, expect } from "vitest";
import {
  createOperationDescriptor,
  createValidationProfile,
  createPermissionDescriptor,
} from "../src/metadata.js";

describe("metadata", () => {
  describe("createOperationDescriptor", () => {
    it("creates with required fields only", () => {
      const op = createOperationDescriptor({
        id: "test.op",
        name: "Test Operation",
        category: "knowledge",
        kind: "query",
      });
      expect(op.id).toBe("test.op");
      expect(op.name).toBe("Test Operation");
      expect(op.category).toBe("knowledge");
      expect(op.kind).toBe("query");
      expect(op.version).toBe("1.0.0");
      expect(op.permissions).toEqual([]);
      expect(op.idempotent).toBe(false);
      expect(op.deprecated).toBe(false);
      expect(op.experimental).toBe(false);
      expect(op.timeout).toBe(30000);
    });

    it("creates with all overrides", () => {
      const op = createOperationDescriptor({
        id: "test.op2",
        name: "Test 2",
        category: "graph",
        kind: "mutation",
        version: "2.0.0",
        timeout: 5000,
        idempotent: true,
        deprecated: true,
        deprecatedMessage: "Use new op",
        experimental: true,
        tags: ["test"],
        metadata: { key: "value" },
      });
      expect(op.version).toBe("2.0.0");
      expect(op.timeout).toBe(5000);
      expect(op.idempotent).toBe(true);
      expect(op.deprecated).toBe(true);
      expect(op.deprecatedMessage).toBe("Use new op");
      expect(op.experimental).toBe(true);
      expect(op.tags).toEqual(["test"]);
      expect(op.metadata).toEqual({ key: "value" });
    });
  });

  describe("createValidationProfile", () => {
    it("creates profile with layers and rules", () => {
      const profile = createValidationProfile("test", [
        { name: "layer1", order: 1, required: true },
      ], [
        { field: "name", type: "required", required: true, constraints: {}, message: "Required" },
      ]);
      expect(profile.name).toBe("test");
      expect(profile.layers.length).toBe(1);
      expect(profile.rules.length).toBe(1);
    });
  });

  describe("createPermissionDescriptor", () => {
    it("creates without scope", () => {
      const perm = createPermissionDescriptor("read", "knowledge");
      expect(perm.action).toBe("read");
      expect(perm.resource).toBe("knowledge");
      expect("scope" in perm).toBe(false);
    });

    it("creates with scope", () => {
      const perm = createPermissionDescriptor("read", "knowledge", "domain:123");
      expect(perm.scope).toBe("domain:123");
    });
  });
});
