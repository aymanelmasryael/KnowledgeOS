/**
 * KnowledgeOS Quickstart — Working Example
 *
 * Prerequisites: npm install && npm run build
 * Run: npx tsx examples/quickstart.ts
 *
 * This example demonstrates the complete KnowledgeOS platform:
 * 1. Boot the Kernel with configuration
 * 2. Register a service
 * 3. Use the EventBus for communication
 * 4. Show the platform description via the Public API
 * 5. Demonstrate the SDK client with in-memory transport
 */

import { Kernel } from "../kernel/src/index.js";
import { KnowledgeGraphAPI } from "../graph/src/index.js";
import { PublicAPI, createUUID } from "../api/src/index.js";
import {
  KnowledgeClient,
  InMemoryTransportAdapter,
} from "../sdk/typescript/src/index.js";
import type { TransportRequest, TransportResponse } from "../sdk/typescript/src/index.js";

async function main() {
  console.log("╔════════════════════════════════════════════╗");
  console.log("║     KnowledgeOS — Quickstart Demo          ║");
  console.log("╚════════════════════════════════════════════╝\n");

  // ─── 1. Boot the Kernel ─────────────────────────────────

  console.log("1. Booting Kernel...");

  const kernel = new Kernel({
    config: {
      appName: "Quickstart Demo",
      debug: true,
      version: "1.0.0-alpha.1",
    },
  });

  await kernel.run();
  console.log("   ✓ Kernel running");
  console.log(`   State: ${kernel.getState()}`);
  console.log(`   Uptime: ${kernel.getStats().uptime}ms\n`);

  // ─── 2. Register a Service ───────────────────────────────

  console.log("2. Registering services...");

  kernel.registerService({
    name: "knowledge-service",
    version: "1.0.0",
    description: "Quickstart knowledge service",
    capabilities: ["knowledge", "demo"],
    factory: () => ({
      greet: (name: string) => `Hello ${name}, welcome to KnowledgeOS!`,
    }),
  });

  kernel.register<{ name: string }>("config.app", () => ({ name: "Quickstart Demo" }));

  console.log(`   ✓ ${kernel.getStats().servicesRegistered} service(s) registered\n`);

  // ─── 3. EventBus Communication ─────────────────────────

  console.log("3. EventBus communication...");

  const events: string[] = [];

  kernel.on("custom.event", (event) => {
    events.push(event.data as string);
    console.log(`   → Received event: ${event.data}`);
  });

  await kernel.emit({
    type: "custom.event",
    source: "demo",
    data: "Hello from EventBus!",
  });

  console.log(`   ✓ ${kernel.getStats().totalEvents} event(s) emitted\n`);

  // ─── 4. Graph Subsystem ─────────────────────────────────

  console.log("4. Knowledge Graph...");

  const graphAPI = new KnowledgeGraphAPI();
  const graphId = createUUID();

  const graph = graphAPI.createGraph({
    id: graphId,
    name: "Demo Graph",
    description: "Quickstart demonstration graph",
    version: "1.0.0",
    properties: {},
    configuration: { allowSelfLoops: false },
    metadata: {
      createdAt: new Date().toISOString(),
      createdBy: createUUID(),
      modifiedAt: new Date().toISOString(),
      modifiedBy: createUUID(),
      version: 1,
      revision: null,
    },
  });

  console.log("   ✓ Graph created");

  const node1 = graphAPI.addNode({
    labels: ["Person"],
    properties: { name: "Alice", role: "Engineer" },
    graphId,
  });

  const node2 = graphAPI.addNode({
    labels: ["Person"],
    properties: { name: "Bob", role: "Designer" },
    graphId,
  });

  const node3 = graphAPI.addNode({
    labels: ["Project"],
    properties: { name: "KnowledgeOS", status: "Alpha" },
    graphId,
  });

  const edge1 = graphAPI.addEdge({
    sourceId: node1.id,
    targetId: node3.id,
    label: "works_on",
    properties: { since: "2026" },
    graphId,
  });

  const edge2 = graphAPI.addEdge({
    sourceId: node2.id,
    targetId: node3.id,
    label: "works_on",
    properties: { since: "2026" },
    graphId,
  });

  console.log("   ✓ 3 nodes created");
  console.log(`   ✓ ${graphAPI.getGraph(graphId)?.edgeCount} edges created`);

  const traversal = graphAPI.traverse({
    startNodeId: node1.id,
    direction: "outgoing",
    maxDepth: 2,
  });

  console.log(`   ✓ Traversal from "${node1.properties.name}":`);
  for (const n of traversal.nodes) {
    if (n.id !== node1.id) {
      console.log(`     → Found: ${n.properties.name} (${n.labels[0]})`);
    }
  }

  // ─── 5. Public API ───────────────────────────────────────

  console.log("\n5. Public API...");

  const api = new PublicAPI({ version: "1.0.0", apiVersion: "v1" });

  const description = api.describe();
  console.log(`   ✓ API v${description.apiVersion}`);
  console.log(`   ✓ ${description.operationGroups.reduce((s, g) => s + g.count, 0)} operations`);
  console.log(`   ✓ ${description.errorCatalog.totalErrors} error codes`);
  console.log(`   ✓ ${description.capabilities.length} capabilities`);

  // ─── 6. SDK Client (in-memory) ──────────────────────────

  console.log("\n6. SDK Client (in-memory transport)...");

  const handler = async (request: TransportRequest): Promise<TransportResponse> => {
    const body = request.body as Record<string, unknown>;
    return {
      status: 200,
      headers: { "content-type": "application/json" },
      body: {
        success: true,
        data: {
          message: `Mock response for ${request.method} ${request.path}`,
          echo: body,
        },
        error: null,
        metadata: {
          requestId: "demo-request-id",
          timestamp: new Date().toISOString(),
          duration: 0,
          version: "1.0.0",
          transport: "sdk",
          traceId: null,
          spanId: null,
          dryRun: false,
        },
        operations: [],
      },
    };
  };

  const client = KnowledgeClient.builder()
    .endpoint("http://localhost:3000")
    .tokenAuth("demo-token")
    .fixedVersion("v1")
    .withAdapter(new InMemoryTransportAdapter(handler))
    .build();

  const platform = await client.discovery().describe();
  console.log(`   ✓ SDK client built`);
  console.log(`   ✓ Discovery returned ${(platform as unknown as { operations?: number })?.operations ?? "mock"} operations`);

  // ─── Summary ─────────────────────────────────────────────

  console.log("\n╔════════════════════════════════════════════╗");
  console.log("║           Demo Complete ✓                  ║");
  console.log("╚════════════════════════════════════════════╝");
  console.log("\nWhat you just saw:");
  console.log("  • Kernel boot with lifecycle management");
  console.log("  • Service registration & DI container");
  console.log("  • EventBus publish/subscribe");
  console.log("  • Knowledge Graph (nodes, edges, traversal)");
  console.log("  • Public API with self-description");
  console.log("  • SDK Client with in-memory transport");
  console.log("\nNext steps:");
  console.log("  • Run the full test suite: npm test");
  console.log("  • Explore the architecture: docs/");
  console.log("  • Build your own knowledge application\n");

  // Clean shutdown
  await kernel.stop();
}

main().catch((err) => {
  console.error("Demo failed:", err);
  process.exit(1);
});
