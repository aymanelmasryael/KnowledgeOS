/**
 * Example 03: Search — Indexing, Querying, Fuzzy Search & Suggestions
 *
 * Run: npx tsx examples/03-search.ts
 *
 * Demonstrates:
 *   1. Creating a SearchAPI instance
 *   2. Building a search index from graph data via GraphReadAdapter
 *   3. Full-text search with filters and options
 *   4. Fuzzy search with typo tolerance
 *   5. Auto-complete suggestions
 *   6. Count queries
 *   7. Search statistics and health
 */

import { SearchAPI } from "../search/src/index.js";

async function main() {
  console.log("╔════════════════════════════════════════════╗");
  console.log("║   Example 03: Search Engine                ║");
  console.log("╚════════════════════════════════════════════╝\n");

  // 1. Create search engine
  console.log("1. Creating SearchAPI...");
  const search = new SearchAPI();
  console.log(`   State: ${search.state}\n`);

  // 2. Build an in-memory graph data source
  console.log("2. Building index from graph data...");

  const nodes = [
    { id: "n1", labels: ["Person"], properties: { name: "Alice Johnson", role: "Engineer", email: "alice@example.com", bio: "Full-stack developer with 10 years experience" } },
    { id: "n2", labels: ["Person"], properties: { name: "Bob Smith", role: "Designer", email: "bob@example.com", bio: "UX designer specializing in knowledge systems" } },
    { id: "n3", labels: ["Person"], properties: { name: "Charlie Brown", role: "Engineer", email: "charlie@example.com", bio: "Backend engineer focused on distributed systems" } },
    { id: "n4", labels: ["Project"], properties: { name: "KnowledgeOS", description: "Knowledge Object platform", status: "Alpha" } },
    { id: "n5", labels: ["Project"], properties: { name: "GraphQL API", description: "GraphQL interface for knowledge graph", status: "Beta" } },
    { id: "n6", labels: ["Document"], properties: { name: "Architecture Overview", content: "Layer architecture with kernel at the center", tags: "architecture,design" } },
    { id: "n7", labels: ["Document"], properties: { name: "API Reference", content: "Complete API documentation for all operations", tags: "api,docs" } },
  ];

  const edges = [
    { id: "e1", sourceId: "n1", targetId: "n4", type: "works_on", labels: ["Relationship"], properties: { since: "2026" } },
    { id: "e2", sourceId: "n2", targetId: "n4", type: "works_on", labels: ["Relationship"], properties: { since: "2026" } },
  ];

  const graphAdapter = {
    getNode: (id: string) => nodes.find(n => n.id === id),
    getEdge: (id: string) => edges.find(e => e.id === id),
    getNodes: () => [...nodes],
    getEdges: () => [...edges],
    hasNode: (id: string) => nodes.some(n => n.id === id),
    hasEdge: (id: string) => edges.some(e => e.id === id),
  };

  const index = search.initialize(
    { graphId: "example-graph", indexName: "main", maxResults: 20 },
    graphAdapter,
  );

  console.log(`   Index: ${index.name} (${index.documentCount} documents, ${index.fieldNames.length} fields)`);
  console.log(`   Fields: ${index.fieldNames.join(", ")}`);
  console.log(`   State: ${search.state}\n`);

  // 3. Basic search
  console.log("3. Basic search — 'engineer':");
  const results = search.search({ query: "engineer", options: { maxResults: 10 } });
  for (const r of results.results) {
    const entity = graphAdapter.getNode(r.entityId);
    console.log(`   [${r.score.toFixed(3)}] ${entity?.properties.name ?? r.entityId} (${r.entityType})`);
  }
  console.log(`   Metadata: ${results.metadata.count} results, ${results.metadata.queryTimeMs}ms\n`);

  // 4. Filtered search
  console.log("4. Filtered search — label = Person:");
  const filtered = search.search({
    query: "engineer",
    filters: { labels: ["Person"] },
    options: { maxResults: 10 },
  });
  for (const r of filtered.results) {
    const entity = graphAdapter.getNode(r.entityId);
    console.log(`   [${r.score.toFixed(3)}] ${entity?.properties.name}`);
  }
  console.log();

  // 5. Fuzzy search (simulate typo)
  console.log("5. Fuzzy search — 'archtecture' (typo):");
  const fuzzy = search.search({
    query: "archtecture",
    options: { fuzzy: true, fuzzyDistance: 2, maxResults: 10 },
  });
  for (const r of fuzzy.results) {
    const entity = graphAdapter.getNode(r.entityId);
    console.log(`   [${r.score.toFixed(3)}] ${entity?.properties.name}`);
  }
  console.log();

  // 6. Suggestions (auto-complete)
  console.log("6. Suggestions — prefix 'Al':");
  const suggestions = search.suggest({ prefix: "Al", maxSuggestions: 5 });
  for (const s of suggestions) {
    console.log(`   • "${s.text}" (field: ${s.field}, score: ${s.score.toFixed(3)})`);
  }
  console.log();

  // 7. Count query
  console.log("7. Count — 'knowledge':");
  const count = search.count({ query: "knowledge" });
  console.log(`   Matches: ${count}\n`);

  // 8. Search health
  console.log("8. Search health & statistics:");
  const health = search.health();
  const stats = search.statistics();
  console.log(`   Initialized: ${health.initialized}`);
  console.log(`   Index count: ${stats.indexCount}`);
  console.log(`   Total queries: ${stats.totalQueries}`);
  console.log(`   Avg query time: ${stats.averageQueryTimeMs}ms`);
  console.log(`   Avg results/query: ${stats.averageResultsPerQuery}`);
  console.log(`   Done ✓`);

  search.shutdown();
}

main().catch((err) => {
  console.error("Example failed:", err);
  process.exit(1);
});
