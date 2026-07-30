import { describe, it, expect } from "vitest";
import { OperationHandlerRegistry } from "../src/handler.js";
import type { ExecutionContext, ApiResponse } from "../src/types.js";

function createTestContext(overrides: Partial<ExecutionContext> = {}): ExecutionContext {
  return {
    requestId: "test-req-001",
    operationId: "knowledge.create",
    subject: null,
    permissions: [],
    parameters: {},
    dryRun: false,
    traceId: null,
    spanId: null,
    timeout: null,
    timestamp: new Date().toISOString(),
    ...overrides,
  };
}

function successResponse(): ApiResponse {
  return {
    success: true,
    data: { id: "123" },
    error: null,
    metadata: {
      requestId: "test-req-001",
      timestamp: new Date().toISOString(),
      duration: 10,
      version: "1.0.0",
      transport: "internal",
      traceId: null,
      spanId: null,
      dryRun: false,
    },
    operations: [],
  };
}

describe("OperationHandlerRegistry", () => {
  describe("register", () => {
    it("registers a handler", () => {
      const registry = new OperationHandlerRegistry();
      registry.register("knowledge.create", async () => successResponse());
      expect(registry.hasHandler("knowledge.create")).toBe(true);
      expect(registry.getCount()).toBe(1);
    });

    it("throws on duplicate registration", () => {
      const registry = new OperationHandlerRegistry();
      registry.register("knowledge.create", async () => successResponse());
      expect(() => registry.register("knowledge.create", async () => successResponse())).toThrow();
    });
  });

  describe("unregister", () => {
    it("removes a handler", () => {
      const registry = new OperationHandlerRegistry();
      registry.register("knowledge.create", async () => successResponse());
      expect(registry.unregister("knowledge.create")).toBe(true);
      expect(registry.hasHandler("knowledge.create")).toBe(false);
    });

    it("returns false for unknown handler", () => {
      const registry = new OperationHandlerRegistry();
      expect(registry.unregister("unknown")).toBe(false);
    });
  });

  describe("getHandler", () => {
    it("returns handler for registered operation", () => {
      const registry = new OperationHandlerRegistry();
      const handler = async () => successResponse();
      registry.register("knowledge.create", handler);
      expect(registry.getHandler("knowledge.create")).toBe(handler);
    });

    it("returns undefined for unknown operation", () => {
      const registry = new OperationHandlerRegistry();
      expect(registry.getHandler("unknown")).toBeUndefined();
    });
  });

  describe("getRegistration", () => {
    it("returns registration with metadata", () => {
      const registry = new OperationHandlerRegistry();
      registry.register("knowledge.create", async () => successResponse());
      const reg = registry.getRegistration("knowledge.create");
      expect(reg).toBeDefined();
      expect(reg?.operationId).toBe("knowledge.create");
      expect(reg?.registeredAt).toBeTruthy();
    });
  });

  describe("getAllRegistrations", () => {
    it("returns all registrations", () => {
      const registry = new OperationHandlerRegistry();
      registry.register("op1", async () => successResponse());
      registry.register("op2", async () => successResponse());
      expect(registry.getAllRegistrations().length).toBe(2);
    });
  });

  describe("execute", () => {
    it("executes registered handler", async () => {
      const registry = new OperationHandlerRegistry();
      registry.register("knowledge.create", async (ctx) => ({
        success: true,
        data: { id: "created" },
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
      const ctx = createTestContext();
      const result = await registry.execute("knowledge.create", ctx);
      expect(result.success).toBe(true);
      expect(result.data).toEqual({ id: "created" });
    });

    it("returns error for unregistered operation", async () => {
      const registry = new OperationHandlerRegistry();
      const ctx = createTestContext({ operationId: "unknown" });
      const result = await registry.execute("unknown", ctx);
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe("API-NF-001");
    });

    it("handles handler exceptions", async () => {
      const registry = new OperationHandlerRegistry();
      registry.register("failing.op", async () => {
        throw new Error("Handler crashed");
      });
      const ctx = createTestContext({ operationId: "failing.op" });
      const result = await registry.execute("failing.op", ctx);
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe("API-INT-001");
      expect(result.error?.message).toBe("Handler crashed");
    });
  });

  describe("clear", () => {
    it("removes all handlers", () => {
      const registry = new OperationHandlerRegistry();
      registry.register("op1", async () => successResponse());
      registry.register("op2", async () => successResponse());
      registry.clear();
      expect(registry.getCount()).toBe(0);
    });
  });
});
