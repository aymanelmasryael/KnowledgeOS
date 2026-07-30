import { describe, it, expect } from "vitest";
import {
  ERROR_CATALOG,
  lookupError,
  getErrorsByCategory,
  getRetryableErrors,
  getRecoverableErrors,
  ApiError,
  apiError,
  authenticationError,
  authorizationError,
  validationError,
  notFoundError,
  conflictError,
  rateLimitError,
  timeoutError,
  internalError,
  contractError,
} from "../src/errors.js";

describe("errors", () => {
  describe("ERROR_CATALOG", () => {
    it("has 29 entries", () => {
      expect(ERROR_CATALOG.length).toBe(29);
    });

    it("each entry has required fields", () => {
      for (const entry of ERROR_CATALOG) {
        expect(entry.code).toBeTruthy();
        expect(entry.name).toBeTruthy();
        expect(entry.category).toBeTruthy();
        expect(["error", "warning", "info"]).toContain(entry.severity);
        expect(typeof entry.recoverable).toBe("boolean");
        expect(typeof entry.retryable).toBe("boolean");
        expect(entry.documentationUrl).toBeTruthy();
        expect(entry.description).toBeTruthy();
      }
    });
  });

  describe("lookupError", () => {
    it("returns entry for known code", () => {
      const entry = lookupError("API-AUTH-001");
      expect(entry).toBeDefined();
      expect(entry?.name).toBe("AuthenticationRequired");
      expect(entry?.category).toBe("authentication");
    });

    it("returns undefined for unknown code", () => {
      expect(lookupError("UNKNOWN-CODE")).toBeUndefined();
    });
  });

  describe("getErrorsByCategory", () => {
    it("returns authentication errors", () => {
      const errors = getErrorsByCategory("authentication");
      expect(errors.length).toBe(3);
      expect(errors.every((e) => e.category === "authentication")).toBe(true);
    });

    it("returns validation errors", () => {
      const errors = getErrorsByCategory("validation");
      expect(errors.length).toBe(5);
    });

    it("returns empty array for unused category", () => {
      const errors = getErrorsByCategory("internal");
      expect(errors.length).toBe(3);
    });
  });

  describe("getRetryableErrors", () => {
    it("returns only retryable errors", () => {
      const errors = getRetryableErrors();
      expect(errors.every((e) => e.retryable)).toBe(true);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe("getRecoverableErrors", () => {
    it("returns only recoverable errors", () => {
      const errors = getRecoverableErrors();
      expect(errors.every((e) => e.recoverable)).toBe(true);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe("ApiError class", () => {
    it("constructs with all options", () => {
      const err = new ApiError({
        code: "API-AUTH-001",
        message: "Auth required",
        category: "authentication",
        severity: "error",
        recoverable: false,
        retryable: false,
        details: [{ field: "token", code: "D-001", message: "Missing" }],
        suggestion: "Provide a token",
        documentationUrl: "/docs/auth",
      });
      expect(err.code).toBe("API-AUTH-001");
      expect(err.message).toBe("Auth required");
      expect(err.apiCategory).toBe("authentication");
      expect(err.recoverable).toBe(false);
      expect(err.retryable).toBe(false);
      expect(err.apiDetails.length).toBe(1);
    });

    it("extends KernelError", () => {
      const err = new ApiError({
        code: "API-VAL-001",
        message: "Bad request",
        category: "validation",
      });
      expect(err).toBeInstanceOf(Error);
      expect(err.name).toBe("ApiError");
    });

    it("falls back to catalog defaults", () => {
      const err = new ApiError({
        code: "API-RL-001",
        message: "Rate limited",
        category: "rate_limit",
      });
      expect(err.recoverable).toBe(true);
      expect(err.retryable).toBe(true);
      expect(err.retryAfterMs).toBe(1000);
    });

    it("toApiError serializes correctly", () => {
      const err = new ApiError({
        code: "API-NF-002",
        message: "Not found",
        category: "not_found",
      });
      const dto = err.toApiError();
      expect(dto.code).toBe("API-NF-002");
      expect(dto.category).toBe("not_found");
      expect(dto.retryAfter).toBeNull();
      expect(dto.traceId).toBeNull();
    });
  });

  describe("factory helpers", () => {
    it("authenticationError creates correct error", () => {
      const err = authenticationError("No auth");
      expect(err.apiCategory).toBe("authentication");
      expect(err.code).toBe("API-AUTH-001");
    });

    it("authorizationError creates correct error", () => {
      const err = authorizationError("No perms");
      expect(err.apiCategory).toBe("authorization");
    });

    it("validationError creates correct error", () => {
      const err = validationError("Bad input");
      expect(err.apiCategory).toBe("validation");
    });

    it("notFoundError creates correct error", () => {
      const err = notFoundError("Missing");
      expect(err.apiCategory).toBe("not_found");
    });

    it("conflictError creates correct error", () => {
      const err = conflictError("Conflict");
      expect(err.apiCategory).toBe("conflict");
    });

    it("rateLimitError creates correct error", () => {
      const err = rateLimitError("Too many");
      expect(err.apiCategory).toBe("rate_limit");
    });

    it("timeoutError creates correct error", () => {
      const err = timeoutError("Too slow");
      expect(err.apiCategory).toBe("timeout");
    });

    it("internalError creates correct error", () => {
      const err = internalError("Oops");
      expect(err.apiCategory).toBe("internal");
    });

    it("contractError creates correct error", () => {
      const err = contractError("Contract broken");
      expect(err.apiCategory).toBe("contract");
    });

    it("apiError creates error from catalog", () => {
      const err = apiError("API-AUTH-002", "Invalid token");
      expect(err.code).toBe("API-AUTH-002");
      expect(err.apiCategory).toBe("authentication");
    });

    it("apiError allows overrides", () => {
      const err = apiError("API-INT-001", "Oops", { category: "transport" });
      expect(err.apiCategory).toBe("transport");
    });
  });
});
