/**
 * KnowledgeOS TypeScript SDK — Transport Tests
 */

import { describe, it, expect } from "vitest";
import {
  DefaultSDKTransport,
  InMemoryTransportAdapter,
  FetchTransportAdapter,
} from "../src/transport";
import type { TransportRequest, TransportResponse } from "../src/transport";
import type { SDKConfig } from "../src/types";

function makeConfig(overrides?: Partial<SDKConfig>): SDKConfig {
  return {
    endpoint: "http://localhost:3000",
    version: "v1",
    authentication: null,
    timeout: 30000,
    retries: {
      maxRetries: 3,
      baseDelayMs: 100,
      maxDelayMs: 10000,
      backoffMultiplier: 2,
      retryableErrors: [],
    },
    transport: "sdk",
    metadata: {},
    ...overrides,
  };
}

function successHandler(request: TransportRequest): Promise<TransportResponse> {
  return Promise.resolve({
    status: 200,
    headers: { "x-request-id": "req-123" },
    body: { data: "ok" },
  });
}

function errorHandler(request: TransportRequest): Promise<TransportResponse> {
  return Promise.resolve({
    status: 500,
    headers: {},
    body: { code: "INTERNAL-001", message: "server error", category: "internal" },
  });
}

function notFoundHandler(request: TransportRequest): Promise<TransportResponse> {
  return Promise.resolve({
    status: 404,
    headers: {},
    body: { code: "NOT_FOUND-001", message: "not found", category: "not_found" },
  });
}

describe("InMemoryTransportAdapter", () => {
  it("delegates to handler", async () => {
    const adapter = new InMemoryTransportAdapter(successHandler);
    const response = await adapter.send({
      method: "GET",
      path: "/test",
      headers: {},
    });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: "ok" });
  });
});

describe("DefaultSDKTransport", () => {
  it("returns success for 2xx responses", async () => {
    const config = makeConfig();
    const adapter = new InMemoryTransportAdapter(successHandler);
    const transport = new DefaultSDKTransport(config, adapter);

    const result = await transport.execute<{ data: string }>("GET", "/test");
    expect(result.success).toBe(true);
    expect(result.data).toEqual({ data: "ok" });
    expect(result.error).toBeNull();
    expect(result.metadata.requestId).toBe("req-123");
    expect(result.metadata.transport).toBe("sdk");
    expect(result.metadata.version).toBe("v1");
  });

  it("returns error for non-2xx responses", async () => {
    const config = makeConfig();
    const adapter = new InMemoryTransportAdapter(errorHandler);
    const transport = new DefaultSDKTransport(config, adapter);

    const result = await transport.execute("GET", "/test");
    expect(result.success).toBe(false);
    expect(result.data).toBeNull();
    expect(result.error).not.toBeNull();
    expect(result.error!.code).toBe("INTERNAL-001");
    expect(result.error!.message).toBe("server error");
  });

  it("includes auth headers when configured", async () => {
    const config = makeConfig({
      authentication: { method: "token", token: "my-token", apiKey: null, scopes: [] },
    });

    let capturedHeaders: Record<string, string> = {};
    const handler = async (request: TransportRequest): Promise<TransportResponse> => {
      capturedHeaders = request.headers;
      return { status: 200, headers: {}, body: {} };
    };

    const adapter = new InMemoryTransportAdapter(handler);
    const transport = new DefaultSDKTransport(config, adapter);
    await transport.execute("GET", "/test");

    expect(capturedHeaders["Authorization"]).toBe("Bearer my-token");
    expect(capturedHeaders["X-API-Version"]).toBe("v1");
    expect(capturedHeaders["X-SDK-Version"]).toBe("1.0.0");
  });

  it("handles network errors gracefully", async () => {
    const config = makeConfig();
    const handler = async (): Promise<TransportResponse> => {
      throw new Error("Network failure");
    };
    const adapter = new InMemoryTransportAdapter(handler);
    const transport = new DefaultSDKTransport(config, adapter);

    const result = await transport.execute("GET", "/test");
    expect(result.success).toBe(false);
    expect(result.error).not.toBeNull();
    expect(result.error!.code).toBe("SDK-TRANSPORT-001");
  });

  it("includes extra headers", async () => {
    const config = makeConfig();
    let capturedHeaders: Record<string, string> = {};
    const handler = async (request: TransportRequest): Promise<TransportResponse> => {
      capturedHeaders = request.headers;
      return { status: 200, headers: {}, body: {} };
    };

    const adapter = new InMemoryTransportAdapter(handler);
    const transport = new DefaultSDKTransport(config, adapter);
    await transport.execute("GET", "/test", undefined, { "X-Custom": "value" });

    expect(capturedHeaders["X-Custom"]).toBe("value");
  });
});
