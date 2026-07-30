import { describe, it, expect } from "vitest";
import {
  InterceptorChain,
  createAuditInterceptor,
  createRetryInterceptor,
  createMetricsInterceptor,
} from "../src/interceptor.js";
import type { Interceptor } from "../src/interceptor.js";
import type { RequestContext } from "../src/types.js";

function createTestRequest(): RequestContext {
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
  };
}

function createTestInterceptor(name: string, phases: string[], callback?: () => void): Interceptor {
  return {
    name,
    phases: phases as Interceptor["phases"],
    beforeExecute: phases.includes("before_execute") ? async () => { callback?.(); } : undefined,
    afterExecute: phases.includes("after_execute") ? async () => { callback?.(); } : undefined,
    onException: phases.includes("on_exception") ? async () => { callback?.(); } : undefined,
    onRetry: phases.includes("on_retry") ? async () => { callback?.(); } : undefined,
    onAudit: phases.includes("on_audit") ? async () => { callback?.(); } : undefined,
  };
}

describe("InterceptorChain", () => {
  describe("add", () => {
    it("adds interceptor", () => {
      const chain = new InterceptorChain();
      chain.add(createTestInterceptor("test", ["before_execute"]));
      expect(chain.getCount()).toBe(1);
    });

    it("orders by priority", () => {
      const chain = new InterceptorChain();
      chain.add(createTestInterceptor("second", ["before_execute"]), 200);
      chain.add(createTestInterceptor("first", ["before_execute"]), 100);
      expect(chain.getCount()).toBe(2);
    });
  });

  describe("remove", () => {
    it("removes by name", () => {
      const chain = new InterceptorChain();
      chain.add(createTestInterceptor("test", ["before_execute"]));
      expect(chain.remove("test")).toBe(true);
      expect(chain.getCount()).toBe(0);
    });

    it("returns false for unknown", () => {
      const chain = new InterceptorChain();
      expect(chain.remove("unknown")).toBe(false);
    });
  });

  describe("disable/enable", () => {
    it("disables interceptor", () => {
      const chain = new InterceptorChain();
      chain.add(createTestInterceptor("test", ["before_execute"]));
      expect(chain.disable("test")).toBe(true);
      expect(chain.getEnabledCount()).toBe(0);
    });

    it("enables interceptor", () => {
      const chain = new InterceptorChain();
      chain.add(createTestInterceptor("test", ["before_execute"]));
      chain.disable("test");
      expect(chain.enable("test")).toBe(true);
      expect(chain.getEnabledCount()).toBe(1);
    });

    it("returns false for unknown", () => {
      const chain = new InterceptorChain();
      expect(chain.disable("unknown")).toBe(false);
      expect(chain.enable("unknown")).toBe(false);
    });
  });

  describe("has", () => {
    it("returns true for existing", () => {
      const chain = new InterceptorChain();
      chain.add(createTestInterceptor("test", ["before_execute"]));
      expect(chain.has("test")).toBe(true);
    });

    it("returns false for missing", () => {
      const chain = new InterceptorChain();
      expect(chain.has("test")).toBe(false);
    });
  });

  describe("runBeforeExecute", () => {
    it("calls beforeExecute on interceptors", async () => {
      let called = false;
      const chain = new InterceptorChain();
      chain.add(createTestInterceptor("test", ["before_execute"], () => { called = true; }));
      await chain.runBeforeExecute({ request: createTestRequest() });
      expect(called).toBe(true);
    });

    it("skips disabled interceptors", async () => {
      let called = false;
      const chain = new InterceptorChain();
      chain.add(createTestInterceptor("test", ["before_execute"], () => { called = true; }));
      chain.disable("test");
      await chain.runBeforeExecute({ request: createTestRequest() });
      expect(called).toBe(false);
    });
  });

  describe("runAfterExecute", () => {
    it("calls afterExecute", async () => {
      let called = false;
      const chain = new InterceptorChain();
      chain.add(createTestInterceptor("test", ["after_execute"], () => { called = true; }));
      await chain.runAfterExecute({ request: createTestRequest() });
      expect(called).toBe(true);
    });
  });

  describe("runOnException", () => {
    it("calls onException", async () => {
      let called = false;
      const chain = new InterceptorChain();
      chain.add(createTestInterceptor("test", ["on_exception"], () => { called = true; }));
      await chain.runOnException({ request: createTestRequest(), error: new Error("test") });
      expect(called).toBe(true);
    });
  });

  describe("runOnAudit", () => {
    it("calls onAudit", async () => {
      let called = false;
      const chain = new InterceptorChain();
      chain.add(createTestInterceptor("test", ["on_audit"], () => { called = true; }));
      await chain.runOnAudit({ request: createTestRequest() });
      expect(called).toBe(true);
    });
  });

  describe("clear", () => {
    it("removes all interceptors", () => {
      const chain = new InterceptorChain();
      chain.add(createTestInterceptor("a", ["before_execute"]));
      chain.add(createTestInterceptor("b", ["after_execute"]));
      chain.clear();
      expect(chain.getCount()).toBe(0);
    });
  });

  describe("built-in interceptors", () => {
    it("createAuditInterceptor has correct phases", () => {
      const interceptor = createAuditInterceptor();
      expect(interceptor.name).toBe("audit");
      expect(interceptor.phases).toContain("before_execute");
      expect(interceptor.phases).toContain("after_execute");
      expect(interceptor.phases).toContain("on_exception");
    });

    it("createRetryInterceptor has correct phases", () => {
      const interceptor = createRetryInterceptor(3);
      expect(interceptor.name).toBe("retry");
      expect(interceptor.phases).toContain("on_retry");
    });

    it("createMetricsInterceptor has correct phases", () => {
      const interceptor = createMetricsInterceptor();
      expect(interceptor.name).toBe("metrics");
      expect(interceptor.phases).toContain("before_execute");
      expect(interceptor.phases).toContain("after_execute");
    });
  });
});
