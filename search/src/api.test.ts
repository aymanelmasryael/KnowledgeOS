import { describe, it, expect, beforeEach } from "vitest";
import { SearchAPI } from "./api.js";
import type { GraphReadAdapter, GraphEntity } from "./types.js";

function makeAdapter(nodes: GraphEntity[] = []): GraphReadAdapter {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  return {
    getNode: (id) => nodeMap.get(id),
    getEdge: () => undefined,
    getNodes: () => nodes,
    getEdges: () => [],
    hasNode: (id) => nodeMap.has(id),
    hasEdge: () => false,
  };
}

function makeNode(id: string, title: string = "test"): GraphEntity {
  return { id, labels: ["Node"], properties: { title } };
}

describe("SearchAPI", () => {
  let api: SearchAPI;

  beforeEach(() => {
    api = new SearchAPI();
  });

  it("starts uninitialized", () => {
    expect(api.state).toBe("Uninitialized");
  });

  it("initializes and searches", () => {
    const adapter = makeAdapter([makeNode("n1", "hello world")]);
    api.initialize({ graphId: "g1" }, adapter);
    expect(api.state).toBe("Ready");

    const { results } = api.search({ query: "hello" });
    expect(results.length).toBeGreaterThanOrEqual(1);
  });

  it("suggests", () => {
    const adapter = makeAdapter([makeNode("n1", "hello world")]);
    api.initialize({ graphId: "g1" }, adapter);
    const suggestions = api.suggest({ prefix: "hel" });
    expect(suggestions.length).toBeGreaterThanOrEqual(1);
  });

  it("counts", () => {
    const adapter = makeAdapter([makeNode("n1", "hello world")]);
    api.initialize({ graphId: "g1" }, adapter);
    const count = api.count({ query: "hello" });
    expect(count).toBeGreaterThanOrEqual(1);
  });

  it("clears index", () => {
    const adapter = makeAdapter([makeNode("n1")]);
    api.initialize({ graphId: "g1" }, adapter);
    const cleared = api.clearIndex();
    expect(cleared).toBe(1);
  });

  it("rebuilds index", () => {
    const adapter = makeAdapter([makeNode("n1")]);
    api.initialize({ graphId: "g1" }, adapter);
    api.rebuildIndex();
    expect(api.state).toBe("Ready");
  });

  it("reports health", () => {
    const adapter = makeAdapter();
    api.initialize({ graphId: "g1" }, adapter);
    const health = api.health();
    expect(health.status).toBe("healthy");
  });

  it("reports status", () => {
    const adapter = makeAdapter();
    api.initialize({ graphId: "g1" }, adapter);
    const status = api.searchHealth();
    expect(status.initialized).toBe(true);
  });

  it("reports statistics", () => {
    const adapter = makeAdapter();
    api.initialize({ graphId: "g1" }, adapter);
    const stats = api.statistics();
    expect(stats.totalQueries).toBe(0);
  });

  it("shuts down", () => {
    const adapter = makeAdapter();
    api.initialize({ graphId: "g1" }, adapter);
    api.shutdown();
    expect(api.state).toBe("Closed");
  });
});
