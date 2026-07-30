/**
 * KnowledgeOS Public API — Transport Adapter Interface
 *
 * Thin adapter abstraction for REST, GraphQL, gRPC, CLI, SDK.
 * Transport adapters translate between transport-specific formats
 * and the transport-agnostic Public API.
 *
 * @see specs/Public-API-Architecture-Specification.md
 */

import type { RequestContext, TransportType, ApiResponse } from "./types.js";

// ─── Transport Request ───────────────────────────────────────

export interface TransportRequest {
  readonly operationId: string;
  readonly parameters: Record<string, unknown>;
  readonly headers: Record<string, string>;
  readonly rawBody: unknown;
}

// ─── Transport Response ──────────────────────────────────────

export interface TransportResponse {
  readonly statusCode: number;
  readonly headers: Record<string, string>;
  readonly body: unknown;
}

// ─── Transport Adapter Interface ─────────────────────────────

export interface TransportAdapter {
  readonly name: string;
  readonly transportType: TransportType;

  parseRequest(raw: unknown): TransportRequest;
  buildRequestContext(request: TransportRequest, headers: Record<string, string>): RequestContext;
  formatResponse(response: ApiResponse): TransportResponse;
  formatError(error: ApiResponse): TransportResponse;
}

// ─── REST Transport Adapter ──────────────────────────────────

export class RestTransportAdapter implements TransportAdapter {
  readonly name = "rest";
  readonly transportType: TransportType = "rest";

  parseRequest(raw: unknown): TransportRequest {
    const req = raw as Record<string, unknown>;
    const body = (req["body"] ?? {}) as Record<string, unknown>;
    return {
      operationId: (body["operationId"] as string) ?? "",
      parameters: (body["parameters"] as Record<string, unknown>) ?? {},
      headers: (req["headers"] as Record<string, string>) ?? {},
      rawBody: raw,
    };
  }

  buildRequestContext(_request: TransportRequest, headers: Record<string, string>): RequestContext {
    return {
      requestId: headers["x-request-id"] ?? crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      transport: "rest",
      transportMetadata: { method: headers["x-http-method"] ?? "POST", path: headers["x-http-path"] ?? "/" },
      authentication: headers["authorization"]
        ? {
            subject: headers["x-subject"] ?? "",
            method: "token",
            token: headers["authorization"],
            scopes: (headers["x-scopes"] ?? "").split(",").filter(Boolean),
            expiresAt: null,
            metadata: {},
          }
        : null,
      authorization: null,
      idempotencyKey: headers["x-idempotency-key"] ?? null,
      dryRun: headers["x-dry-run"] === "true",
      traceId: headers["x-trace-id"] ?? null,
      spanId: headers["x-span-id"] ?? null,
      timeout: headers["x-timeout"] ? Number(headers["x-timeout"]) : null,
    };
  }

  formatResponse(response: ApiResponse): TransportResponse {
    const statusCode = response.success ? 200 : this.getErrorStatusCode(response);
    return {
      statusCode,
      headers: { "Content-Type": "application/json" },
      body: response,
    };
  }

  formatError(error: ApiResponse): TransportResponse {
    return {
      statusCode: this.getErrorStatusCode(error),
      headers: { "Content-Type": "application/json" },
      body: error,
    };
  }

  private getErrorStatusCode(response: ApiResponse): number {
    if (!response.error) return 500;
    switch (response.error.category) {
      case "authentication": return 401;
      case "authorization": return 403;
      case "not_found": return 404;
      case "conflict": return 409;
      case "validation": return 400;
      case "rate_limit": return 429;
      case "timeout": return 408;
      default: return 500;
    }
  }
}

// ─── GraphQL Transport Adapter ───────────────────────────────

export class GraphQLTransportAdapter implements TransportAdapter {
  readonly name = "graphql";
  readonly transportType: TransportType = "graphql";

  parseRequest(raw: unknown): TransportRequest {
    const req = raw as Record<string, unknown>;
    const body = (req["body"] ?? {}) as Record<string, unknown>;
    const variables = (body["variables"] as Record<string, unknown>) ?? {};
    return {
      operationId: (body["operationName"] as string) ?? "",
      parameters: variables,
      headers: (req["headers"] as Record<string, string>) ?? {},
      rawBody: raw,
    };
  }

  buildRequestContext(request: TransportRequest, headers: Record<string, string>): RequestContext {
    return {
      requestId: headers["x-request-id"] ?? crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      transport: "graphql",
      transportMetadata: { query: request.rawBody },
      authentication: headers["authorization"]
        ? {
            subject: headers["x-subject"] ?? "",
            method: "token",
            token: headers["authorization"],
            scopes: [],
            expiresAt: null,
            metadata: {},
          }
        : null,
      authorization: null,
      idempotencyKey: null,
      dryRun: false,
      traceId: headers["x-trace-id"] ?? null,
      spanId: null,
      timeout: null,
    };
  }

  formatResponse(response: ApiResponse): TransportResponse {
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: {
        data: response.success ? response.data : null,
        errors: response.error
          ? [{ message: response.error.message, extensions: { code: response.error.code } }]
          : [],
      },
    };
  }

  formatError(error: ApiResponse): TransportResponse {
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: {
        data: null,
        errors: error.error
          ? [{ message: error.error.message, extensions: { code: error.error.code } }]
          : [{ message: "Unknown error" }],
      },
    };
  }
}

// ─── Transport Registry ──────────────────────────────────────

export class TransportRegistry {
  private readonly adapters = new Map<string, TransportAdapter>();

  register(adapter: TransportAdapter): void {
    this.adapters.set(adapter.transportType, adapter);
  }

  unregister(transportType: string): boolean {
    return this.adapters.delete(transportType);
  }

  getAdapter(transportType: string): TransportAdapter | undefined {
    return this.adapters.get(transportType);
  }

  hasAdapter(transportType: string): boolean {
    return this.adapters.has(transportType);
  }

  getSupportedTransports(): string[] {
    return Array.from(this.adapters.keys());
  }

  getCount(): number {
    return this.adapters.size;
  }
}
