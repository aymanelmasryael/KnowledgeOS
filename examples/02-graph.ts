/**
 * Example 02: Knowledge Graph — Nodes, Edges, Traversal, Path Finding
 *
 * Run: npx tsx examples/02-graph.ts
 *
 * Demonstrates:
 *   1. Creating a KnowledgeGraphAPI instance
 *   2. Initializing and activating the graph
 *   3. Registering participants and managing transactions
 *   4. Adding nodes with labels and properties
 *   5. Adding edges with types and properties
 *   6. Querying: get nodes, edges, neighbors
 *   7. Traversal: walk the graph
 *   8. Path finding: shortest path between nodes
 */

import { KnowledgeGraphAPI } from "../graph/src/index.js";
import { createUUID } from "../api/src/index.js";

function makeMetadata(creator: string) {
  const now = new Date().toISOString();
  return { createdAt: now, createdBy: creator, modifiedAt: now, modifiedBy: creator, version: 1, revision: null };
}

async function main() {
  console.log("╔════════════════════════════════════════════╗");
  console.log("║   Example 02: Knowledge Graph              ║");
  console.log("╚════════════════════════════════════════════╝\n");

  // 1. Create and initialize graph
  console.log("1. Creating and initializing graph...");
  const graph = new KnowledgeGraphAPI();

  const initResult = graph.init();
  console.log(`   Init: ${initResult.success}`);
  const activateResult = graph.activate();
  console.log(`   Activate: ${activateResult.success}`);
  const state = graph.state;
  console.log(`   Status: ${state.status}\n`);

  // 2. Register participants
  console.log("2. Registering participants...");
  const alice = createUUID();
  const bob = createUUID();

  graph.registerParticipant(alice, { name: "Alice" });
  graph.registerParticipant(bob, { name: "Bob" });
  console.log(`   Participants: ${state.participantCount}\n`);

  // 3. Alice creates nodes
  console.log("3. Alice adds nodes (with transaction)...");
  graph.beginTransaction(alice);

  const nodeAlice = graph.addNode(alice, {
    objectId: createUUID(),
    labels: ["Person", "Engineer"],
    properties: { name: "Alice", role: "Engineer", department: "Platform" },
  });
  const nodeBob = graph.addNode(alice, {
    objectId: createUUID(),
    labels: ["Person", "Designer"],
    properties: { name: "Bob", role: "Designer", department: "UX" },
  });
  const nodeProject = graph.addNode(alice, {
    objectId: createUUID(),
    labels: ["Project"],
    properties: { name: "KnowledgeOS", status: "Alpha", version: "1.0.0" },
  });
  const nodeTask1 = graph.addNode(alice, {
    objectId: createUUID(),
    labels: ["Task"],
    properties: { name: "Build Graph Module", priority: "High", estHours: 40 },
  });
  const nodeTask2 = graph.addNode(alice, {
    objectId: createUUID(),
    labels: ["Task"],
    properties: { name: "Design UI", priority: "Medium", estHours: 20 },
  });

  graph.commit(alice);
  console.log(`   Nodes: ${graph.state.nodeCount}\n`);

  // 4. Bob adds edges
  console.log("4. Bob adds edges (with transaction)...");
  graph.beginTransaction(bob);

  graph.addEdge(bob, {
    sourceId: nodeAlice.data!.id,
    targetId: nodeProject.data!.id,
    type: "works_on",
    properties: { since: "2026-01", allocation: 0.8 },
  });
  graph.addEdge(bob, {
    sourceId: nodeBob.data!.id,
    targetId: nodeProject.data!.id,
    type: "works_on",
    properties: { since: "2026-01", allocation: 0.6 },
  });
  graph.addEdge(bob, {
    sourceId: nodeProject.data!.id,
    targetId: nodeTask1.data!.id,
    type: "has_task",
    properties: { assignedBy: "Alice" },
  });
  graph.addEdge(bob, {
    sourceId: nodeProject.data!.id,
    targetId: nodeTask2.data!.id,
    type: "has_task",
    properties: { assignedBy: "Bob" },
  });

  graph.commit(bob);
  console.log(`   Edges: ${graph.state.edgeCount}\n`);

  // 5. Query: get all nodes
  console.log("5. Querying all nodes:");
  const allNodes = graph.getNodes();
  if (allNodes.success && allNodes.data) {
    for (const n of allNodes.data) {
      console.log(`   • ${n.properties.name} [${n.labels.join(", ")}]`);
    }
  }

  // 6. Query: neighbors
  console.log("\n6. Neighbors of Alice's node:");
  const neighbors = graph.getNeighbors(nodeAlice.data!.id, "outgoing");
  if (neighbors.success && neighbors.data) {
    for (const n of neighbors.data) {
      console.log(`   → ${n.properties.name} (${n.labels[0]})`);
    }
  }

  // 7. Traversal
  console.log("\n7. Traversal from Project (depth 2):");
  const traversal = graph.traversal({
    type: "traversal",
    seeds: [nodeProject.data!.id],
    direction: "both",
    maxDepth: 2,
  });
  if (traversal.success && traversal.data) {
    for (const n of traversal.data.nodes) {
      console.log(`   • ${n.properties.name}`);
    }
  }

  // 8. Path finding
  console.log("\n8. Path from Alice to Task1:");
  const pathResult = graph.path({
    type: "path",
    source: nodeAlice.data!.id,
    target: nodeTask1.data!.id,
    direction: "outgoing",
    maxDepth: 5,
    mode: "shortest",
  });
  if (pathResult.success && pathResult.data) {
    console.log(`   Path found: ${pathResult.data.found}`);
    for (const p of pathResult.data.paths) {
      console.log(`   Path length: ${p.length} (${p.nodes.length} nodes)`);
    }
  }

  // 9. Graph state summary
  console.log(`\n9. Final graph state:`);
  const finalState = graph.state;
  console.log(`   Status:    ${finalState.status}`);
  console.log(`   Nodes:     ${finalState.nodeCount}`);
  console.log(`   Edges:     ${finalState.edgeCount}`);
  console.log(`   Version:   ${finalState.graphVersion}`);
  console.log(`   Done ✓`);
}

main().catch((err) => {
  console.error("Example failed:", err);
  process.exit(1);
});
