import { describe, it, expect } from "vitest";
import {
  KernelError,
  ConfigurationError,
  DependencyError,
  LifecycleError,
  EventError,
  ServiceError,
  ValidationError,
} from "./errors.js";

describe("KernelError", () => {
  it("should create with required options", () => {
    const error = new KernelError({ code: "K-001", message: "test", category: "kernel" });

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(KernelError);
    expect(error.name).toBe("KernelError");
    expect(error.code).toBe("K-001");
    expect(error.message).toBe("test");
    expect(error.category).toBe("kernel");
    expect(error.severity).toBe("error");
    expect(error.details).toEqual([]);
    expect(error.suggestion).toBeUndefined();
    expect(error.timestamp).toBeDefined();
  });

  it("should accept optional fields", () => {
    const cause = new Error("root cause");
    const error = new KernelError({
      code: "K-002",
      message: "test",
      category: "configuration",
      severity: "warning",
      details: [{ code: "D-1", message: "bad field", field: "name" }],
      suggestion: "try something else",
      cause,
    });

    expect(error.severity).toBe("warning");
    expect(error.details).toHaveLength(1);
    expect(error.details[0]!.field).toBe("name");
    expect(error.suggestion).toBe("try something else");
    expect(error.cause).toBe(cause);
  });

  it("should serialize to JSON", () => {
    const error = new KernelError({ code: "K-003", message: "json test", category: "kernel" });
    const json = error.toJSON();

    expect(json.code).toBe("K-003");
    expect(json.message).toBe("json test");
    expect(json.category).toBe("kernel");
    expect(json.severity).toBe("error");
    expect(typeof json.timestamp).toBe("string");
  });

  it("should be catchable as Error", () => {
    try {
      throw new KernelError({ code: "K-004", message: "catch me", category: "kernel" });
    } catch (err) {
      expect(err).toBeInstanceOf(KernelError);
      expect(err).toBeInstanceOf(Error);
      expect((err as KernelError).code).toBe("K-004");
    }
  });

  it("should default severity to error", () => {
    const error = new KernelError({ code: "K-005", message: "default severity", category: "kernel" });
    expect(error.severity).toBe("error");
  });
});

describe("ConfigurationError", () => {
  it("should create with defaults", () => {
    const error = new ConfigurationError("config bad");

    expect(error).toBeInstanceOf(KernelError);
    expect(error).toBeInstanceOf(ConfigurationError);
    expect(error.name).toBe("ConfigurationError");
    expect(error.code).toBe("CONFIG-001");
    expect(error.category).toBe("configuration");
    expect(error.message).toBe("config bad");
  });

  it("should accept custom code", () => {
    const error = new ConfigurationError("custom", { code: "CUSTOM-CFG" });
    expect(error.code).toBe("CUSTOM-CFG");
  });

  it("should accept cause", () => {
    const cause = new Error("parse error");
    const error = new ConfigurationError("bad config", { cause });
    expect(error.cause).toBe(cause);
  });
});

describe("DependencyError", () => {
  it("should create with defaults", () => {
    const error = new DependencyError("missing dep");

    expect(error).toBeInstanceOf(KernelError);
    expect(error).toBeInstanceOf(DependencyError);
    expect(error.name).toBe("DependencyError");
    expect(error.code).toBe("DEP-001");
    expect(error.category).toBe("dependency");
  });
});

describe("LifecycleError", () => {
  it("should create with defaults", () => {
    const error = new LifecycleError("bad transition");

    expect(error).toBeInstanceOf(KernelError);
    expect(error).toBeInstanceOf(LifecycleError);
    expect(error.name).toBe("LifecycleError");
    expect(error.code).toBe("LIFECYCLE-001");
    expect(error.category).toBe("lifecycle");
  });
});

describe("EventError", () => {
  it("should create with defaults", () => {
    const error = new EventError("event failed");

    expect(error).toBeInstanceOf(KernelError);
    expect(error).toBeInstanceOf(EventError);
    expect(error.name).toBe("EventError");
    expect(error.code).toBe("EVENT-001");
    expect(error.category).toBe("event");
  });
});

describe("ServiceError", () => {
  it("should create with defaults", () => {
    const error = new ServiceError("service missing");

    expect(error).toBeInstanceOf(KernelError);
    expect(error).toBeInstanceOf(ServiceError);
    expect(error.name).toBe("ServiceError");
    expect(error.code).toBe("SERVICE-001");
    expect(error.category).toBe("service");
  });
});

describe("ValidationError", () => {
  it("should create with defaults", () => {
    const error = new ValidationError("invalid data");

    expect(error).toBeInstanceOf(KernelError);
    expect(error).toBeInstanceOf(ValidationError);
    expect(error.name).toBe("ValidationError");
    expect(error.code).toBe("VAL-001");
    expect(error.category).toBe("validation");
  });
});

describe("Error hierarchy edge cases", () => {
  it("should preserve error stack trace", () => {
    const error = new KernelError({ code: "K-STACK", message: "stack", category: "kernel" });
    expect(error.stack).toBeDefined();
    expect(error.stack).toContain("KernelError");
  });

  it("should handle empty details array", () => {
    const error = new KernelError({ code: "K-DETAILS", message: "details", category: "kernel", details: [] });
    expect(error.details).toEqual([]);
  });

  it("should handle multiple details", () => {
    const error = new KernelError({
      code: "K-MULTI",
      message: "multi",
      category: "validation",
      details: [
        { code: "D1", message: "first", field: "a" },
        { code: "D2", message: "second", field: "b" },
        { code: "D3", message: "third" },
      ],
    });
    expect(error.details).toHaveLength(3);
    expect(error.details[0]!.field).toBe("a");
    expect(error.details[1]!.field).toBe("b");
    expect(error.details[2]!.field).toBeUndefined();
  });

  it("should accept all severity levels", () => {
    for (const severity of ["error", "warning", "info"] as const) {
      const error = new KernelError({ code: `K-${severity}`, message: severity, category: "kernel", severity });
      expect(error.severity).toBe(severity);
    }
  });
});
