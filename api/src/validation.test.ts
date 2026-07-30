import { describe, it, expect } from "vitest";
import {
  validateRequest,
  validateAuthentication,
  validateAuthorization,
  validateParameters,
  validateOperation,
  validateRuntime,
  validateAllLayers,
} from "../src/validation.js";
import type { RequestContext } from "../src/types.js";
import type { OperationDescriptor } from "../src/metadata.js";
import type { ContractSchema } from "../src/contracts.js";

function createTestRequest(overrides: Partial<RequestContext> = {}): RequestContext {
  return {
    requestId: "test-req-001",
    timestamp: new Date().toISOString(),
    transport: "rest",
    transportMetadata: {},
    authentication: null,
    authorization: null,
    idempotencyKey: null,
    dryRun: false,
    traceId: null,
    spanId: null,
    timeout: null,
    ...overrides,
  };
}

function createTestOperation(overrides: Partial<OperationDescriptor> = {}): OperationDescriptor {
  return {
    id: "test.op",
    name: "Test",
    description: "Test operation",
    category: "knowledge",
    kind: "query",
    version: "1.0.0",
    requestType: null,
    responseType: null,
    permissions: [],
    capabilities: [],
    validationProfile: { name: "default", layers: [], rules: [] },
    timeout: 30000,
    idempotent: true,
    deprecated: false,
    deprecatedMessage: null,
    experimental: false,
    tags: [],
    metadata: {},
    ...overrides,
  };
}

describe("validation", () => {
  describe("validateRequest", () => {
    it("passes for valid request", () => {
      const result = validateRequest(createTestRequest());
      expect(result.valid).toBe(true);
      expect(result.violations.length).toBe(0);
    });

    it("fails for missing requestId", () => {
      const result = validateRequest(createTestRequest({ requestId: "" }));
      expect(result.valid).toBe(false);
      expect(result.violations.some((v) => v.code === "REQ-001")).toBe(true);
    });

    it("fails for missing timestamp", () => {
      const result = validateRequest(createTestRequest({ timestamp: "" }));
      expect(result.valid).toBe(false);
      expect(result.violations.some((v) => v.code === "REQ-002")).toBe(true);
    });

    it("fails for invalid transport", () => {
      const result = validateRequest(createTestRequest({ transport: "invalid" as RequestContext["transport"] }));
      expect(result.valid).toBe(false);
      expect(result.violations.some((v) => v.code === "REQ-004")).toBe(true);
    });

    it("fails for negative timeout", () => {
      const result = validateRequest(createTestRequest({ timeout: -1 }));
      expect(result.valid).toBe(false);
      expect(result.violations.some((v) => v.code === "REQ-005")).toBe(true);
    });
  });

  describe("validateAuthentication", () => {
    it("passes when no auth required and no auth", () => {
      const result = validateAuthentication(createTestRequest(), false);
      expect(result.valid).toBe(true);
    });

    it("fails when auth required but not provided", () => {
      const result = validateAuthentication(createTestRequest(), true);
      expect(result.valid).toBe(false);
      expect(result.violations.some((v) => v.code === "AUTH-001")).toBe(true);
    });

    it("passes when auth required and provided", () => {
      const request = createTestRequest({
        authentication: {
          subject: "user-1",
          method: "token",
          token: "abc",
          scopes: [],
          expiresAt: null,
          metadata: {},
        },
      });
      const result = validateAuthentication(request, true);
      expect(result.valid).toBe(true);
    });

    it("warns for expired token", () => {
      const request = createTestRequest({
        authentication: {
          subject: "user-1",
          method: "token",
          token: "abc",
          scopes: [],
          expiresAt: "2020-01-01T00:00:00Z",
          metadata: {},
        },
      });
      const result = validateAuthentication(request, true);
      expect(result.violations.some((v) => v.code === "AUTH-004")).toBe(true);
    });
  });

  describe("validateAuthorization", () => {
    it("passes when no permissions required", () => {
      const op = createTestOperation({ permissions: [] });
      const result = validateAuthorization(createTestRequest(), op);
      expect(result.valid).toBe(true);
    });

    it("fails when permissions required but no authorization", () => {
      const op = createTestOperation({ permissions: [{ action: "read", resource: "knowledge" }] });
      const result = validateAuthorization(createTestRequest(), op);
      expect(result.valid).toBe(false);
      expect(result.violations.some((v) => v.code === "AUTHZ-001")).toBe(true);
    });

    it("passes when correct permissions present", () => {
      const op = createTestOperation({ permissions: [{ action: "read", resource: "knowledge" }] });
      const request = createTestRequest({
        authorization: {
          permissions: ["read:knowledge"],
          roles: [],
          constraints: {},
        },
      });
      const result = validateAuthorization(request, op);
      expect(result.valid).toBe(true);
    });

    it("fails when missing specific permission", () => {
      const op = createTestOperation({ permissions: [{ action: "delete", resource: "knowledge" }] });
      const request = createTestRequest({
        authorization: {
          permissions: ["read:knowledge"],
          roles: [],
          constraints: {},
        },
      });
      const result = validateAuthorization(request, op);
      expect(result.valid).toBe(false);
      expect(result.violations.some((v) => v.code === "AUTHZ-002")).toBe(true);
    });
  });

  describe("validateParameters", () => {
    it("passes with no contract", () => {
      const result = validateParameters({}, undefined);
      expect(result.valid).toBe(true);
    });

    it("passes with valid parameters", () => {
      const contract: ContractSchema = {
        operationId: "test",
        inputFields: [
          { name: "name", type: "string", required: true, description: "Name" },
        ],
        outputFields: [],
        errors: [],
      };
      const result = validateParameters({ name: "test" }, contract);
      expect(result.valid).toBe(true);
    });

    it("fails for missing required field", () => {
      const contract: ContractSchema = {
        operationId: "test",
        inputFields: [
          { name: "name", type: "string", required: true, description: "Name" },
        ],
        outputFields: [],
        errors: [],
      };
      const result = validateParameters({}, contract);
      expect(result.valid).toBe(false);
      expect(result.violations.some((v) => v.code === "PARAM-001")).toBe(true);
    });

    it("validates minLength constraint", () => {
      const contract: ContractSchema = {
        operationId: "test",
        inputFields: [
          { name: "name", type: "string", required: true, description: "Name", constraints: { minLength: 3 } },
        ],
        outputFields: [],
        errors: [],
      };
      const result = validateParameters({ name: "ab" }, contract);
      expect(result.valid).toBe(false);
      expect(result.violations.some((v) => v.code === "PARAM-002")).toBe(true);
    });

    it("validates minimum constraint", () => {
      const contract: ContractSchema = {
        operationId: "test",
        inputFields: [
          { name: "count", type: "number", required: true, description: "Count", constraints: { minimum: 5 } },
        ],
        outputFields: [],
        errors: [],
      };
      const result = validateParameters({ count: 3 }, contract);
      expect(result.valid).toBe(false);
      expect(result.violations.some((v) => v.code === "PARAM-004")).toBe(true);
    });

    it("validates enum constraint", () => {
      const contract: ContractSchema = {
        operationId: "test",
        inputFields: [
          { name: "dir", type: "string", required: true, description: "Direction", constraints: { enum: ["asc", "desc"] } },
        ],
        outputFields: [],
        errors: [],
      };
      const result = validateParameters({ dir: "invalid" }, contract);
      expect(result.valid).toBe(false);
      expect(result.violations.some((v) => v.code === "PARAM-006")).toBe(true);
    });
  });

  describe("validateOperation", () => {
    it("passes for normal operation", () => {
      const op = createTestOperation();
      const result = validateOperation(op, {
        requestId: "test",
        operationId: "test.op",
        subject: null,
        permissions: [],
        parameters: {},
        dryRun: false,
        traceId: null,
        spanId: null,
        timeout: null,
        timestamp: new Date().toISOString(),
      });
      expect(result.valid).toBe(true);
    });

    it("warns for deprecated operation", () => {
      const op = createTestOperation({ deprecated: true, deprecatedMessage: "Use new op" });
      const result = validateOperation(op, {
        requestId: "test",
        operationId: "test.op",
        subject: null,
        permissions: [],
        parameters: {},
        dryRun: false,
        traceId: null,
        spanId: null,
        timeout: null,
        timestamp: new Date().toISOString(),
      });
      expect(result.violations.some((v) => v.code === "OP-001" && v.severity === "warning")).toBe(true);
    });

    it("info for experimental operation", () => {
      const op = createTestOperation({ experimental: true });
      const result = validateOperation(op, {
        requestId: "test",
        operationId: "test.op",
        subject: null,
        permissions: [],
        parameters: {},
        dryRun: false,
        traceId: null,
        spanId: null,
        timeout: null,
        timestamp: new Date().toISOString(),
      });
      expect(result.violations.some((v) => v.code === "OP-002" && v.severity === "info")).toBe(true);
    });
  });

  describe("validateRuntime", () => {
    it("passes for normal request", () => {
      const op = createTestOperation();
      const result = validateRuntime(createTestRequest(), op);
      expect(result.valid).toBe(true);
    });

    it("warns for dry run on query", () => {
      const op = createTestOperation({ kind: "query" });
      const result = validateRuntime(createTestRequest({ dryRun: true }), op);
      expect(result.violations.some((v) => v.code === "RUNTIME-001")).toBe(true);
    });

    it("warns for idempotency key on non-idempotent", () => {
      const op = createTestOperation({ idempotent: false });
      const result = validateRuntime(createTestRequest({ idempotencyKey: "key-1" }), op);
      expect(result.violations.some((v) => v.code === "RUNTIME-002")).toBe(true);
    });
  });

  describe("validateAllLayers", () => {
    it("passes for valid request and operation", () => {
      const op = createTestOperation();
      const result = validateAllLayers(createTestRequest(), op, {}, undefined);
      expect(result.valid).toBe(true);
    });

    it("collects violations from multiple layers", () => {
      const op = createTestOperation({ permissions: [{ action: "read", resource: "knowledge" }] });
      const request = createTestRequest({ requestId: "" });
      const result = validateAllLayers(request, op, {}, undefined);
      expect(result.violations.length).toBeGreaterThan(0);
    });
  });
});
