/**
 * KnowledgeOS TypeScript SDK — Error Tests
 */

import { describe, it, expect } from "vitest";
import {
  KnowledgeSDKError,
  ConfigurationError,
  TransportError,
  AuthenticationError,
  OperationError,
  VersionError,
  DiscoveryError,
  mapAPIError,
} from "../src/errors";

describe("KnowledgeSDKError", () => {
  it("creates error with all params", () => {
    const err = new KnowledgeSDKError({
      code: "TEST-001",
      message: "test message",
      category: "test",
      recoverable: true,
      retryable: false,
      retryAfter: 1000,
      details: [{ field: "name", code: "REQUIRED", message: "required" }],
      suggestion: "try again",
      documentationUrl: "https://docs.example.com",
    });
    expect(err.code).toBe("TEST-001");
    expect(err.message).toBe("test message");
    expect(err.category).toBe("test");
    expect(err.recoverable).toBe(true);
    expect(err.retryable).toBe(false);
    expect(err.retryAfter).toBe(1000);
    expect(err.details).toHaveLength(1);
    expect(err.suggestion).toBe("try again");
    expect(err.documentationUrl).toBe("https://docs.example.com");
  });

  it("creates error with defaults", () => {
    const err = new KnowledgeSDKError({
      code: "TEST-002",
      message: "minimal",
      category: "test",
    });
    expect(err.recoverable).toBe(false);
    expect(err.retryable).toBe(false);
    expect(err.retryAfter).toBeNull();
    expect(err.details).toHaveLength(0);
    expect(err.suggestion).toBeNull();
    expect(err.documentationUrl).toBeNull();
  });

  it("serializes to JSON", () => {
    const err = new KnowledgeSDKError({
      code: "TEST-003",
      message: "json test",
      category: "test",
    });
    const json = err.toJSON();
    expect(json.code).toBe("TEST-003");
    expect(json.message).toBe("json test");
  });

  it("is an instance of Error", () => {
    const err = new KnowledgeSDKError({
      code: "TEST-004",
      message: "instance",
      category: "test",
    });
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(KnowledgeSDKError);
    expect(err.name).toBe("KnowledgeSDKError");
  });
});

describe("Specific SDK Errors", () => {
  it("ConfigurationError", () => {
    const err = new ConfigurationError("bad config");
    expect(err.code).toBe("SDK-CONFIG-001");
    expect(err.category).toBe("configuration");
    expect(err.recoverable).toBe(false);
    expect(err.name).toBe("ConfigurationError");
  });

  it("TransportError", () => {
    const err = new TransportError("network fail");
    expect(err.code).toBe("SDK-TRANSPORT-001");
    expect(err.category).toBe("transport");
    expect(err.retryable).toBe(true);
    expect(err.name).toBe("TransportError");
  });

  it("AuthenticationError", () => {
    const err = new AuthenticationError("no token");
    expect(err.code).toBe("SDK-AUTH-001");
    expect(err.category).toBe("authentication");
    expect(err.recoverable).toBe(false);
    expect(err.name).toBe("AuthenticationError");
  });

  it("OperationError", () => {
    const err = new OperationError("op failed");
    expect(err.code).toBe("SDK-OP-001");
    expect(err.category).toBe("operation");
    expect(err.recoverable).toBe(true);
    expect(err.name).toBe("OperationError");
  });

  it("VersionError", () => {
    const err = new VersionError("bad version");
    expect(err.code).toBe("SDK-VERSION-001");
    expect(err.category).toBe("versioning");
    expect(err.recoverable).toBe(true);
    expect(err.name).toBe("VersionError");
  });

  it("DiscoveryError", () => {
    const err = new DiscoveryError("not found");
    expect(err.code).toBe("SDK-DISCOVERY-001");
    expect(err.category).toBe("discovery");
    expect(err.retryable).toBe(true);
    expect(err.name).toBe("DiscoveryError");
  });
});

describe("mapAPIError", () => {
  it("maps API error to SDK error", () => {
    const apiErr = {
      code: "VALIDATION-001",
      message: "invalid input",
      category: "validation",
      recoverable: true,
      retryable: false,
      retryAfterMs: 500,
      fields: [{ field: "name", code: "REQUIRED", message: "required" }],
      suggestion: "provide name",
      documentationUrl: "https://docs.example.com",
    };
    const sdkErr = mapAPIError(apiErr);
    expect(sdkErr).toBeInstanceOf(KnowledgeSDKError);
    expect(sdkErr.code).toBe("VALIDATION-001");
    expect(sdkErr.message).toBe("invalid input");
    expect(sdkErr.category).toBe("validation");
    expect(sdkErr.recoverable).toBe(true);
    expect(sdkErr.retryable).toBe(false);
    expect(sdkErr.retryAfter).toBe(500);
    expect(sdkErr.details).toHaveLength(1);
    expect(sdkErr.suggestion).toBe("provide name");
    expect(sdkErr.documentationUrl).toBe("https://docs.example.com");
  });

  it("maps API error with defaults", () => {
    const apiErr = {
      code: "GENERIC",
      message: "something",
    };
    const sdkErr = mapAPIError(apiErr);
    expect(sdkErr.category).toBe("unknown");
    expect(sdkErr.recoverable).toBe(false);
    expect(sdkErr.retryable).toBe(false);
    expect(sdkErr.retryAfter).toBeNull();
    expect(sdkErr.details).toHaveLength(0);
  });
});
