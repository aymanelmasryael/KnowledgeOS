import { describe, it, expect, beforeEach } from "vitest";
import { SearchRuntime } from "./runtime.js";
import type { GraphReadAdapter, GraphEntity } from "./types.js";

function makeAdapter(nodes: GraphEntity[] = [], edges: GraphEntity[] = []): GraphReadAdapter {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const edgeMap = new Map(edges.map((e) => [e.id, e]));
  return {
    getNode: (id) => nodeMap.get(id),
    getEdge: (id) => edgeMap.get(id),
    getNodes: () => nodes,
    getEdges: () => edges,
    hasNode: (id) => nodeMap.has(id),
    hasEdge: (id) => edgeMap.has(id),
  };
}

function makeNode(id: string, props: Record<string, unknown> = {}): GraphEntity {
  return { id, labels: ["Node"], properties: { title: "test", ...props } };
}

describe("SearchRuntime", () => {
  let runtime: SearchRuntime;

  beforeEach(() => {
    runtime = new SearchRuntime();
  });

  it("starts in Uninitialized state", () => {
    expect(runtime.state).toBe("Uninitialized");
  });

  it("initializes and builds index", () => {
    const node = makeNode("n1");
    const adapter = makeAdapter([node]);
    const index = runtime.initialize({ graphId: "g1" }, adapter);
    expect(runtime.state).toBe("Ready");
    expect(index.documentCount).toBe(1);
  });

  it("throws on double initialization", () => {
    const adapter = makeAdapter();
    runtime.initialize({ graphId: "g1" }, adapter);
    expect(() => runtime.initialize({ graphId: "g1" }, adapter)).toThrow();
  });

  it("searches indexed documents", () => {
    const node = makeNode("n1", { title: "hello world" });
    const adapter = makeAdapter([node]);
    runtime.initialize({ graphId: "g1" }, adapter);
    const { results, metadata } = runtime.search({ query: "hello" });
    expect(metadata.count).toBeGreaterThanOrEqual(1);
    expect(results[0]!.entityId).toBe("n1");
  });

  it("suggests completions", () => {
    const node = makeNode("n1", { title: "hello world" });
    const adapter = makeAdapter([node]);
    runtime.initialize({ graphId: "g1" }, adapter);
    const suggestions = runtime.suggest({ prefix: "hel" });
    expect(suggestions.length).toBeGreaterThanOrEqual(1);
  });

  it("counts matching documents", () => {
    const node = makeNode("n1", { title: "hello world" });
    const adapter = makeAdapter([node]);
    runtime.initialize({ graphId: "g1" }, adapter);
    const count = runtime.count({ query: "hello" });
    expect(count).toBeGreaterThanOrEqual(1);
  });

  it("clears index", () => {
    const node = makeNode("n1");
    const adapter = makeAdapter([node]);
    runtime.initialize({ graphId: "g1" }, adapter);
    const cleared = runtime.clearIndex();
    expect(cleared).toBe(1);
  });

  it("rebuilds index", () => {
    const node = makeNode("n1");
    const adapter = makeAdapter([node]);
    runtime.initialize({ graphId: "g1" }, adapter);
    runtime.rebuildIndex();
    expect(runtime.state).toBe("Ready");
  });

  it("handles events", () => {
    const node = makeNode("n1", { title: "hello" });
    const adapter = makeAdapter([node]);
    runtime.initialize({ graphId: "g1" }, adapter);

    runtime.handleEvent({
      eventId: "e1",
      eventType: "DocumentRemoved",
      timestamp: new Date().toISOString(),
      indexId: runtime.index!.id,
      payload: { documentId: "x", entityId: "n1" },
    });
  });

  it("shuts down", () => {
    const adapter = makeAdapter();
    runtime.initialize({ graphId: "g1" }, adapter);
    runtime.shutdown();
    expect(runtime.state).toBe("Closed");
  });

  it("reports health", () => {
    const adapter = makeAdapter();
    runtime.initialize({ graphId: "g1" }, adapter);
    const health = runtime.health();
    expect(health.status).toBe("healthy");
  });
});
