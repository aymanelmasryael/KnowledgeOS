/**
 * KnowledgeOS TypeScript SDK — Serializers Tests
 */

import { describe, it, expect } from "vitest";
import {
  TypedJSONSerializer,
  IdentityDTOSerializer,
  serializeSchema,
  deserializeSchema,
  schemasEqual,
  verifyRoundTrip,
  verifyDTORoundTrip,
} from "../src/serializers";

describe("TypedJSONSerializer", () => {
  it("serializes and deserializes objects", () => {
    const serializer = new TypedJSONSerializer<{ name: string; count: number }>();
    const data = { name: "test", count: 42 };
    const json = serializer.serialize(data);
    const result = serializer.deserialize(json);
    expect(result).toEqual(data);
  });

  it("serializes arrays", () => {
    const serializer = new TypedJSONSerializer<number[]>();
    const data = [1, 2, 3];
    const json = serializer.serialize(data);
    const result = serializer.deserialize(json);
    expect(result).toEqual(data);
  });

  it("serializes strings", () => {
    const serializer = new TypedJSONSerializer<string>();
    const json = serializer.serialize("hello");
    expect(serializer.deserialize(json)).toBe("hello");
  });

  it("serializes null", () => {
    const serializer = new TypedJSONSerializer<null>();
    const json = serializer.serialize(null);
    expect(serializer.deserialize(json)).toBeNull();
  });
});

describe("IdentityDTOSerializer", () => {
  it("passes through data unchanged", () => {
    const serializer = new IdentityDTOSerializer<{ id: string }>();
    const data = { id: "123" };
    expect(serializer.toDTO(data)).toEqual(data);
    expect(serializer.fromDTO(data)).toEqual(data);
  });
});

describe("serializeSchema / deserializeSchema", () => {
  it("round-trips schemas", () => {
    const schema = {
      type: "object" as const,
      properties: {
        name: { type: "string" as const },
        count: { type: "number" as const },
      },
      required: ["name"],
    };
    const json = serializeSchema(schema);
    const result = deserializeSchema(json);
    expect(result).toEqual(schema);
  });
});

describe("schemasEqual", () => {
  it("returns true for equal schemas", () => {
    const a = { type: "object" as const, properties: { x: { type: "string" as const } } };
    const b = { type: "object" as const, properties: { x: { type: "string" as const } } };
    expect(schemasEqual(a, b)).toBe(true);
  });

  it("returns false for different schemas", () => {
    const a = { type: "object" as const, properties: { x: { type: "string" as const } } };
    const b = { type: "object" as const, properties: { x: { type: "number" as const } } };
    expect(schemasEqual(a, b)).toBe(false);
  });
});

describe("verifyRoundTrip", () => {
  it("verifies object round-trip", () => {
    const serializer = new TypedJSONSerializer<{ a: number }>();
    expect(verifyRoundTrip({ a: 1 }, serializer)).toBe(true);
  });

  it("handles undefined values by stripping them", () => {
    const serializer = new TypedJSONSerializer<{ a: string | undefined }>();
    const data = { a: undefined };
    const json = serializer.serialize(data);
    const result = serializer.deserialize(json);
    expect(result).toEqual({});
  });
});

describe("verifyDTORoundTrip", () => {
  it("verifies DTO round-trip", () => {
    expect(
      verifyDTORoundTrip(
        { id: "1", name: "test" },
        new IdentityDTOSerializer<{ id: string; name: string }>(),
      )
    ).toBe(true);
  });
});
