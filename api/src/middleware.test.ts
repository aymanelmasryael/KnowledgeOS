import { describe, it, expect } from "vitest";
import {
  MiddlewarePipeline,
  loggingMiddleware,
  metricsMiddleware,
  tracingMiddleware,
  rateLimitMiddleware,
} from "../src/middleware.js";
import type { RequestContext, ApiResponse } from "../src/types.js";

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

function successResponse(): ApiResponse {
  return {
    success: true,
    data: { ok: true },
    error: null,
    metadata: {
      requestId: "test-req-001",
      timestamp: new Date().toISOString(),
      duration: 5,
      version: "1.0.0",
      transport: "rest",
      traceId: null,
      spanId: null,
      dryRun: false,
    },
    operations: [],
  };
}

describe("MiddlewarePipeline", () => {
  describe("use", () => {
    it("adds middleware", () => {
      const pipeline = new MiddlewarePipeline();
      pipeline.use("test", async (_ctx, next) => next());
      expect(pipeline.getCount()).toBe(1);
    });

    it("orders middleware by order", () => {
      const pipeline = new MiddlewarePipeline();
      pipeline.use("second", async (_ctx, next) => next(), 200);
      pipeline.use("first", async (_ctx, next) => next(), 100);
      expect(pipeline.getNames()).toEqual(["first", "second"]);
    });
  });

  describe("remove", () => {
    it("removes middleware by name", () => {
      const pipeline = new MiddlewarePipeline();
      pipeline.use("test", async (_ctx, next) => next());
      expect(pipeline.remove("test")).toBe(true);
      expect(pipeline.getCount()).toBe(0);
    });

    it("returns false for unknown name", () => {
      const pipeline = new MiddlewarePipeline();
      expect(pipeline.remove("unknown")).toBe(false);
    });
  });

  describe("has", () => {
    it("returns true for existing middleware", () => {
      const pipeline = new MiddlewarePipeline();
      pipeline.use("test", async (_ctx, next) => next());
      expect(pipeline.has("test")).toBe(true);
    });

    it("returns false for missing middleware", () => {
      const pipeline = new MiddlewarePipeline();
      expect(pipeline.has("test")).toBe(false);
    });
  });

  describe("execute", () => {
    it("executes handler when no middleware", async () => {
      const pipeline = new MiddlewarePipeline();
      const result = await pipeline.execute(createTestRequest(), async () => successResponse());
      expect(result.success).toBe(true);
    });

    it("executes middleware chain", async () => {
      const pipeline = new MiddlewarePipeline();
      const order: string[] = [];
      pipeline.use("first", async (_ctx, next) => {
        order.push("first-before");
        const result = await next();
        order.push("first-after");
        return result;
      });
      pipeline.use("second", async (_ctx, next) => {
        order.push("second-before");
        const result = await next();
        order.push("second-after");
        return result;
      });
      await pipeline.execute(createTestRequest(), async () => {
        order.push("handler");
        return successResponse();
      });
      expect(order).toEqual(["first-before", "second-before", "handler", "second-after", "first-after"]);
    });

    it("middleware can short-circuit", async () => {
      const pipeline = new MiddlewarePipeline();
      pipeline.use("blocker", async (_ctx, _next) => ({
        success: false,
        data: null,
        error: {
          code: "API-RL-001",
          message: "Blocked",
          category: "rate_limit",
          severity: "error",
          recoverable: true,
          retryable: true,
          retryAfter: 1000,
          details: [],
          suggestion: null,
          documentationUrl: "",
          traceId: null,
        },
        metadata: {
          requestId: "test",
          timestamp: new Date().toISOString(),
          duration: 0,
          version: "1.0.0",
          transport: "rest",
          traceId: null,
          spanId: null,
          dryRun: false,
        },
        operations: [],
      }));
      const result = await pipeline.execute(createTestRequest(), async () => successResponse());
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe("API-RL-001");
    });
  });

  describe("built-in middleware", () => {
    it("loggingMiddleware passes through", async () => {
      const pipeline = new MiddlewarePipeline();
      pipeline.use("logging", loggingMiddleware());
      const result = await pipeline.execute(createTestRequest(), async () => successResponse());
      expect(result.success).toBe(true);
    });

    it("metricsMiddleware passes through", async () => {
      const pipeline = new MiddlewarePipeline();
      pipeline.use("metrics", metricsMiddleware());
      const result = await pipeline.execute(createTestRequest(), async () => successResponse());
      expect(result.success).toBe(true);
    });

    it("tracingMiddleware passes through", async () => {
      const pipeline = new MiddlewarePipeline();
      pipeline.use("tracing", tracingMiddleware());
      const result = await pipeline.execute(createTestRequest(), async () => successResponse());
      expect(result.success).toBe(true);
    });

    it("rateLimitMiddleware allows requests within limit", async () => {
      const pipeline = new MiddlewarePipeline();
      pipeline.use("rateLimit", rateLimitMiddleware(10, 60000));
      const result = await pipeline.execute(createTestRequest(), async () => successResponse());
      expect(result.success).toBe(true);
    });

    it("rateLimitMiddleware blocks requests over limit", async () => {
      const pipeline = new MiddlewarePipeline();
      pipeline.use("rateLimit", rateLimitMiddleware(2, 60000));
      await pipeline.execute(createTestRequest(), async () => successResponse());
      await pipeline.execute(createTestRequest(), async () => successResponse());
      const result = await pipeline.execute(createTestRequest(), async () => successResponse());
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe("API-RL-001");
    });
  });

  describe("clear", () => {
    it("removes all middleware", () => {
      const pipeline = new MiddlewarePipeline();
      pipeline.use("a", async (_ctx, next) => next());
      pipeline.use("b", async (_ctx, next) => next());
      pipeline.clear();
      expect(pipeline.getCount()).toBe(0);
    });
  });
});
