/**
 * Example 07: Complete Knowledge Management Workflow
 *
 * Run: npx tsx examples/07-full-workflow.ts
 *
 * Brings together all subsystems in a realistic workflow:
 *   1. Boot the Kernel with services
 *   2. Create a Knowledge Graph with people, projects, and tasks
 *   3. Build a search index over the graph data
 *   4. Persist a snapshot of the graph state
 *   5. Run EventBus-driven communication
 *   6. Demonstrate the Public API facade
 *   7. SDK client for external access
 *   8. Plugins for extensibility
 *   9. Graceful shutdown
 */

import { Kernel } from "../kernel/src/index.js";
import { KnowledgeGraphAPI } from "../graph/src/index.js";
import { createUUID } from "../api/src/index.js";
import { SearchAPI } from "../search/src/index.js";
import { PersistenceAPI, MemoryBackend } from "../persistence/src/index.js";
import { PluginAPI } from "../plugins/src/index.js";
import { PublicAPI } from "../api/src/index.js";
import { KnowledgeClient, InMemoryTransportAdapter } from "../sdk/typescript/src/index.js";
import type { PluginManifest, PluginContext } from "../plugins/src/index.js";
import type { TransportRequest, TransportResponse } from "../sdk/typescript/src/index.js";

function makeMetadata(creator: string) {
  const now = new Date().toISOString();
  return { createdAt: now, createdBy: creator, modifiedAt: now, modifiedBy: creator, version: 1, revision: null };
}

async function main() {
  console.log("╔════════════════════════════════════════════╗");
  console.log("║  Example 07: Full Workflow                  ║");
  console.log("╚════════════════════════════════════════════╝\n");

  // ─── 1. Kernel ─────────────────────────────────────────────

  console.log("1. Booting Kernel...");
  const kernel = new Kernel({
    config: { appName: "Full Workflow Demo", debug: true, version: "1.0.0" },
  });
  await kernel.run();
  console.log(`   State: ${kernel.getState()}\n`);

  // Register services
  kernel.registerService({
    name: "workflow-service",
    version: "1.0.0",
    description: "Manages workflow orchestration",
    capabilities: ["workflow", "orchestration"],
    factory: () => ({
      processNode: async (nodeType: string) => `Processed ${nodeType}`,
    }),
  });

  // ─── 2. Knowledge Graph ────────────────────────────────────

  console.log("2. Setting up Knowledge Graph...");
  const graph = new KnowledgeGraphAPI();
  graph.init();
  graph.activate();

  const aliceId = createUUID();
  const bobId = createUUID();
  graph.registerParticipant(aliceId, { name: "Alice" });
  graph.registerParticipant(bobId, { name: "Bob" });

  // Alice creates the project structure
  graph.beginTransaction(aliceId);

  const projNode = graph.addNode(aliceId, {
    objectId: "project-kos",
    labels: ["Project", "Active"],
    properties: { name: "KnowledgeOS", status: "Active", version: "1.0.0-alpha" },
  });

  const docNode = graph.addNode(aliceId, {
    objectId: "doc-arch",
    labels: ["Document", "Architecture"],
    properties: { name: "Architecture Overview", content: "KnowledgeOS uses a layered architecture", tags: "architecture,core" },
  });

  const docApiNode = graph.addNode(aliceId, {
    objectId: "doc-api",
    labels: ["Document", "API"],
    properties: { name: "API Reference", content: "Complete API documentation", tags: "api,reference" },
  });

  const taskNode = graph.addNode(aliceId, {
    objectId: "task-1",
    labels: ["Task", "Priority-High"],
    properties: { name: "Implement persistence", status: "In Progress", assignee: "Alice" },
  });

  graph.commit(aliceId);

  // Bob adds relationships
  graph.beginTransaction(bobId);

  graph.addEdge(bobId, { sourceId: aliceId, targetId: projNode.data!.id, type: "manages", properties: {} });
  graph.addEdge(bobId, { sourceId: bobId, targetId: projNode.data!.id, type: "contributes", properties: {} });
  graph.addEdge(bobId, { sourceId: projNode.data!.id, targetId: docNode.data!.id, type: "has_document", properties: {} });
  graph.addEdge(bobId, { sourceId: projNode.data!.id, targetId: docApiNode.data!.id, type: "has_document", properties: {} });
  graph.addEdge(bobId, { sourceId: projNode.data!.id, targetId: taskNode.data!.id, type: "has_task", properties: { priority: "high" } });

  graph.commit(bobId);

  console.log(`   Graph: ${graph.state.nodeCount} nodes, ${graph.state.edgeCount} edges\n`);

  // ─── 3. Search Index ───────────────────────────────────────

  console.log("3. Building search index...");
  const search = new SearchAPI();

  const allNodes = graph.getNodes().data ?? [];
  const allEdges = graph.getEdges().data ?? [];

  const graphAdapter = {
    getNode: (id: string) => allNodes.find(n => n.id === id) as any,
    getEdge: (id: string) => allEdges.find(e => e.id === id) as any,
    getNodes: () => allNodes as any,
    getEdges: () => allEdges as any,
    hasNode: (id: string) => allNodes.some(n => n.id === id),
    hasEdge: (id: string) => allEdges.some(e => e.id === id),
  };

  search.initialize({ graphId: graph.graphId, indexName: "workflow-index" }, graphAdapter);

  const searchResults = search.search({ query: "architecture" });
  console.log(`   Search "architecture": ${searchResults.results.length} results`);

  const suggestions = search.suggest({ prefix: "AP" });
  console.log(`   Suggestions "AP": ${suggestions.length}`);
  console.log();

  // ─── 4. Persistence ────────────────────────────────────────

  console.log("4. Persisting graph snapshot...");
  const persistence = new PersistenceAPI();
  const backend = new MemoryBackend();
  await persistence.initialize(backend, { backend: "memory", durabilityMode: "immediate", snapshotOnCommit: true });

  const snapshot = {
    formatVersion: "1.0.0",
    graph: {
      id: graph.graphId,
      name: "Workflow Demo",
      description: "Full workflow demonstration graph",
      version: "1",
      properties: {},
      configuration: { allowSelfLoops: false },
      metadata: makeMetadata(aliceId),
    },
    nodes: allNodes.map(n => ({
      id: n.id,
      objectId: n.objectId,
      labels: n.labels,
      properties: n.properties,
      metadata: n.metadata ?? makeMetadata(aliceId),
    })),
    edges: allEdges.map(e => ({
      id: e.id,
      sourceId: e.sourceId,
      targetId: e.targetId,
      type: e.type,
      labels: e.labels,
      properties: e.properties,
      metadata: e.metadata ?? makeMetadata(aliceId),
    })),
    participants: [],
    counters: { nodeCount: allNodes.length, edgeCount: allEdges.length },
  };

  const saveResult = await persistence.save(snapshot);
  console.log(`   Save: ${saveResult.success ? "✓" : "✗"}`);

  const loadResult = await persistence.load();
  console.log(`   Load: ${loadResult.success ? "✓" : "✗"} (${loadResult.data?.nodes.length ?? 0} nodes restored)`);

  const stats = await persistence.statistics();
  console.log(`   Stats: ${stats.success ? "✓" : "✗"}`);
  console.log();

  // ─── 5. EventBus Communication ─────────────────────────────

  console.log("5. EventBus communication...");
  kernel.on("workflow.node.created", (event) => {
    console.log(`   → Event: ${(event.data as any)?.nodeName ?? "unknown"} created`);
  });

  kernel.on("workflow.task.completed", (event) => {
    const data = event.data as any;
    console.log(`   → Event: Task "${data.taskName}" completed by ${data.completedBy}`);
  });

  await kernel.emit({
    type: "workflow.node.created",
    source: "graph-service",
    data: { nodeName: "Architecture Document", type: "Document" },
  });

  await kernel.emit({
    type: "workflow.task.completed",
    source: "task-service",
    data: { taskName: "Implement persistence", completedBy: "Alice" },
  });
  console.log();

  // ─── 6. Public API ─────────────────────────────────────────

  console.log("6. Public API...");
  const api = new PublicAPI({ version: "1.0.0", apiVersion: "v1" });

  api.registerHandler("system.status", async () => ({
    success: true,
    data: {
      status: "running",
      version: "1.0.0",
      uptime: kernel.getStats().uptime,
      services: kernel.getStats().servicesRegistered,
      graph: { nodes: graph.state.nodeCount, edges: graph.state.edgeCount },
    },
    error: null,
    metadata: {} as any,
    operations: [],
  }));

  const description = api.describe();
  console.log(`   API v${description.apiVersion}`);
  console.log(`   ${description.operationGroups.length} operation groups`);

  const systemStatus = await api.execute("system.status", {
    requestId: createUUID(),
    timestamp: new Date().toISOString(),
    transport: "internal",
    transportMetadata: {},
    authentication: null,
    authorization: null,
    idempotencyKey: null,
    dryRun: false,
    traceId: null,
    spanId: null,
    timeout: null,
  });
  console.log(`   System status: ${systemStatus.success ? "✓" : "✗"}`);
  console.log();

  // ─── 7. Plugin System ──────────────────────────────────────

  console.log("7. Plugin system...");
  const pluginAPI = new PluginAPI();

  const notifierManifest: PluginManifest = {
    id: "workflow-notifier",
    name: "Workflow Notifier",
    version: "1.0.0",
    type: "service",
    description: "Sends notifications on workflow events",
    author: "KnowledgeOS Team",
    platform: { minVersion: "1.0.0", maxVersion: "2.0.0" },
    capabilities: ["event:subscribe", "event:publish"],
    dependencies: [],
    entryPoint: "./notifier.js",
    permissions: {
      graph: { read: false, write: false, traverse: false },
      runtime: { create: false, read: false, update: false, delete: false },
      search: { query: false, index: false },
      persistence: { read: false, write: false },
      event: { publish: true, subscribe: true },
      ui: { render: false, interact: false },
    },
  };

  const plugin = pluginAPI.install(notifierManifest);
  pluginAPI.load(plugin.pluginId);
  pluginAPI.initialize(plugin.pluginId);
  const pluginCtx: PluginContext = pluginAPI.activate(plugin.pluginId);

  console.log(`   Plugin: ${plugin.name} (${plugin.state})`);
  pluginCtx.logger.info("Workflow notifier is running");
  console.log();

  // ─── 8. SDK Client ─────────────────────────────────────────

  console.log("8. SDK client...");
  const sdkHandler = async (req: TransportRequest): Promise<TransportResponse> => ({
    status: 200,
    headers: { "content-type": "application/json" },
    body: {
      success: true,
      data: { message: `Mock: ${req.method} ${req.path}`, status: "ok" },
      error: null,
      metadata: { requestId: "sdk-req", timestamp: new Date().toISOString(), duration: 2, version: "1.0", transport: "sdk", traceId: null, spanId: null, dryRun: false },
      operations: [],
    },
  });

  const sdkConfig = KnowledgeClient.builder()
    .endpoint("http://localhost:8080/api")
    .tokenAuth("demo-token")
    .build();

  const sdkClient = new KnowledgeClient(sdkConfig, new InMemoryTransportAdapter(sdkHandler));
  const health = await sdkClient.system().health();
  console.log(`   SDK health: ${health.success ? "✓" : "✗"}`);
  console.log();

  // ─── 9. Summary ────────────────────────────────────────────

  console.log("╔════════════════════════════════════════════╗");
  console.log("║           Workflow Complete ✓              ║");
  console.log("╚════════════════════════════════════════════╝");
  console.log("\nComponents demonstrated:");
  console.log("  • Kernel lifecycle & DI");
  console.log("  • Knowledge Graph with transactions");
  console.log("  • Search with full-text indexing");
  console.log("  • Persistence (snapshot save/load)");
  console.log("  • EventBus publish/subscribe");
  console.log("  • Public API with operation handlers");
  console.log("  • Plugin system with capabilities");
  console.log("  • SDK client with configurable transport");

  // ─── 10. Clean Shutdown ────────────────────────────────────

  console.log("\n10. Shutting down...");
  pluginAPI.shutdown();
  search.shutdown();
  await persistence.shutdown();
  await kernel.stop();
  console.log("   All subsystems stopped ✓");
}

main().catch((err) => {
  console.error("Workflow failed:", err);
  process.exit(1);
});
