/**
 * KnowledgeOS TypeScript SDK — Operations Tests
 */

import { describe, it, expect } from "vitest";
import {
  KnowledgeOperations,
  GraphOperations,
  SearchOperations,
  EventOperations,
  SystemOperations,
} from "../src/operations";
import { DefaultSDKTransport } from "../src/transport";
import { InMemoryTransportAdapter } from "../src/transport";
import type { TransportRequest, TransportResponse } from "../src/transport";
import type { SDKConfig } from "../src/types";

function makeConfig(): SDKConfig {
  return {
    endpoint: "http://localhost:3000",
    version: "v1",
    authentication: null,
    timeout: 30000,
    retries: { maxRetries: 3, baseDelayMs: 100, maxDelayMs: 10000, backoffMultiplier: 2, retryableErrors: [] },
    transport: "sdk",
    metadata: {},
  };
}

function makeTransport(handler: (req: TransportRequest) => Promise<TransportResponse>) {
  return new DefaultSDKTransport(makeConfig(), new InMemoryTransportAdapter(handler));
}

describe("KnowledgeOperations", () => {
  it("get sends GET request", async () => {
    let capturedPath = "";
    const transport = makeTransport(async (req) => {
      capturedPath = req.path;
      return { status: 200, headers: {}, body: { id: "1", type: "note", labels: [], properties: {}, version: 1, createdAt: "", updatedAt: "", createdBy: null, graphId: "g1" } };
    });

    const ops = new KnowledgeOperations(transport);
    const result = await ops.get("1");
    expect(capturedPath).toBe("/knowledge/1");
    expect(result.success).toBe(true);
  });

  it("create sends POST request", async () => {
    let capturedBody: unknown = null;
    const transport = makeTransport(async (req) => {
      capturedBody = req.body;
      return { status: 200, headers: {}, body: { id: "2", type: "note", labels: [], properties: {}, version: 1, createdAt: "", updatedAt: "", createdBy: null, graphId: "g1" } };
    });

    const ops = new KnowledgeOperations(transport);
    const result = await ops.create({ type: "note", labels: [], properties: { title: "test" }, graphId: "g1" });
    expect(capturedBody).toEqual({ type: "note", labels: [], properties: { title: "test" }, graphId: "g1" });
    expect(result.success).toBe(true);
  });

  it("delete sends DELETE request", async () => {
    let capturedMethod = "";
    let capturedPath = "";
    const transport = makeTransport(async (req) => {
      capturedMethod = req.method;
      capturedPath = req.path;
      return { status: 200, headers: {}, body: undefined };
    });

    const ops = new KnowledgeOperations(transport);
    const result = await ops.delete("1");
    expect(capturedMethod).toBe("DELETE");
    expect(capturedPath).toBe("/knowledge/1");
    expect(result.success).toBe(true);
  });

  it("exists returns boolean", async () => {
    const transport = makeTransport(async () => ({
      status: 200, headers: {}, body: { id: "1", type: "note", labels: [], properties: {}, version: 1, createdAt: "", updatedAt: "", createdBy: null, graphId: "g1" },
    }));
    const ops = new KnowledgeOperations(transport);
    const result = await ops.exists("1");
    expect(result.data).toBe(true);
  });

  it("exists returns false on error", async () => {
    const transport = makeTransport(async () => ({
      status: 404, headers: {}, body: { code: "NOT_FOUND", message: "not found", category: "not_found" },
    }));
    const ops = new KnowledgeOperations(transport);
    const result = await ops.exists("1");
    expect(result.data).toBe(false);
  });
});

describe("GraphOperations", () => {
  it("getNode sends GET request", async () => {
    let capturedPath = "";
    const transport = makeTransport(async (req) => {
      capturedPath = req.path;
      return { status: 200, headers: {}, body: { id: "n1", labels: [], properties: {}, graphId: "g1", degree: 0 } };
    });

    const ops = new GraphOperations(transport);
    const result = await ops.getNode("n1");
    expect(capturedPath).toBe("/graph/nodes/n1");
    expect(result.success).toBe(true);
  });

  it("createNode sends POST request", async () => {
    let capturedBody: unknown = null;
    const transport = makeTransport(async (req) => {
      capturedBody = req.body;
      return { status: 200, headers: {}, body: { id: "n2", labels: ["Person"], properties: { name: "Alice" }, graphId: "g1", degree: 0 } };
    });

    const ops = new GraphOperations(transport);
    const result = await ops.createNode({ type: "Person", labels: ["Person"], properties: { name: "Alice" } });
    expect(capturedBody).toEqual({ type: "Person", labels: ["Person"], properties: { name: "Alice" } });
    expect(result.success).toBe(true);
  });

  it("deleteNode sends DELETE request", async () => {
    let capturedMethod = "";
    const transport = makeTransport(async (req) => {
      capturedMethod = req.method;
      return { status: 200, headers: {}, body: undefined };
    });

    const ops = new GraphOperations(transport);
    const result = await ops.deleteNode("n1");
    expect(capturedMethod).toBe("DELETE");
    expect(result.success).toBe(true);
  });

  it("traverse sends POST request", async () => {
    const transport = makeTransport(async () => ({
      status: 200, headers: {}, body: { nodes: [], edges: [], paths: [], totalTraversed: 0 },
    }));

    const ops = new GraphOperations(transport);
    const result = await ops.traverse({ startNodeId: "n1", direction: "outgoing", maxDepth: 3 });
    expect(result.success).toBe(true);
  });
});

describe("SearchOperations", () => {
  it("search sends POST request", async () => {
    let capturedBody: unknown = null;
    const transport = makeTransport(async (req) => {
      capturedBody = req.body;
      return { status: 200, headers: {}, body: { results: [], totalMatches: 0, queryTimeMs: 0, truncated: false } };
    });

    const ops = new SearchOperations(transport);
    const result = await ops.search({ query: "hello", graphId: "g1" });
    expect(capturedBody).toEqual({ query: "hello", graphId: "g1" });
    expect(result.success).toBe(true);
  });

  it("suggest sends POST request", async () => {
    let capturedBody: unknown = null;
    const transport = makeTransport(async (req) => {
      capturedBody = req.body;
      return { status: 200, headers: {}, body: ["suggestion1", "suggestion2"] };
    });

    const ops = new SearchOperations(transport);
    const result = await ops.suggest("hel", { maxSuggestions: 5 });
    expect(capturedBody).toEqual({ query: "hel", maxSuggestions: 5 });
    expect(result.success).toBe(true);
  });
});

describe("EventOperations", () => {
  it("list sends GET request", async () => {
    const transport = makeTransport(async () => ({
      status: 200, headers: {}, body: [],
    }));

    const ops = new EventOperations(transport);
    const result = await ops.list({ type: "node.created" });
    expect(result.success).toBe(true);
  });

  it("get sends GET request", async () => {
    let capturedPath = "";
    const transport = makeTransport(async (req) => {
      capturedPath = req.path;
      return { status: 200, headers: {}, body: { id: "e1", type: "node.created", source: "graph", data: {}, timestamp: "", metadata: {} } };
    });

    const ops = new EventOperations(transport);
    const result = await ops.get("e1");
    expect(capturedPath).toBe("/events/e1");
    expect(result.success).toBe(true);
  });

  it("subscribe sends POST request", async () => {
    const transport = makeTransport(async () => ({
      status: 200, headers: {}, body: "sub-123",
    }));

    const ops = new EventOperations(transport);
    const result = await ops.subscribe("node.created");
    expect(result.data).toBe("sub-123");
  });
});

describe("SystemOperations", () => {
  it("status sends GET request", async () => {
    const transport = makeTransport(async () => ({
      status: 200, headers: {}, body: { version: "1.0.0", state: "running", uptime: 100, services: [], events: { totalEmitted: 0, totalErrors: 0, eventTypes: 0 } },
    }));

    const ops = new SystemOperations(transport);
    const result = await ops.status();
    expect(result.success).toBe(true);
  });

  it("health sends GET request", async () => {
    const transport = makeTransport(async () => ({
      status: 200, headers: {}, body: { status: "healthy" },
    }));

    const ops = new SystemOperations(transport);
    const result = await ops.health();
    expect(result.data).toEqual({ status: "healthy" });
  });

  it("describe sends GET request", async () => {
    const transport = makeTransport(async () => ({
      status: 200, headers: {}, body: { platform: { name: "test" } },
    }));

    const ops = new SystemOperations(transport);
    const result = await ops.describe();
    expect(result.success).toBe(true);
  });
});
