/**
 * KnowledgeOS Public API — Operation Handler Registry
 *
 * Maps KnowledgeOperation → handler function via registry.
 * Adding a new operation is registration only, not modifying a dispatcher.
 *
 * @see specs/Public-API-Architecture-Specification.md
 */

import type { ExecutionContext } from "./types.js";
import type { ApiResponse, ApiError } from "./types.js";

// ─── Handler Types ───────────────────────────────────────────

export type OperationHandler = (
  context: ExecutionContext
) => Promise<ApiResponse>;

export interface HandlerRegistration {
  readonly operationId: string;
  readonly handler: OperationHandler;
  readonly registeredAt: string;
}

// ─── Operation Handler Registry ──────────────────────────────

export class OperationHandlerRegistry {
  private readonly handlers = new Map<string, HandlerRegistration>();

  register(operationId: string, handler: OperationHandler): void {
    if (this.handlers.has(operationId)) {
      throw new Error(`Handler already registered for operation: ${operationId}`);
    }
    this.handlers.set(operationId, {
      operationId,
      handler,
      registeredAt: new Date().toISOString(),
    });
  }

  unregister(operationId: string): boolean {
    return this.handlers.delete(operationId);
  }

  getHandler(operationId: string): OperationHandler | undefined {
    return this.handlers.get(operationId)?.handler;
  }

  hasHandler(operationId: string): boolean {
    return this.handlers.has(operationId);
  }

  getRegistration(operationId: string): HandlerRegistration | undefined {
    return this.handlers.get(operationId);
  }

  getAllRegistrations(): readonly HandlerRegistration[] {
    return Array.from(this.handlers.values());
  }

  getRegisteredOperationIds(): string[] {
    return Array.from(this.handlers.keys());
  }

  getCount(): number {
    return this.handlers.size;
  }

  clear(): void {
    this.handlers.clear();
  }

  async execute(operationId: string, context: ExecutionContext): Promise<ApiResponse> {
    const registration = this.handlers.get(operationId);
    if (!registration) {
      return {
        success: false,
        data: null,
        error: {
          code: "API-NF-001",
          message: `No handler registered for operation: ${operationId}`,
          category: "not_found",
          severity: "error",
          recoverable: false,
          retryable: false,
          retryAfter: null,
          details: [],
          suggestion: `Register a handler for operation '${operationId}' before invoking it`,
          documentationUrl: "/docs/errors/API-NF-001",
          traceId: context.traceId,
        },
        metadata: {
          requestId: context.requestId,
          timestamp: new Date().toISOString(),
          duration: 0,
          version: "1.0.0",
          transport: "internal",
          traceId: context.traceId,
          spanId: context.spanId,
          dryRun: context.dryRun,
        },
        operations: [],
      };
    }

    try {
      return await registration.handler(context);
    } catch (error) {
      const apiError: ApiError = {
        code: "API-INT-001",
        message: error instanceof Error ? error.message : "Unknown error during operation execution",
        category: "internal",
        severity: "error",
        recoverable: false,
        retryable: false,
        retryAfter: null,
        details: [],
        suggestion: null,
        documentationUrl: "/docs/errors/API-INT-001",
        traceId: context.traceId,
      };
      return {
        success: false,
        data: null,
        error: apiError,
        metadata: {
          requestId: context.requestId,
          timestamp: new Date().toISOString(),
          duration: 0,
          version: "1.0.0",
          transport: "internal",
          traceId: context.traceId,
          spanId: context.spanId,
          dryRun: context.dryRun,
        },
        operations: [],
      };
    }
  }
}
