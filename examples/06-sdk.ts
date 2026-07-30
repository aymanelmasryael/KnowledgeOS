/**
 * Example 06: SDK Client — Multiple Transports, Operations, Discovery
 *
 * Run: npx tsx examples/06-sdk.ts
 *
 * Demonstrates:
 *   1. Building an SDK client with KnowledgeClient.builder()
 *   2. In-memory transport with custom handler
 *   3. Knowledge operations: create, get, list
 *   4. Graph operations: create node, traverse
 *   5. Search operations: search, suggest
 *   6. Event operations: list events
 *   7. System operations: health, describe
 *   8. Builder configuration (timeout, retries, auth)
 */

import {
  KnowledgeClient,
  InMemoryTransportAdapter,
} from "../sdk/typescript/src/index.js";
import type { TransportRequest, TransportResponse } from "../sdk/typescript/src/index.js";

async function main() {
  console.log("╔════════════════════════════════════════════╗");
  console.log("║   Example 06: SDK Client                    ║");
  console.log("╚════════════════════════════════════════════╝\n");

  // 1. Build a mock transport handler
  console.log("1. Building SDK client with in-memory transport...");

  let requestLog: string[] = [];

  const handler = async (req: TransportRequest): Promise<TransportResponse> => {
    requestLog.push(`${req.method} ${req.path}`);

    const body = req.body as Record<string, unknown> | undefined;

    if (req.path.includes("/knowledge/")) {
      return {
        status: 200,
        headers: { "content-type": "application/json" },
        body: {
          success: true,
          data: { id: "obj-1", type: "document", labels: ["Doc"], properties: { title: body?.title ?? "Untitled" }, graphId: "g-1", version: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), createdBy: "sdk-example" },
          error: null,
          metadata: { requestId: "req-1", timestamp: new Date().toISOString(), duration: 5, version: "1.0", transport: "sdk", traceId: null, spanId: null, dryRun: false },
          operations: [],
        },
      };
    }

    if (req.path.includes("/graph/")) {
      return {
        status: 200,
        headers: { "content-type": "application/json" },
        body: {
          success: true,
          data: { id: "node-1", type: "Person", labels: ["Person"], properties: { name: "Alice" }, graphId: "g-1", version: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), createdBy: "sdk-example" },
          error: null,
          metadata: { requestId: "req-2", timestamp: new Date().toISOString(), duration: 3, version: "1.0", transport: "sdk", traceId: null, spanId: null, dryRun: false },
          operations: [],
        },
      };
    }

    if (req.path.includes("/search")) {
      return {
        status: 200,
        headers: { "content-type": "application/json" },
        body: {
          success: true,
          data: {
            results: [
              { documentId: "doc-1", entityId: "obj-1", score: 0.95, entityType: "Node", matchedFields: ["title"], highlights: [], relevanceMetadata: {} },
            ],
            metadata: { count: 1, totalMatches: 1, truncated: false, queryTimeMs: 2, indexState: "Ready" },
          },
          error: null,
          metadata: { requestId: "req-3", timestamp: new Date().toISOString(), duration: 2, version: "1.0", transport: "sdk", traceId: null, spanId: null, dryRun: false },
          operations: [],
        },
      };
    }

    return {
      status: 200,
      headers: { "content-type": "application/json" },
      body: {
        success: true,
        data: { status: "ok", version: "1.0.0", uptime: 3600 },
        error: null,
        metadata: { requestId: "req-4", timestamp: new Date().toISOString(), duration: 1, version: "1.0", transport: "sdk", traceId: null, spanId: null, dryRun: false },
        operations: [],
      },
    };
  };

  // 2. Build the client
  const config = KnowledgeClient.builder()
    .endpoint("http://localhost:8080/api")
    .tokenAuth("demo-token-12345")
    .timeout(10000)
    .maxRetries(2)
    .metadata({ clientName: "Example 06" })
    .build();

  const client = new KnowledgeClient(config, new InMemoryTransportAdapter(handler));
  console.log(`   Client configured for: ${config.endpoint}\n`);

  // 3. Knowledge operations
  console.log("3. Knowledge operations...");
  const createResult = await client.knowledge().create({
    type: "document",
    labels: ["Doc"],
    properties: { title: "My First Document", author: "SDK Example" },
    graphId: "g-1",
  } as never);
  console.log(`   Create: ${createResult.success ? "✓" : "✗"} ${(createResult.data as any)?.id}`);

  const getResult = await client.knowledge().get("obj-1");
  console.log(`   Get: ${getResult.success ? "✓" : "✗"} ${(getResult.data as any)?.properties?.title}`);

  const listResult = await client.knowledge().list({});
  console.log(`   List: ${listResult.success ? "✓" : "✗"}`);
  console.log();

  // 4. Graph operations
  console.log("4. Graph operations...");
  const nodeResult = await client.graph().getNode("node-1");
  console.log(`   Get node: ${nodeResult.success ? "✓" : "✗"} ${(nodeResult.data as any)?.type}`);

  const traverseResult = await client.graph().traverse({ startNodeId: "node-1", direction: "outgoing", maxDepth: 2 } as never);
  console.log(`   Traverse: ${traverseResult.success ? "✓" : "✗"}`);
  console.log();

  // 5. Search operations
  console.log("5. Search operations...");
  const searchResult = await client.search().search({ query: "knowledge" });
  console.log(`   Search: ${searchResult.success ? "✓" : "✗"} ${(searchResult.data as any)?.results?.length ?? 0} results`);

  const suggestResult = await client.search().suggest("know", { maxSuggestions: 5 });
  console.log(`   Suggest: ${suggestResult.success ? "✓" : "✗"}`);
  console.log();

  // 6. Event operations
  console.log("6. Event operations...");
  const eventsResult = await client.events().list({ limit: 10 });
  console.log(`   Events: ${eventsResult.success ? "✓" : "✗"}`);
  console.log();

  // 7. System operations
  console.log("7. System operations...");
  const healthResult = await client.system().health();
  console.log(`   Health: ${healthResult.success ? "✓" : "✗"} ${(healthResult.data as any)?.status}`);

  const describeResult = await client.system().describe();
  console.log(`   Describe: ${describeResult.success ? "✓" : "✗"}`);
  console.log();

  // 8. Request log summary
  console.log("8. Requests made during session:");
  for (const req of requestLog) {
    console.log(`   • ${req}`);
  }
  console.log(`\n   Done ✓`);
}

main().catch((err) => {
  console.error("Example failed:", err);
  process.exit(1);
});
