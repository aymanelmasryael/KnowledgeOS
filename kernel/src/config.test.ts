import { describe, it, expect } from "vitest";
import { Config } from "./config.js";
import { ConfigurationError } from "./errors.js";

describe("Config", () => {
  it("should create a config with data", () => {
    const config = new Config({ name: "test", port: 3000 });

    expect(config.get("name")).toBe("test");
    expect(config.get("port")).toBe(3000);
  });

  it("should be immutable after creation", () => {
    const config = new Config({ name: "test" });
    const obj = config.toObject();

    expect(() => {
      (obj as { name: string }).name = "changed";
    }).toThrow();
  });

  it("should get value by key", () => {
    const config = new Config({ name: "test", debug: true });

    expect(config.get("name")).toBe("test");
    expect(config.get("debug")).toBe(true);
  });

  it("should get nested value by dot path", () => {
    const config = new Config({
      server: { host: "localhost", port: 8080 },
    });

    expect(config.getByPath("server.host")).toBe("localhost");
    expect(config.getByPath("server.port")).toBe(8080);
  });

  it("should return undefined for unknown path", () => {
    const config = new Config({ name: "test" });

    expect(config.getByPath("unknown")).toBeUndefined();
    expect(config.getByPath("deep.nested.path")).toBeUndefined();
  });

  it("should handle null and undefined in path traversal", () => {
    const config = new Config({ val: null });

    expect(config.getByPath("val")).toBeNull();
    expect(config.getByPath("val.nested")).toBeUndefined();
  });

  it("should handle primitive in path traversal", () => {
    const config = new Config({ count: 42 });

    expect(config.getByPath("count.nested")).toBeUndefined();
  });

  it("should return keys", () => {
    const config = new Config({ a: 1, b: 2, c: 3 });
    expect(config.keys()).toEqual(["a", "b", "c"]);
  });

  it("should check if key exists", () => {
    const config = new Config({ name: "test" });

    expect(config.has("name")).toBe(true);
    expect(config.has("missing")).toBe(false);
  });

  it("should return default when key is undefined", () => {
    const config = new Config({ name: "test" });

    expect(config.getOrDefault("name" as never, "default" as never)).toBe("test");
    expect(config.getOrDefault("missing" as never, "default" as never)).toBe("default");
  });

  it("should create from env variables", () => {
    process.env.TEST_PREFIX_PORT = "8080";
    process.env.TEST_PREFIX_NAME = "env-service";
    process.env.TEST_PREFIX_DEBUG = "true";

    try {
      const config = Config.fromEnv("TEST_PREFIX", { port: 3000, name: "default", debug: false });

      expect(config.get("port")).toBe(8080);
      expect(config.get("name")).toBe("env-service");
      expect(config.get("debug")).toBe(true);
    } finally {
      delete process.env.TEST_PREFIX_PORT;
      delete process.env.TEST_PREFIX_NAME;
      delete process.env.TEST_PREFIX_DEBUG;
    }
  });

  it("should use schema defaults when no env var set", () => {
    delete process.env.TEST_NODEF_PORT;

    const config = Config.fromEnv("TEST_NODEF", { port: 3000 });
    expect(config.get("port")).toBe(3000);
  });

  it("should merge two configs", () => {
    const c1 = new Config({ a: 1, b: 2 });
    const c2 = new Config({ b: 99, c: 3 });

    const merged = c1.merge(c2);
    expect(merged.get("a")).toBe(1);
    expect(merged.get("b")).toBe(99);
    expect(merged.get("c")).toBe(3);
  });

  it("should validate required field", () => {
    const config = new Config(
      { name: null },
      [{ field: "name", required: true }],
    );

    expect(config.isValid()).toBe(false);
    expect(config.getValidationErrors()).toContain('Field "name" is required');
  });

  it("should validate type", () => {
    const config = new Config(
      { port: "not-a-number" },
      [{ field: "port", type: "number" }],
    );

    expect(config.isValid()).toBe(false);
    expect(config.getValidationErrors()[0]).toContain("must be of type number");
  });

  it("should validate min/max", () => {
    const configLow = new Config(
      { port: 10 },
      [{ field: "port", type: "number", min: 1024 }],
    );
    expect(configLow.isValid()).toBe(false);
    expect(configLow.getValidationErrors()[0]).toContain("must be >=");

    const configHigh = new Config(
      { port: 99999 },
      [{ field: "port", type: "number", max: 65535 }],
    );
    expect(configHigh.isValid()).toBe(false);
    expect(configHigh.getValidationErrors()[0]).toContain("must be <=");
  });

  it("should validate pattern", () => {
    const config = new Config(
      { email: "invalid" },
      [{ field: "email", type: "string", pattern: /^[^@]+@[^@]+$/ }],
    );

    expect(config.isValid()).toBe(false);
    expect(config.getValidationErrors()[0]).toContain("does not match pattern");
  });

  it("should validate custom validate function", () => {
    const config = new Config(
      { value: 5 },
      [{ field: "value", validate: (v) => typeof v === "number" && v > 10 }],
    );

    expect(config.isValid()).toBe(false);
    expect(config.getValidationErrors()[0]).toContain("failed custom validation");
  });

  it("should pass valid validation", () => {
    const config = new Config(
      { port: 8080 },
      [{ field: "port", type: "number", min: 1, max: 65535 }],
    );

    expect(config.isValid()).toBe(true);
    expect(config.getValidationErrors()).toEqual([]);
  });

  it("should skip validation for missing optional fields", () => {
    const config = new Config(
      { name: "test" },
      [{ field: "missing", type: "string" }],
    );

    expect(config.isValid()).toBe(true);
  });

  it("should support custom error message", () => {
    const config = new Config(
      {},
      [{ field: "port", required: true, message: "Port is mandatory" }],
    );

    expect(config.getValidationErrors()).toContain("Port is mandatory");
  });

  it("should create validated config with Config.create", () => {
    expect(() => {
      Config.create(
        { port: "bad" },
        [{ field: "port", type: "number" }],
      );
    }).toThrow(ConfigurationError);
  });

  it("should create valid config with Config.create", () => {
    const config = Config.create({ port: 8080 }, [{ field: "port", type: "number" }]);
    expect(config.get("port")).toBe(8080);
  });

  it("should handle array values", () => {
    const config = new Config({ tags: ["a", "b", "c"] });
    expect(config.get("tags")).toEqual(["a", "b", "c"]);
  });

  it("should handle deeply nested paths", () => {
    const config = new Config({
      level1: {
        level2: {
          level3: {
            value: 42,
          },
        },
      },
    });

    expect(config.getByPath("level1.level2.level3.value")).toBe(42);
  });

  it("getAs should cast type", () => {
    const config = new Config({ count: 42 });
    const result = config.getAs<"count", string>("count");
    expect(typeof result).toBe("number");
  });
});
