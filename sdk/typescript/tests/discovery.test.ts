/**
 * KnowledgeOS TypeScript SDK — Discovery Tests
 */

import { describe, it, expect } from "vitest";
import { DefaultDiscoveryService } from "../src/discovery";
import { InMemoryTransportAdapter } from "../src/transport";
import { DefaultSDKTransport } from "../src/transport";
import type { SDKConfig } from "../src/types";

const MOCK_PLATFORM = {
  platform: { name: "KnowledgeOS", version: "1.0.0", description: "test", capabilities: ["knowledge", "graph"] },
  operations: [
    { id: "knowledge.create", name: "Create Knowledge", category: "knowledge", kind: "mutation", version: "1.0.0", description: "create", permissions: [], idempotent: false, deprecated: false, experimental: false },
    { id: "graph.addNode", name: "Add Node", category: "graph", kind: "mutation", version: "1.0.0", description: "add", permissions: [], idempotent: false, deprecated: false, experimental: false },
  ],
  contracts: [
    { operationId: "knowledge.create", inputSchema: { type: "object" }, outputSchema: { type: "object" } },
  ],
  errorCatalog: [
    { code: "VALIDATION-001", name: "Validation", category: "validation", severity: "error", recoverable: false, retryable: false, description: "validation error" },
  ],
};

function makeDiscoveryService() {
  const config: SDKConfig = {
    endpoint: "http://localhost:3000",
    version: "v1",
    authentication: null,
    timeout: 30000,
    retries: { maxRetries: 3, baseDelayMs: 100, maxDelayMs: 10000, backoffMultiplier: 2, retryableErrors: [] },
    transport: "sdk",
    metadata: {},
  };
  const transport = new DefaultSDKTransport(config, new InMemoryTransportAdapter(async () => ({
    status: 200, headers: {}, body: MOCK_PLATFORM,
  })));
  return new DefaultDiscoveryService(transport);
}

describe("DefaultDiscoveryService", () => {
  it("describe returns platform description", async () => {
    const service = makeDiscoveryService();
    const desc = await service.describe();
    expect(desc.platform.name).toBe("KnowledgeOS");
    expect(desc.operations).toHaveLength(2);
    expect(desc.contracts).toHaveLength(1);
    expect(desc.errorCatalog).toHaveLength(1);
  });

  it("describe caches results", async () => {
    const service = makeDiscoveryService();
    const desc1 = await service.describe();
    const desc2 = await service.describe();
    expect(desc1).toBe(desc2);
  });

  it("clearCache forces re-fetch", async () => {
    const service = makeDiscoveryService();
    await service.describe();
    service.clearCache();
    const desc = await service.describe();
    expect(desc).toBeDefined();
  });

  it("getOperation finds by id", async () => {
    const service = makeDiscoveryService();
    const op = await service.getOperation("knowledge.create");
    expect(op).not.toBeNull();
    expect(op!.name).toBe("Create Knowledge");
  });

  it("getOperation returns null for unknown", async () => {
    const service = makeDiscoveryService();
    const op = await service.getOperation("unknown.op");
    expect(op).toBeNull();
  });

  it("getOperationsByCategory filters correctly", async () => {
    const service = makeDiscoveryService();
    const ops = await service.getOperationsByCategory("graph");
    expect(ops).toHaveLength(1);
    expect(ops[0]!.id).toBe("graph.addNode");
  });

  it("getErrorInfo finds by code", async () => {
    const service = makeDiscoveryService();
    const entry = await service.getErrorInfo("VALIDATION-001");
    expect(entry).not.toBeNull();
    expect(entry!.name).toBe("Validation");
  });

  it("getErrorInfo returns null for unknown code", async () => {
    const service = makeDiscoveryService();
    const entry = await service.getErrorInfo("UNKNOWN-001");
    expect(entry).toBeNull();
  });
});
