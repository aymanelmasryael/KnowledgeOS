import { describe, it, expect } from "vitest";
import {
  RestTransportAdapter,
  GraphQLTransportAdapter,
  TransportRegistry,
} from "../src/transport.js";

describe("transport", () => {
  describe("RestTransportAdapter", () => {
    const adapter = new RestTransportAdapter();

    it("has correct name and type", () => {
      expect(adapter.name).toBe("rest");
      expect(adapter.transportType).toBe("rest");
    });

    it("parses request", () => {
      const raw = {
        body: { operationId: "knowledge.create", parameters: { type: "Test" } },
        headers: { authorization: "Bearer token123" },
      };
      const parsed = adapter.parseRequest(raw);
      expect(parsed.operationId).toBe("knowledge.create");
      expect(parsed.parameters).toEqual({ type: "Test" });
    });

    it("builds request context", () => {
      const request = adapter.parseRequest({
        body: { operationId: "test", parameters: {} },
        headers: {},
      });
      const ctx = adapter.buildRequestContext(request, { "x-request-id": "req-001" });
      expect(ctx.requestId).toBe("req-001");
      expect(ctx.transport).toBe("rest");
    });

    it("builds request context with auth headers", () => {
      const request = adapter.parseRequest({
        body: { operationId: "test", parameters: {} },
        headers: {},
      });
      const ctx = adapter.buildRequestContext(request, {
        "authorization": "Bearer token",
        "x-subject": "user-1",
        "x-scopes": "read,write",
      });
      expect(ctx.authentication).not.toBeNull();
      expect(ctx.authentication?.subject).toBe("user-1");
      expect(ctx.authentication?.scopes).toEqual(["read", "write"]);
    });

    it("formats success response", () => {
      const response = adapter.formatResponse({
        success: true,
        data: { id: "123" },
        error: null,
        metadata: {
          requestId: "req-001",
          timestamp: new Date().toISOString(),
          duration: 10,
          version: "1.0.0",
          transport: "rest",
          traceId: null,
          spanId: null,
          dryRun: false,
        },
        operations: [],
      });
      expect(response.statusCode).toBe(200);
    });

    it("formats error response with correct status codes", () => {
      const categories = [
        { category: "authentication", expected: 401 },
        { category: "authorization", expected: 403 },
        { category: "not_found", expected: 404 },
        { category: "conflict", expected: 409 },
        { category: "validation", expected: 400 },
        { category: "rate_limit", expected: 429 },
        { category: "timeout", expected: 408 },
        { category: "internal", expected: 500 },
      ];
      for (const { category, expected } of categories) {
        const response = adapter.formatError({
          success: false,
          data: null,
          error: {
            code: "TEST",
            message: "test",
            category,
            severity: "error",
            recoverable: false,
            retryable: false,
            retryAfter: null,
            details: [],
            suggestion: null,
            documentationUrl: null,
            traceId: null,
          },
          metadata: {
            requestId: "req-001",
            timestamp: new Date().toISOString(),
            duration: 0,
            version: "1.0.0",
            transport: "rest",
            traceId: null,
            spanId: null,
            dryRun: false,
          },
          operations: [],
        });
        expect(response.statusCode).toBe(expected);
      }
    });
  });

  describe("GraphQLTransportAdapter", () => {
    const adapter = new GraphQLTransportAdapter();

    it("has correct name and type", () => {
      expect(adapter.name).toBe("graphql");
      expect(adapter.transportType).toBe("graphql");
    });

    it("parses request", () => {
      const raw = {
        body: { operationName: "knowledge.create", variables: { type: "Test" } },
        headers: {},
      };
      const parsed = adapter.parseRequest(raw);
      expect(parsed.operationId).toBe("knowledge.create");
      expect(parsed.parameters).toEqual({ type: "Test" });
    });

    it("formats response in GraphQL format", () => {
      const response = adapter.formatResponse({
        success: true,
        data: { id: "123" },
        error: null,
        metadata: {
          requestId: "req-001",
          timestamp: new Date().toISOString(),
          duration: 10,
          version: "1.0.0",
          transport: "graphql",
          traceId: null,
          spanId: null,
          dryRun: false,
        },
        operations: [],
      });
      expect(response.statusCode).toBe(200);
      const body = response.body as Record<string, unknown>;
      expect(body["data"]).toEqual({ id: "123" });
      expect(body["errors"]).toEqual([]);
    });

    it("formats error in GraphQL format", () => {
      const response = adapter.formatError({
        success: false,
        data: null,
        error: {
          code: "API-VAL-001",
          message: "Validation failed",
          category: "validation",
          severity: "error",
          recoverable: true,
          retryable: false,
          retryAfter: null,
          details: [],
          suggestion: null,
          documentationUrl: null,
          traceId: null,
        },
        metadata: {
          requestId: "req-001",
          timestamp: new Date().toISOString(),
          duration: 0,
          version: "1.0.0",
          transport: "graphql",
          traceId: null,
          spanId: null,
          dryRun: false,
        },
        operations: [],
      });
      const body = response.body as Record<string, unknown>;
      expect(body["data"]).toBeNull();
      const errors = body["errors"] as Array<Record<string, unknown>>;
      expect(errors.length).toBe(1);
    });
  });

  describe("TransportRegistry", () => {
    it("registers adapter", () => {
      const registry = new TransportRegistry();
      registry.register(new RestTransportAdapter());
      expect(registry.hasAdapter("rest")).toBe(true);
      expect(registry.getCount()).toBe(1);
    });

    it("unregisters adapter", () => {
      const registry = new TransportRegistry();
      registry.register(new RestTransportAdapter());
      expect(registry.unregister("rest")).toBe(true);
      expect(registry.hasAdapter("rest")).toBe(false);
    });

    it("returns supported transports", () => {
      const registry = new TransportRegistry();
      registry.register(new RestTransportAdapter());
      registry.register(new GraphQLTransportAdapter());
      const transports = registry.getSupportedTransports();
      expect(transports).toContain("rest");
      expect(transports).toContain("graphql");
    });

    it("returns undefined for unknown adapter", () => {
      const registry = new TransportRegistry();
      expect(registry.getAdapter("grpc")).toBeUndefined();
    });
  });
});
