/**
 * KnowledgeOS Public API — Interceptors
 *
 * Before/After/Exception/Retry/Audit hooks that run without modifying the pipeline.
 *
 * @see specs/Public-API-Runtime-Specification.md
 */

import type { RequestContext, ExecutionContext, ApiResponse } from "./types.js";

// ─── Interceptor Types ───────────────────────────────────────

export type InterceptorPhase =
  | "before_execute"
  | "after_execute"
  | "on_exception"
  | "on_retry"
  | "on_audit";

export interface InterceptorContext {
  readonly request: RequestContext;
  execution?: ExecutionContext;
  response?: ApiResponse;
  error?: Error;
  attempt?: number;
}

export interface Interceptor {
  readonly name: string;
  readonly phases: InterceptorPhase[];
  beforeExecute?(ctx: InterceptorContext): Promise<void>;
  afterExecute?(ctx: InterceptorContext): Promise<void>;
  onException?(ctx: InterceptorContext): Promise<void>;
  onRetry?(ctx: InterceptorContext): Promise<void>;
  onAudit?(ctx: InterceptorContext): Promise<void>;
}

export interface InterceptorRegistration {
  readonly interceptor: Interceptor;
  readonly order: number;
  readonly enabled: boolean;
}

// ─── Interceptor Chain ───────────────────────────────────────

export class InterceptorChain {
  private readonly interceptors: InterceptorRegistration[] = [];

  add(interceptor: Interceptor, order: number = 100): void {
    this.interceptors.push({ interceptor, order, enabled: true });
    this.interceptors.sort((a, b) => a.order - b.order);
  }

  remove(name: string): boolean {
    const index = this.interceptors.findIndex((r) => r.interceptor.name === name);
    if (index >= 0) {
      this.interceptors.splice(index, 1);
      return true;
    }
    return false;
  }

  disable(name: string): boolean {
    const reg = this.interceptors.find((r) => r.interceptor.name === name);
    if (reg) {
      (reg as { enabled: boolean }).enabled = false;
      return true;
    }
    return false;
  }

  enable(name: string): boolean {
    const reg = this.interceptors.find((r) => r.interceptor.name === name);
    if (reg) {
      (reg as { enabled: boolean }).enabled = true;
      return true;
    }
    return false;
  }

  has(name: string): boolean {
    return this.interceptors.some((r) => r.interceptor.name === name);
  }

  getCount(): number {
    return this.interceptors.length;
  }

  getEnabledCount(): number {
    return this.interceptors.filter((r) => r.enabled).length;
  }

  clear(): void {
    this.interceptors.length = 0;
  }

  async runBeforeExecute(ctx: InterceptorContext): Promise<void> {
    for (const reg of this.interceptors) {
      if (!reg.enabled) continue;
      if (reg.interceptor.phases.includes("before_execute") && reg.interceptor.beforeExecute) {
        await reg.interceptor.beforeExecute(ctx);
      }
    }
  }

  async runAfterExecute(ctx: InterceptorContext): Promise<void> {
    for (const reg of this.interceptors) {
      if (!reg.enabled) continue;
      if (reg.interceptor.phases.includes("after_execute") && reg.interceptor.afterExecute) {
        await reg.interceptor.afterExecute(ctx);
      }
    }
  }

  async runOnException(ctx: InterceptorContext): Promise<void> {
    for (const reg of this.interceptors) {
      if (!reg.enabled) continue;
      if (reg.interceptor.phases.includes("on_exception") && reg.interceptor.onException) {
        await reg.interceptor.onException(ctx);
      }
    }
  }

  async runOnRetry(ctx: InterceptorContext): Promise<void> {
    for (const reg of this.interceptors) {
      if (!reg.enabled) continue;
      if (reg.interceptor.phases.includes("on_retry") && reg.interceptor.onRetry) {
        await reg.interceptor.onRetry(ctx);
      }
    }
  }

  async runOnAudit(ctx: InterceptorContext): Promise<void> {
    for (const reg of this.interceptors) {
      if (!reg.enabled) continue;
      if (reg.interceptor.phases.includes("on_audit") && reg.interceptor.onAudit) {
        await reg.interceptor.onAudit(ctx);
      }
    }
  }
}

// ─── Built-in Interceptors ───────────────────────────────────

export function createAuditInterceptor(): Interceptor {
  return {
    name: "audit",
    phases: ["before_execute", "after_execute", "on_exception"],
    async beforeExecute(_ctx: InterceptorContext): Promise<void> {
      // Audit logging would go here
    },
    async afterExecute(_ctx: InterceptorContext): Promise<void> {
      // Audit logging would go here
    },
    async onException(_ctx: InterceptorContext): Promise<void> {
      // Exception audit logging would go here
    },
  };
}

export function createRetryInterceptor(maxRetries: number): Interceptor {
  return {
    name: "retry",
    phases: ["on_retry"],
    async onRetry(ctx: InterceptorContext): Promise<void> {
      const attempt = ctx.attempt ?? 0;
      if (attempt >= maxRetries) {
        throw new Error(`Max retries (${maxRetries}) exceeded`);
      }
    },
  };
}

export function createMetricsInterceptor(): Interceptor {
  return {
    name: "metrics",
    phases: ["before_execute", "after_execute"],
    async beforeExecute(_ctx: InterceptorContext): Promise<void> {
      // Metrics collection start
    },
    async afterExecute(_ctx: InterceptorContext): Promise<void> {
      // Metrics collection end
    },
  };
}
