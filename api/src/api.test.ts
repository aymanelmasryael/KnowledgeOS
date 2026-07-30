import { describe, it, expect } from "vitest";
import { PublicAPI } from "../src/api.js";
import { createRequestContext } from "../src/pipeline.js";

describe("PublicAPI", () => {
  describe("constructor", () => {
    it("creates with default config", () => {
      const api = new PublicAPI();
      expect(api.getVersion()).toBe("1.0.0");
      expect(api.getApiVersion()).toBe("v1");
    });

    it("creates with custom config", () => {
      const api = new PublicAPI({ version: "2.0.0", apiVersion: "v2" });
      expect(api.getVersion()).toBe("2.0.0");
      expect(api.getApiVersion()).toBe("v2");
    });
  });

  describe("execute", () => {
    it("returns error for unknown operation", async () => {
      const api = new PublicAPI();
      const request = createRequestContext("rest");
      const result = await api.execute("unknown.op", request);
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe("API-NF-001");
    });

    it("validates request before execution", async () => {
      const api = new PublicAPI();
      const request = createRequestContext("rest", { requestId: "" });
      const result = await api.execute("knowledge.create", request);
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe("API-VAL-001");
    });

    it("validates authentication for protected operations", async () => {
      const api = new PublicAPI();
      api.registerHandler("knowledge.create", async (ctx) => ({
        success: true,
        data: { id: "123" },
        error: null,
        metadata: {
          requestId: ctx.requestId,
          timestamp: new Date().toISOString(),
          duration: 5,
          version: "1.0.0",
          transport: "internal",
          traceId: null,
          spanId: null,
          dryRun: false,
        },
        operations: [],
      }));
      const request = createRequestContext("rest");
      const result = await api.execute("knowledge.create", request);
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe("API-VAL-001");
    });

    it("executes handler for valid request", async () => {
      const api = new PublicAPI();
      api.registerHandler("system.status", async (ctx) => ({
        success: true,
        data: { version: "1.0.0", state: "running" },
        error: null,
        metadata: {
          requestId: ctx.requestId,
          timestamp: new Date().toISOString(),
          duration: 5,
          version: "1.0.0",
          transport: "internal",
          traceId: null,
          spanId: null,
          dryRun: false,
        },
        operations: [],
      }));
      const request = createRequestContext("rest");
      const result = await api.execute("system.status", request);
      expect(result.success).toBe(true);
      expect(result.data).toEqual({ version: "1.0.0", state: "running" });
    });
  });

  describe("describe", () => {
    it("returns platform description", () => {
      const api = new PublicAPI();
      const desc = api.describe();
      expect(desc.version).toBe("1.0.0");
      expect(desc.apiVersion).toBe("v1");
      expect(desc.operationGroups.length).toBe(6);
      expect(desc.errorCatalog.totalErrors).toBe(29);
      expect(desc.transportSupport.length).toBe(6);
      expect(desc.capabilities.length).toBeGreaterThan(0);
    });

    it("includes all operation groups with counts", () => {
      const api = new PublicAPI();
      const desc = api.describe();
      const groups = desc.operationGroups;
      expect(groups.find((g) => g.group === "knowledge")?.count).toBe(8);
      expect(groups.find((g) => g.group === "graph")?.count).toBe(7);
      expect(groups.find((g) => g.group === "search")?.count).toBe(4);
      expect(groups.find((g) => g.group === "event")?.count).toBe(5);
      expect(groups.find((g) => g.group === "domain")?.count).toBe(1);
      expect(groups.find((g) => g.group === "system")?.count).toBe(2);
    });

    it("includes permissions", () => {
      const api = new PublicAPI();
      const desc = api.describe();
      expect(desc.permissions.length).toBeGreaterThan(0);
    });

    it("includes error catalog categories", () => {
      const api = new PublicAPI();
      const desc = api.describe();
      expect(desc.errorCatalog.categories["authentication"]).toBe(3);
      expect(desc.errorCatalog.categories["validation"]).toBe(5);
    });
  });

  describe("getOperations", () => {
    it("returns all 27 operations", () => {
      const api = new PublicAPI();
      expect(api.getOperations().length).toBe(27);
    });
  });

  describe("getOperation", () => {
    it("returns operation by id", () => {
      const api = new PublicAPI();
      expect(api.getOperation("knowledge.create")?.id).toBe("knowledge.create");
    });

    it("returns undefined for unknown", () => {
      const api = new PublicAPI();
      expect(api.getOperation("unknown")).toBeUndefined();
    });
  });

  describe("handler registration", () => {
    it("registers and unregisters handler", () => {
      const api = new PublicAPI();
      api.registerHandler("test.op", async () => ({
        success: true,
        data: null,
        error: null,
        metadata: {
          requestId: "test",
          timestamp: new Date().toISOString(),
          duration: 0,
          version: "1.0.0",
          transport: "internal",
          traceId: null,
          spanId: null,
          dryRun: false,
        },
        operations: [],
      }));
      expect(api.getPipeline().getHandlerCount()).toBe(1);
      api.unregisterHandler("test.op");
      expect(api.getPipeline().getHandlerCount()).toBe(0);
    });
  });

  describe("middleware registration", () => {
    it("registers and removes middleware", () => {
      const api = new PublicAPI();
      api.useMiddleware("test", async (_ctx, next) => next());
      expect(api.getPipeline().getMiddlewareCount()).toBe(1);
      api.removeMiddleware("test");
      expect(api.getPipeline().getMiddlewareCount()).toBe(0);
    });
  });

  describe("interceptor registration", () => {
    it("adds and removes interceptor", () => {
      const api = new PublicAPI();
      api.addInterceptor({
        name: "test",
        phases: ["before_execute"],
        beforeExecute: async () => {},
      });
      expect(api.getPipeline().getInterceptorCount()).toBe(1);
      api.removeInterceptor("test");
      expect(api.getPipeline().getInterceptorCount()).toBe(0);
    });
  });

  describe("transport registry", () => {
    it("has rest and graphql adapters by default", () => {
      const api = new PublicAPI();
      const registry = api.getTransportRegistry();
      expect(registry.hasAdapter("rest")).toBe(true);
      expect(registry.hasAdapter("graphql")).toBe(true);
    });

    it("registers custom transport", () => {
      const api = new PublicAPI();
      api.registerTransport({
        name: "custom",
        transportType: "grpc",
        parseRequest: (raw) => ({ operationId: "", parameters: {}, headers: {}, rawBody: raw }),
        buildRequestContext: (_req) => ({
          requestId: "test",
          timestamp: new Date().toISOString(),
          transport: "grpc",
          transportMetadata: {},
          authentication: null,
          authorization: null,
          idempotencyKey: null,
          dryRun: false,
          traceId: null,
          spanId: null,
          timeout: null,
        }),
        formatResponse: (resp) => ({ statusCode: 200, headers: {}, body: resp }),
        formatError: (err) => ({ statusCode: 500, headers: {}, body: err }),
      });
      expect(api.getTransportRegistry().hasAdapter("grpc")).toBe(true);
    });
  });
});
