/**
 * KnowledgeOS Public API — Facade
 *
 * Transport-agnostic facade with self-describing api.describe().
 * The Contract Layer: no business logic, only validate, authorize, serialize, dispatch.
 *
 * @see specs/Public-API-Architecture-Specification.md
 */

import type { RequestContext, ApiResponse } from "./types.js";
import type { OperationDescriptor } from "./metadata.js";
import type { OperationGroup, PlatformDescription, OperationGroupDescription, TransportSupportDescription } from "./metadata.js";
import { ERROR_CATALOG } from "./errors.js";
import { ALL_OPERATIONS, OPERATIONS_BY_GROUP, getOperation } from "./operations.js";
import { getContract, getAllContracts } from "./contracts.js";
import { RequestPipeline } from "./pipeline.js";
import type { PipelineConfig } from "./pipeline.js";
import { validateAllLayers } from "./validation.js";
import type { MiddlewareFunction } from "./middleware.js";
import type { Interceptor } from "./interceptor.js";
import type { OperationHandler } from "./handler.js";
import type { TransportAdapter } from "./transport.js";
import { TransportRegistry, RestTransportAdapter, GraphQLTransportAdapter } from "./transport.js";

// ─── Public API Configuration ────────────────────────────────

export interface PublicApiConfig {
  readonly version?: string;
  readonly apiVersion?: string;
  readonly pipeline?: Partial<PipelineConfig>;
}

// ─── Public API ──────────────────────────────────────────────

export class PublicAPI {
  private readonly pipeline: RequestPipeline;
  private readonly transportRegistry: TransportRegistry;
  private readonly version: string;
  private readonly apiVersion: string;

  constructor(config: PublicApiConfig = {}) {
    this.version = config.version ?? "1.0.0";
    this.apiVersion = config.apiVersion ?? "v1";
    this.pipeline = new RequestPipeline(config.pipeline);
    this.transportRegistry = new TransportRegistry();
    this.transportRegistry.register(new RestTransportAdapter());
    this.transportRegistry.register(new GraphQLTransportAdapter());
  }

  // --- Registration ---

  registerHandler(operationId: string, handler: OperationHandler): void {
    this.pipeline.registerHandler(operationId, handler);
  }

  unregisterHandler(operationId: string): boolean {
    return this.pipeline.unregisterHandler(operationId);
  }

  useMiddleware(name: string, fn: MiddlewareFunction, order?: number): void {
    this.pipeline.useMiddleware(name, fn, order);
  }

  removeMiddleware(name: string): boolean {
    return this.pipeline.removeMiddleware(name);
  }

  addInterceptor(interceptor: Interceptor, order?: number): void {
    this.pipeline.addInterceptor(interceptor, order);
  }

  removeInterceptor(name: string): boolean {
    return this.pipeline.removeInterceptor(name);
  }

  registerTransport(adapter: TransportAdapter): void {
    this.transportRegistry.register(adapter);
  }

  // --- Execution ---

  async execute(
    operationId: string,
    request: RequestContext,
    parameters: Record<string, unknown> = {}
  ): Promise<ApiResponse> {
    const operation = getOperation(operationId);
    if (!operation) {
      return {
        success: false,
        data: null,
        error: {
          code: "API-NF-001",
          message: `Operation not found: ${operationId}`,
          category: "not_found",
          severity: "error",
          recoverable: false,
          retryable: false,
          retryAfter: null,
          details: [],
          suggestion: `Use api.describe() to list available operations`,
          documentationUrl: "/docs/errors/API-NF-001",
          traceId: request.traceId,
        },
        metadata: {
          requestId: request.requestId,
          timestamp: new Date().toISOString(),
          duration: 0,
          version: this.version,
          transport: request.transport,
          traceId: request.traceId,
          spanId: request.spanId,
          dryRun: request.dryRun,
        },
        operations: [],
      };
    }

    const contract = getContract(operationId);
    const validation = validateAllLayers(request, operation, parameters, contract);
    if (!validation.valid) {
      return {
        success: false,
        data: null,
        error: {
          code: "API-VAL-001",
          message: "Request validation failed",
          category: "validation",
          severity: "error",
          recoverable: true,
          retryable: false,
          retryAfter: null,
          details: validation.violations.filter((v) => v.severity === "error").map((v) => ({
            field: v.field,
            code: v.code,
            message: v.message,
            expected: null,
            received: null,
          })),
          suggestion: "Fix the validation errors and try again",
          documentationUrl: "/docs/errors/API-VAL-001",
          traceId: request.traceId,
        },
        metadata: {
          requestId: request.requestId,
          timestamp: new Date().toISOString(),
          duration: 0,
          version: this.version,
          transport: request.transport,
          traceId: request.traceId,
          spanId: request.spanId,
          dryRun: request.dryRun,
        },
        operations: [],
      };
    }

    return this.pipeline.execute(operation, request, parameters);
  }

  // --- Self-Describing API ---

  describe(): PlatformDescription {
    const groups: OperationGroupDescription[] = [];
    const groupKeys: OperationGroup[] = ["knowledge", "graph", "search", "event", "domain", "system"];
    for (const group of groupKeys) {
      const ops = OPERATIONS_BY_GROUP.get(group) ?? [];
      groups.push({
        group,
        operations: [...ops],
        count: ops.length,
      });
    }

    const errorCategories: Record<string, number> = {};
    for (const entry of ERROR_CATALOG) {
      errorCategories[entry.category] = (errorCategories[entry.category] ?? 0) + 1;
    }

    const transportSupport: TransportSupportDescription[] = [
      { transport: "rest", supported: this.transportRegistry.hasAdapter("rest"), notes: "Standard REST/JSON" },
      { transport: "graphql", supported: this.transportRegistry.hasAdapter("graphql"), notes: "GraphQL" },
      { transport: "grpc", supported: this.transportRegistry.hasAdapter("grpc"), notes: "gRPC/Protocol Buffers" },
      { transport: "cli", supported: false, notes: "CLI support planned for v1.1" },
      { transport: "sdk", supported: false, notes: "SDK support planned for Stage 8" },
      { transport: "internal", supported: true, notes: "Internal direct invocation" },
    ];

    const deprecationMatrix = ALL_OPERATIONS
      .filter((op) => op.deprecated)
      .map((op) => ({
        operationId: op.id,
        since: "1.0.0",
        removedIn: null as string | null,
        replacement: null as string | null,
        message: op.deprecatedMessage ?? "This operation is deprecated",
      }));

    return {
      version: this.version,
      apiVersion: this.apiVersion,
      capabilities: [
        "knowledge.crud",
        "graph.traversal",
        "search.fulltext",
        "events.pubsub",
        "domain.metadata",
        "system.health",
      ],
      operationGroups: groups,
      dtoSchemas: [],
      errorCatalog: {
        totalErrors: ERROR_CATALOG.length,
        categories: errorCategories,
        entries: ERROR_CATALOG.map((e) => ({
          code: e.code,
          name: e.name,
          category: e.category,
          severity: e.severity,
          recoverable: e.recoverable,
          retryable: e.retryable,
          description: e.description,
        })),
      },
      validationProfiles: [],
      permissions: [
        { action: "create", resource: "knowledge", description: "Create knowledge objects" },
        { action: "read", resource: "knowledge", description: "Read knowledge objects" },
        { action: "update", resource: "knowledge", description: "Update knowledge objects" },
        { action: "delete", resource: "knowledge", description: "Delete knowledge objects" },
        { action: "read", resource: "graph", description: "Read graph data" },
        { action: "create", resource: "graph", description: "Create graph nodes/edges" },
        { action: "delete", resource: "graph", description: "Delete graph nodes/edges" },
        { action: "read", resource: "search", description: "Execute search queries" },
        { action: "manage", resource: "search", description: "Build/clear search indexes" },
        { action: "emit", resource: "event", description: "Emit events" },
        { action: "subscribe", resource: "event", description: "Subscribe to events" },
        { action: "read", resource: "event", description: "Read event history" },
        { action: "read", resource: "domain", description: "Read domain metadata" },
        { action: "admin", resource: "system", description: "System administration" },
      ],
      deprecationMatrix,
      transportSupport,
    };
  }

  getOperations(): readonly OperationDescriptor[] {
    return ALL_OPERATIONS;
  }

  getOperation(id: string): OperationDescriptor | undefined {
    return getOperation(id);
  }

  getContracts(): readonly import("./contracts.js").ContractSchema[] {
    return getAllContracts();
  }

  getTransportRegistry(): TransportRegistry {
    return this.transportRegistry;
  }

  getPipeline(): RequestPipeline {
    return this.pipeline;
  }

  getVersion(): string {
    return this.version;
  }

  getApiVersion(): string {
    return this.apiVersion;
  }
}
