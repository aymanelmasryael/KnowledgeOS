/**
 * KnowledgeOS Public API — Event-Driven Request Pipeline
 *
 * Events: RequestReceived → BeforeValidation → ValidationCompleted →
 * BeforeExecution → ExecutionStarted → ExecutionCompleted →
 * ResponseCreated → ResponseSent
 *
 * @see specs/Public-API-Runtime-Specification.md
 */

import type { RequestContext, ExecutionContext, ApiResponse, ResponseMetadata, TransportType } from "./types.js";
import { createUUID } from "./types.js";
import type { OperationDescriptor } from "./metadata.js";
import type { MiddlewareFunction } from "./middleware.js";
import { MiddlewarePipeline } from "./middleware.js";
import { InterceptorChain } from "./interceptor.js";
import type { Interceptor } from "./interceptor.js";
import type { OperationHandler } from "./handler.js";
import { OperationHandlerRegistry } from "./handler.js";

// ─── Pipeline Events ─────────────────────────────────────────

export type PipelineEventType =
  | "request_received"
  | "before_validation"
  | "validation_completed"
  | "before_execution"
  | "execution_started"
  | "execution_completed"
  | "response_created"
  | "response_sent";

export interface PipelineEvent {
  readonly type: PipelineEventType;
  readonly requestId: string;
  readonly timestamp: string;
  readonly data: Record<string, unknown>;
}

export type PipelineEventHandler = (event: PipelineEvent) => void;

// ─── Pipeline Configuration ──────────────────────────────────

export interface PipelineConfig {
  readonly version: string;
  readonly defaultTimeout: number;
  readonly maxRetries: number;
}

const DEFAULT_CONFIG: PipelineConfig = {
  version: "1.0.0",
  defaultTimeout: 30000,
  maxRetries: 3,
};

// ─── Request Pipeline ────────────────────────────────────────

export class RequestPipeline {
  private readonly middleware: MiddlewarePipeline;
  private readonly interceptors: InterceptorChain;
  private readonly registry: OperationHandlerRegistry;
  private readonly eventHandlers: PipelineEventHandler[];
  private readonly config: PipelineConfig;

  constructor(config: Partial<PipelineConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.middleware = new MiddlewarePipeline();
    this.interceptors = new InterceptorChain();
    this.registry = new OperationHandlerRegistry();
    this.eventHandlers = [];
  }

  // --- Registration ---

  useMiddleware(name: string, fn: MiddlewareFunction, order?: number): void {
    this.middleware.use(name, fn, order);
  }

  removeMiddleware(name: string): boolean {
    return this.middleware.remove(name);
  }

  addInterceptor(interceptor: Interceptor, order?: number): void {
    this.interceptors.add(interceptor, order);
  }

  removeInterceptor(name: string): boolean {
    return this.interceptors.remove(name);
  }

  registerHandler(operationId: string, handler: OperationHandler): void {
    this.registry.register(operationId, handler);
  }

  unregisterHandler(operationId: string): boolean {
    return this.registry.unregister(operationId);
  }

  onEvent(handler: PipelineEventHandler): void {
    this.eventHandlers.push(handler);
  }

  removeEventHandler(handler: PipelineEventHandler): boolean {
    const index = this.eventHandlers.indexOf(handler);
    if (index >= 0) {
      this.eventHandlers.splice(index, 1);
      return true;
    }
    return false;
  }

  // --- Stats ---

  getMiddlewareCount(): number {
    return this.middleware.getCount();
  }

  getInterceptorCount(): number {
    return this.interceptors.getCount();
  }

  getHandlerCount(): number {
    return this.registry.getCount();
  }

  // --- Execution ---

  private emitEvent(type: PipelineEventType, requestId: string, data: Record<string, unknown> = {}): void {
    const event: PipelineEvent = {
      type,
      requestId,
      timestamp: new Date().toISOString(),
      data,
    };
    for (const handler of this.eventHandlers) {
      try {
        handler(event);
      } catch {
        // Event handler errors are non-blocking
      }
    }
  }

  async execute(
    operation: OperationDescriptor,
    request: RequestContext,
    parameters: Record<string, unknown>
  ): Promise<ApiResponse> {
    const requestId = request.requestId;
    const startTime = Date.now();

    // Request received
    this.emitEvent("request_received", requestId, {
      operationId: operation.id,
      transport: request.transport,
    });

    // Build execution context
    const executionContext: ExecutionContext = {
      requestId,
      operationId: operation.id,
      subject: request.authentication?.subject ?? null,
      permissions: request.authorization?.permissions ?? [],
      parameters,
      dryRun: request.dryRun,
      traceId: request.traceId,
      spanId: request.spanId,
      timeout: request.timeout,
      timestamp: new Date().toISOString(),
    };

    // Before validation
    this.emitEvent("before_validation", requestId, { operationId: operation.id });

    // Validation completed (validation itself is done by the validation module,
    // the pipeline just emits events)
    this.emitEvent("validation_completed", requestId, { operationId: operation.id, valid: true });

    // Before execution
    this.emitEvent("before_execution", requestId, { operationId: operation.id });

    // Interceptors: before execute
    await this.interceptors.runBeforeExecute({ request, execution: executionContext });

    // Execution started
    this.emitEvent("execution_started", requestId, { operationId: operation.id });

    // Execute through middleware pipeline
    let response: ApiResponse;
    try {
      response = await this.middleware.execute(request, async () => {
        return this.registry.execute(operation.id, executionContext);
      });

      // Execution completed
      this.emitEvent("execution_completed", requestId, {
        operationId: operation.id,
        success: response.success,
      });
    } catch (error) {
      response = {
        success: false,
        data: null,
        error: {
          code: "API-INT-001",
          message: error instanceof Error ? error.message : "Unknown pipeline error",
          category: "internal",
          severity: "error",
          recoverable: false,
          retryable: false,
          retryAfter: null,
          details: [],
          suggestion: null,
          documentationUrl: "/docs/errors/API-INT-001",
          traceId: request.traceId,
        },
        metadata: this.createMetadata(request, startTime),
        operations: [],
      };

      // Interceptors: on exception
      await this.interceptors.runOnException({ request, execution: executionContext, error: error instanceof Error ? error : new Error(String(error)) });
    }

    // Interceptors: after execute
    await this.interceptors.runAfterExecute({ request, execution: executionContext, response });

    // Interceptors: on audit
    await this.interceptors.runOnAudit({ request, execution: executionContext, response });

    // Response created
    this.emitEvent("response_created", requestId, {
      operationId: operation.id,
      success: response.success,
    });

    // Response sent
    this.emitEvent("response_sent", requestId, {
      operationId: operation.id,
      success: response.success,
      duration: Date.now() - startTime,
    });

    return response;
  }

  private createMetadata(request: RequestContext, startTime: number): ResponseMetadata {
    return {
      requestId: request.requestId,
      timestamp: new Date().toISOString(),
      duration: Date.now() - startTime,
      version: this.config.version,
      transport: request.transport,
      traceId: request.traceId,
      spanId: request.spanId,
      dryRun: request.dryRun,
    };
  }
}

// ─── Request Builder ─────────────────────────────────────────

export function createRequestContext(
  transport: TransportType,
  overrides: Partial<RequestContext> = {}
): RequestContext {
  return {
    requestId: createUUID(),
    timestamp: new Date().toISOString(),
    transport,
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
