import { describe, it, expect } from "vitest";
import { createUUID } from "../src/types.js";

describe("types", () => {
  describe("createUUID", () => {
    it("generates a string", () => {
      const id = createUUID();
      expect(typeof id).toBe("string");
    });

    it("generates UUIDs in correct format", () => {
      const id = createUUID();
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    });

    it("generates unique values", () => {
      const ids = new Set<string>();
      for (let i = 0; i < 100; i++) {
        ids.add(createUUID());
      }
      expect(ids.size).toBe(100);
    });
  });
});
