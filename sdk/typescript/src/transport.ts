/**
 * KnowledgeOS TypeScript SDK — Transport
 *
 * Transport abstraction layer.
 * Sends requests to the Public API Contract Layer via the configured transport.
 */

import type { SDKConfig, SDKResponse, SDKResponseMetadata } from "./types";
import type { AuthHeaders } from "./authentication";
import { generateAuthHeaders } from "./authentication";
import { mapAPIError, TransportError } from "./errors";

// ─── Transport Interface ─────────────────────────────────────

export interface TransportRequest {
  readonly method: string;
  readonly path: string;
  readonly headers: Record<string, string>;
  readonly body?: unknown;
  readonly query?: Record<string, string>;
}

export interface TransportResponse {
  readonly status: number;
  readonly headers: Record<string, string>;
  readonly body: unknown;
}

export interface TransportAdapter {
  send(request: TransportRequest): Promise<TransportResponse>;
}

// ─── SDK Transport Layer ─────────────────────────────────────

export interface SDKTransport {
  execute<T>(
    method: string,
    path: string,
    body?: unknown,
    extraHeaders?: Record<string, string>,
  ): Promise<SDKResponse<T>>;
}

export class DefaultSDKTransport implements SDKTransport {
  private _config: SDKConfig;
  private _adapter: TransportAdapter;
  private _authHeaders: AuthHeaders;

  constructor(config: SDKConfig, adapter?: TransportAdapter) {
    this._config = config;
    this._adapter = adapter ?? new FetchTransportAdapter(config.endpoint);
    this._authHeaders = config.authentication
      ? generateAuthHeaders(config.authentication)
      : {};
  }

  async execute<T>(
    method: string,
    path: string,
    body?: unknown,
    extraHeaders?: Record<string, string>,
  ): Promise<SDKResponse<T>> {
    const startTime = Date.now();

    try {
      const request: TransportRequest = {
        method,
        path,
        headers: {
          "Content-Type": "application/json",
          "X-API-Version": this._config.version,
          "X-SDK-Version": "1.0.0",
          "X-SDK-Client": "KnowledgeOS-TypeScript-SDK",
          ...this._authHeaders,
          ...extraHeaders,
        },
        body,
      };

      const transportResponse = await this._adapter.send(request);
      const duration = Date.now() - startTime;

      if (transportResponse.status >= 200 && transportResponse.status < 300) {
        return {
          success: true,
          data: transportResponse.body as T,
          error: null,
          metadata: buildMetadata(transportResponse, duration, this._config.version, "sdk", 0, false),
        };
      }

      const apiError = transportResponse.body as {
        code: string;
        message: string;
        category?: string;
        recoverable?: boolean;
        retryable?: boolean;
        retryAfterMs?: number | null;
        fields?: Array<{ field: string; code: string; message: string }>;
        suggestion?: string | null;
        documentationUrl?: string | null;
      };

      return {
        success: false,
        data: null,
        error: mapAPIError(apiError),
        metadata: buildMetadata(transportResponse, duration, this._config.version, "sdk", 0, false),
      };
    } catch (err) {
      const duration = Date.now() - startTime;
      const error = err instanceof Error ? err : new Error(String(err));

      return {
        success: false,
        data: null,
        error: new TransportError(error.message),
        metadata: {
          requestId: "",
          timestamp: new Date().toISOString(),
          duration,
          version: this._config.version,
          transport: "sdk",
          retryCount: 0,
          fromCache: false,
        },
      };
    }
  }
}

// ─── Fetch Transport Adapter ─────────────────────────────────

export class FetchTransportAdapter implements TransportAdapter {
  private _baseURL: string;

  constructor(baseURL: string) {
    this._baseURL = baseURL;
  }

  async send(request: TransportRequest): Promise<TransportResponse> {
    const url = new URL(request.path, this._baseURL);
    if (request.query) {
      for (const [key, value] of Object.entries(request.query)) {
        url.searchParams.set(key, value);
      }
    }

    const fetchOptions: RequestInit = {
      method: request.method,
      headers: request.headers,
    };

    if (request.body && request.method !== "GET") {
      fetchOptions.body = JSON.stringify(request.body);
    }

    const response = await fetch(url.toString(), fetchOptions);
    const responseBody = await response.json();

    const headers: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      headers[key] = value;
    });

    return {
      status: response.status,
      headers,
      body: responseBody,
    };
  }
}

// ─── In-Memory Transport (for testing) ───────────────────────

export type RequestHandler = (
  request: TransportRequest,
) => Promise<TransportResponse>;

export class InMemoryTransportAdapter implements TransportAdapter {
  private _handler: RequestHandler;

  constructor(handler: RequestHandler) {
    this._handler = handler;
  }

  async send(request: TransportRequest): Promise<TransportResponse> {
    return this._handler(request);
  }
}

// ─── Helpers ─────────────────────────────────────────────────

function buildMetadata(
  response: TransportResponse,
  duration: number,
  version: string,
  transport: string,
  retryCount: number,
  fromCache: boolean,
): SDKResponseMetadata {
  return {
    requestId: response.headers["x-request-id"] ?? "",
    timestamp: new Date().toISOString(),
    duration,
    version,
    transport: transport as "rest" | "graphql" | "grpc" | "cli" | "sdk" | "internal",
    retryCount,
    fromCache,
  };
}
