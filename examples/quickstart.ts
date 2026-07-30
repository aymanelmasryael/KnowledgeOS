/**
 * KnowledgeOS Quickstart — Working Example
 *
 * Prerequisites: npm install && npm run build
 * Run: npm start          (or: npx tsx examples/quickstart.ts)
 *
 * A concise tour of the KnowledgeOS platform:
 *   1. Boot the Kernel with configuration
 *   2. Register a service and use DI
 *   3. Use the EventBus for communication
 *   4. Create a Knowledge Graph with nodes and edges
 *   5. Build a search index and run queries
 *   6. Demonstrate the Public API facade
 *   7. SDK client with in-memory transport
 *   8. Clean shutdown
 */

import { Kernel } from "../kernel/src/index.js";
import { KnowledgeGraphAPI } from "../graph/src/index.js";
import { SearchAPI } from "../search/src/index.js";
import { PublicAPI, createUUID } from "../api/src/index.js";
import {
  KnowledgeClient,
  InMemoryTransportAdapter,
} from "../sdk/typescript/src/index.js";
import type { TransportRequest, TransportResponse } from "../sdk/typescript/src/index.js";

function makeMetadata(creator: string) {
  const now = new Date().toISOString();
  return { createdAt: now, createdBy: creator, modifiedAt: now, modifiedBy: creator, version: 1, revision: null };
}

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
  console.log(`   ✓ Kernel running (state: ${kernel.getState()}, uptime: ${kernel.getStats().uptime}ms)\n`);

  // ─── 2. Register a Service ───────────────────────────────

  console.log("2. Registering service...");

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

  kernel.on("custom.event", (event) => {
    console.log(`   → Received: ${event.data}`);
  });

  await kernel.emit({
    type: "custom.event",
    source: "demo",
    data: "Hello from EventBus!",
  });

  console.log(`   ✓ ${kernel.getStats().totalEvents} event(s) emitted\n`);

  // ─── 4. Knowledge Graph ─────────────────────────────────

  console.log("4. Knowledge Graph...");

  const graph = new KnowledgeGraphAPI();
  graph.init();
  graph.activate();

  const alice = createUUID();
  graph.registerParticipant(alice, { name: "Alice" });

  graph.beginTransaction(alice);
  const node1 = graph.addNode(alice, {
    objectId: createUUID(),
    labels: ["Person"],
    properties: { name: "Alice", role: "Engineer" },
  });
  const node2 = graph.addNode(alice, {
    objectId: createUUID(),
    labels: ["Person"],
    properties: { name: "Bob", role: "Designer" },
  });
  const node3 = graph.addNode(alice, {
    objectId: createUUID(),
    labels: ["Project"],
    properties: { name: "KnowledgeOS", status: "Alpha" },
  });
  graph.addEdge(alice, {
    sourceId: node1.data!.id,
    targetId: node3.data!.id,
    type: "works_on",
    properties: { since: "2026" },
  });
  graph.addEdge(alice, {
    sourceId: node2.data!.id,
    targetId: node3.data!.id,
    type: "works_on",
    properties: { since: "2026" },
  });
  graph.commit(alice);

  const state = graph.state;
  console.log(`   ✓ ${state.nodeCount} nodes, ${state.edgeCount} edges created`);

  const traversal = graph.traversal({
    type: "traversal",
    seeds: [node1.data!.id],
    direction: "outgoing",
    maxDepth: 2,
  });
  if (traversal.success && traversal.data) {
    for (const n of traversal.data.nodes) {
      console.log(`     → ${n.properties.name} (${n.labels[0]})`);
    }
  }

  // ─── 5. Search ────────────────────────────────────────────

  console.log("\n5. Search index...");

  const search = new SearchAPI();
  const allNodes = graph.getNodes().data ?? [];
  const graphAdapter = {
    getNode: (id: string) => allNodes.find(n => n.id === id) as any,
    getEdge: (_id: string) => undefined,
    getNodes: () => allNodes as any,
    getEdges: () => [],
    hasNode: (id: string) => allNodes.some(n => n.id === id),
    hasEdge: (_id: string) => false,
  };
  search.initialize({ graphId: graph.graphId, indexName: "quickstart" }, graphAdapter);

  const results = search.search({ query: "Alice", options: { maxResults: 5 } });
  console.log(`   ✓ Search "Alice": ${results.results.length} results`);

  const suggestions = search.suggest({ prefix: "Bo" });
  console.log(`   ✓ Suggestions "Bo": ${suggestions.length}`);
  console.log();

  // ─── 6. Public API ───────────────────────────────────────

  console.log("6. Public API...");

  const api = new PublicAPI({ version: "1.0.0", apiVersion: "v1" });
  api.registerHandler("system.status", async () => ({
    success: true,
    data: { status: "running", version: "1.0.0", uptime: kernel.getStats().uptime, nodes: graph.state.nodeCount, edges: graph.state.edgeCount },
    error: null,
    metadata: {} as any,
    operations: [],
  }));

  const description = api.describe();
  console.log(`   ✓ API v${description.apiVersion}`);
  console.log(`   ✓ ${description.operationGroups.reduce((s, g) => s + g.count, 0)} operations`);
  console.log(`   ✓ ${description.errorCatalog.totalErrors} error codes`);

  // ─── 7. SDK Client ──────────────────────────────────────

  console.log("\n7. SDK Client (in-memory transport)...");

  const handler = async (request: TransportRequest): Promise<TransportResponse> => {
    const body = request.body as Record<string, unknown>;
    return {
      status: 200,
      headers: { "content-type": "application/json" },
      body: {
        success: true,
        data: { message: `Mock response for ${request.method} ${request.path}`, echo: body },
        error: null,
        metadata: { requestId: "demo-request-id", timestamp: new Date().toISOString(), duration: 0, version: "1.0.0", transport: "sdk", traceId: null, spanId: null, dryRun: false },
        operations: [],
      },
    };
  };

  const config = KnowledgeClient.builder()
    .endpoint("http://localhost:3000")
    .tokenAuth("demo-token")
    .fixedVersion("v1")
    .build();

  const client = new KnowledgeClient(config, new InMemoryTransportAdapter(handler));
  const platform = await client.discovery().describe();
  console.log(`   ✓ SDK client built, discovery returned OK`);

  // ─── Summary ─────────────────────────────────────────────

  console.log("\n╔════════════════════════════════════════════╗");
  console.log("║           Demo Complete ✓                  ║");
  console.log("╚════════════════════════════════════════════╝");
  console.log("\nWhat you just saw:");
  console.log("  • Kernel boot with lifecycle management");
  console.log("  • Service registration & DI container");
  console.log("  • EventBus publish/subscribe");
  console.log("  • Knowledge Graph (nodes, edges, traversal)");
  console.log("  • Search indexing and full-text query");
  console.log("  • Public API with self-description");
  console.log("  • SDK Client with in-memory transport");
  console.log("\nNext steps:");
  console.log("  • npm run docs:api     — Browse API Reference");
  console.log("  • npm test              — Run test suite");
  console.log("  • npx tsx examples/    — More examples");
  console.log("  • docs/                — Full documentation\n");

  await kernel.stop();
}

main().catch((err) => {
  console.error("Demo failed:", err);
  process.exit(1);
});
