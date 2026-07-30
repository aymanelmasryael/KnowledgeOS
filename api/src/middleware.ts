/**
 * KnowledgeOS Public API — Composable Middleware Pipeline
 *
 * Extensible middleware for logging, metrics, tracing, rate limiting,
 * caching, authorization, and audit.
 *
 * @see specs/Public-API-Runtime-Specification.md
 */

import type { RequestContext, ApiResponse } from "./types.js";

// ─── Middleware Types ─────────────────────────────────────────

export interface MiddlewareContext {
  readonly request: RequestContext;
  startTime: number;
  metadata: Record<string, unknown>;
}

export type MiddlewareNext = () => Promise<ApiResponse>;
export type MiddlewareFunction = (
  ctx: MiddlewareContext,
  next: MiddlewareNext
) => Promise<ApiResponse>;

export interface MiddlewareRegistration {
  readonly name: string;
  readonly fn: MiddlewareFunction;
  readonly order: number;
}

// ─── Built-in Middleware ──────────────────────────────────────

export function loggingMiddleware(): MiddlewareFunction {
  return async (ctx: MiddlewareContext, next: MiddlewareNext): Promise<ApiResponse> => {
    const start = Date.now();
    ctx.metadata["log.startTime"] = start;
    const result = await next();
    const duration = Date.now() - start;
    ctx.metadata["log.duration"] = duration;
    ctx.metadata["log.success"] = result.success;
    return result;
  };
}

export function metricsMiddleware(): MiddlewareFunction {
  return async (ctx: MiddlewareContext, next: MiddlewareNext): Promise<ApiResponse> => {
    const start = Date.now();
    const result = await next();
    const duration = Date.now() - start;
    ctx.metadata["metrics.duration"] = duration;
    ctx.metadata["metrics.success"] = result.success;
    if (!result.success) {
      ctx.metadata["metrics.errorCode"] = result.error?.code ?? "UNKNOWN";
    }
    return result;
  };
}

export function tracingMiddleware(): MiddlewareFunction {
  return async (ctx: MiddlewareContext, next: MiddlewareNext): Promise<ApiResponse> => {
    ctx.metadata["trace.requestId"] = ctx.request.requestId;
    ctx.metadata["trace.transport"] = ctx.request.transport;
    ctx.metadata["trace.dryRun"] = ctx.request.dryRun;
    const result = await next();
    return result;
  };
}

export function rateLimitMiddleware(maxRequests: number, windowMs: number): MiddlewareFunction {
  const requests = new Map<string, number[]>();
  return async (ctx: MiddlewareContext, next: MiddlewareNext): Promise<ApiResponse> => {
    const now = Date.now();
    const windowStart = now - windowMs;
    const subject = ctx.request.authentication?.subject ?? "anonymous";
    const timestamps = (requests.get(subject) ?? []).filter((t) => t > windowStart);
    if (timestamps.length >= maxRequests) {
      return {
        success: false,
        data: null,
        error: {
          code: "API-RL-001",
          message: "Rate limit exceeded",
          category: "rate_limit",
          severity: "error",
          recoverable: true,
          retryable: true,
          retryAfter: windowMs,
          details: [],
          suggestion: `Reduce request frequency. Limit: ${maxRequests} requests per ${windowMs}ms`,
          documentationUrl: "/docs/errors/API-RL-001",
          traceId: ctx.request.traceId,
        },
        metadata: {
          requestId: ctx.request.requestId,
          timestamp: new Date().toISOString(),
          duration: 0,
          version: "1.0.0",
          transport: ctx.request.transport,
          traceId: ctx.request.traceId,
          spanId: ctx.request.spanId,
          dryRun: ctx.request.dryRun,
        },
        operations: [],
      };
    }
    timestamps.push(now);
    requests.set(subject, timestamps);
    return next();
  };
}

export function timeoutMiddleware(defaultTimeout: number): MiddlewareFunction {
  return async (ctx: MiddlewareContext, next: MiddlewareNext): Promise<ApiResponse> => {
    const timeout = ctx.request.timeout ?? defaultTimeout;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const result = await Promise.race([
        next(),
        new Promise<never>((_, reject) => {
          controller.signal.addEventListener("abort", () => {
            reject(new Error("Request timed out"));
          });
        }),
      ]);
      return result;
    } catch (error) {
      if (error instanceof Error && error.message === "Request timed out") {
        return {
          success: false,
          data: null,
          error: {
            code: "API-TO-001",
            message: `Request timed out after ${timeout}ms`,
            category: "timeout",
            severity: "error",
            recoverable: true,
            retryable: true,
            retryAfter: 1000,
            details: [],
            suggestion: "Increase timeout or reduce request complexity",
            documentationUrl: "/docs/errors/API-TO-001",
            traceId: ctx.request.traceId,
          },
          metadata: {
            requestId: ctx.request.requestId,
            timestamp: new Date().toISOString(),
            duration: timeout,
            version: "1.0.0",
            transport: ctx.request.transport,
            traceId: ctx.request.traceId,
            spanId: ctx.request.spanId,
            dryRun: ctx.request.dryRun,
          },
          operations: [],
        };
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  };
}

// ─── Middleware Pipeline ─────────────────────────────────────

export class MiddlewarePipeline {
  private readonly middlewares: MiddlewareRegistration[] = [];
  private sorted = true;

  use(name: string, fn: MiddlewareFunction, order: number = 100): void {
    this.middlewares.push({ name, fn, order });
    this.sorted = false;
  }

  remove(name: string): boolean {
    const index = this.middlewares.findIndex((m) => m.name === name);
    if (index >= 0) {
      this.middlewares.splice(index, 1);
      return true;
    }
    return false;
  }

  has(name: string): boolean {
    return this.middlewares.some((m) => m.name === name);
  }

  getCount(): number {
    return this.middlewares.length;
  }

  clear(): void {
    this.middlewares.length = 0;
  }

  private sortIfNeeded(): void {
    if (!this.sorted) {
      this.middlewares.sort((a, b) => a.order - b.order);
      this.sorted = true;
    }
  }

  async execute(
    request: RequestContext,
    handler: () => Promise<ApiResponse>
  ): Promise<ApiResponse> {
    this.sortIfNeeded();

    const ctx: MiddlewareContext = {
      request,
      startTime: Date.now(),
      metadata: {},
    };

    let index = 0;
    const next = async (): Promise<ApiResponse> => {
      if (index >= this.middlewares.length) {
        return handler();
      }
      const middleware = this.middlewares[index]!;
      index++;
      return middleware.fn(ctx, next);
    };

    return next();
  }

  getNames(): string[] {
    this.sortIfNeeded();
    return this.middlewares.map((m) => m.name);
  }
}
