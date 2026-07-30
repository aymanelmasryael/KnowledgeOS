import { describe, it, expect } from "vitest";
import { PersistenceError, persistenceError } from "./errors.js";

describe("PersistenceError", () => {
  it("should create error with code, message, and retryable flag", () => {
    const err = new PersistenceError("test message", {
      code: "BACKEND_UNAVAILABLE",
      retryable: true,
    });

    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(PersistenceError);
    expect(err.message).toBe("test message");
    expect(err.persistenceCode).toBe("BACKEND_UNAVAILABLE");
    expect(err.retryable).toBe(true);
    expect(err.name).toBe("PersistenceError");
  });

  it("should accept optional context", () => {
    const err = new PersistenceError("context test", {
      code: "SERIALIZATION_FAILED",
      retryable: false,
      context: { path: "/data/file.json" },
    });

    expect(err.errorContext).toEqual({ path: "/data/file.json" });
  });

  it("should accept optional KernelErrorOptions", () => {
    const cause = new Error("root cause");
    const err = new PersistenceError("with cause", {
      code: "RECOVERY_FAILED",
      retryable: false,
    }, { cause, severity: "warning" });

    expect(err.cause).toBe(cause);
  });

  it("should have category 'service'", () => {
    const err = new PersistenceError("category test", {
      code: "PERSIST_FAILED",
      retryable: true,
    });

    expect(err.category).toBe("service");
  });

  it("should have a timestamp", () => {
    const before = new Date().toISOString();
    const err = new PersistenceError("ts test", {
      code: "BACKEND_UNAVAILABLE",
      retryable: true,
    });
    const after = new Date().toISOString();

    expect(err.timestamp >= before).toBe(true);
    expect(err.timestamp <= after).toBe(true);
  });

  it("should serialize to JSON via toJSON()", () => {
    const err = new PersistenceError("json test", {
      code: "FORMAT_MISMATCH",
      retryable: false,
    });

    const json = err.toJSON();
    expect(json.name).toBe("PersistenceError");
    expect(json.code).toBe("FORMAT_MISMATCH");
    expect(json.message).toBe("json test");
    expect(json.category).toBe("service");
  });
});

describe("persistenceError helper", () => {
  it("should create PersistenceError with correct retryable mapping", () => {
    const retryable = persistenceError("BACKEND_UNAVAILABLE", "unavailable");
    expect(retryable.retryable).toBe(true);

    const notRetryable = persistenceError("BACKEND_CORRUPTED", "corrupted");
    expect(notRetryable.retryable).toBe(false);
  });

  it("should set correct code for each error type", () => {
    const cases: Array<[string, boolean]> = [
      ["BACKEND_UNAVAILABLE", true],
      ["BACKEND_NOT_INITIALIZED", false],
      ["BACKEND_CORRUPTED", false],
      ["BACKEND_TIMEOUT", true],
      ["STORAGE_QUOTA_EXCEEDED", false],
      ["SERIALIZATION_FAILED", false],
      ["DESERIALIZATION_FAILED", false],
      ["FORMAT_MISMATCH", false],
      ["VERSION_CONFLICT", false],
      ["RECOVERY_FAILED", false],
      ["INTEGRITY_VIOLATION", false],
      ["REFERENCE_VIOLATION", false],
      ["PERSIST_FAILED", true],
      ["PARTIAL_PERSIST", false],
      ["CLEAR_FAILED", true],
      ["PERSISTENCE_INTERNAL_ERROR", false],
      ["ALREADY_INITIALIZED", false],
      ["INVALID_CONFIGURATION", false],
    ];

    for (const [code, expectedRetryable] of cases) {
      const err = persistenceError(code as Parameters<typeof persistenceError>[0], `msg: ${code}`);
      expect(err.persistenceCode).toBe(code);
      expect(err.retryable).toBe(expectedRetryable);
    }
  });

  it("should pass context through", () => {
    const err = persistenceError("BACKEND_UNAVAILABLE", "down", { host: "localhost" });
    expect(err.errorContext).toEqual({ host: "localhost" });
  });
});
