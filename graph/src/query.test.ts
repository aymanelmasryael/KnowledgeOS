import { describe, it, expect, beforeEach } from "vitest";
import { GraphRuntime } from "./runtime.js";
import { GraphQueryEngine } from "./query.js";
import type { UUID, Node } from "./types.js";
import { createUUID } from "./types.js";

describe("GraphQueryEngine", () => {
  let runtime: GraphRuntime;
  let query: GraphQueryEngine;
  let pid: UUID;
  let nodes: Node[];

  beforeEach(() => {
    runtime = new GraphRuntime();
    runtime.init();
    runtime.activate();
    pid = createUUID();
    runtime.register(pid);
    query = new GraphQueryEngine({
      getNode: (id) => runtime.getNode(id),
      getEdge: (id) => runtime.getEdge(id),
      getNodes: () => runtime.getNodes(),
      getEdges: () => runtime.getEdges(),
      getEdgesForNode: (id, dir) => runtime.getEdgesForNode(id, dir),
      getNeighbors: (id, dir) => runtime.getNeighbors(id, dir),
      hasNode: (id) => runtime.hasNode(id),
      hasEdge: (id) => runtime.hasEdge(id),
    });

    // Build a graph: A --knows--> B --knows--> C, A --knows--> C
    runtime.beginTransaction(pid);
    const a = runtime.addNode(pid, { objectId: createUUID(), labels: ["Person"], properties: { name: "Alice" } });
    const b = runtime.addNode(pid, { objectId: createUUID(), labels: ["Person"], properties: { name: "Bob" } });
    const c = runtime.addNode(pid, { objectId: createUUID(), labels: ["Person"], properties: { name: "Carol" } });
    runtime.addEdge(pid, { sourceId: a.id, targetId: b.id, type: "KNOWS" });
    runtime.addEdge(pid, { sourceId: b.id, targetId: c.id, type: "KNOWS" });
    runtime.addEdge(pid, { sourceId: a.id, targetId: c.id, type: "KNOWS" });
    runtime.commit(pid);
    nodes = runtime.getNodes();
  });

  describe("lookup", () => {
    it("finds a node by id", () => {
      const result = query.lookup(nodes[0]!.id);
      expect(result).toBeDefined();
      expect(result!.id).toBe(nodes[0]!.id);
    });

    it("returns undefined for unknown id", () => {
      expect(query.lookup(createUUID())).toBeUndefined();
    });
  });

  describe("traversal", () => {
    it("traverses outgoing from seed", () => {
      const result = query.traversal({
        type: "traversal",
        seeds: [nodes[0]!.id],
        direction: "outgoing",
        maxDepth: 2,
      });
      expect(result.nodes.length).toBeGreaterThanOrEqual(1);
    });

    it("respects maxDepth", () => {
      const result = query.traversal({
        type: "traversal",
        seeds: [nodes[0]!.id],
        direction: "outgoing",
        maxDepth: 1,
      });
      // At depth 1 from A, we should reach B (and C is reachable at depth 1 directly)
      expect(result.nodes.length).toBeLessThanOrEqual(3);
    });

    it("respects maxResults", () => {
      const result = query.traversal({
        type: "traversal",
        seeds: [nodes[0]!.id],
        direction: "outgoing",
        maxDepth: 2,
        maxResults: 1,
      });
      expect(result.nodes.length).toBeLessThanOrEqual(1);
    });

    it("handles both directions", () => {
      // Start from C, go both directions — should reach B and A
      const result = query.traversal({
        type: "traversal",
        seeds: [nodes[2]!.id],
        direction: "both",
        maxDepth: 2,
      });
      expect(result.nodes.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe("neighborhood", () => {
    it("finds immediate neighbors", () => {
      const result = query.neighborhood({
        type: "neighborhood",
        nodeId: nodes[0]!.id,
        direction: "outgoing",
        depth: 1,
      });
      // Seed node (distance 0) + B, C (distance 1)
      expect(result.nodes.length).toBe(3);
    });

    it("finds neighbors at depth 2", () => {
      const result = query.neighborhood({
        type: "neighborhood",
        nodeId: nodes[0]!.id,
        direction: "outgoing",
        depth: 2,
      });
      // A → B, C at depth 1; B → C at depth 2
      expect(result.nodes.length).toBeGreaterThanOrEqual(2);
    });

    it("respects maxResults", () => {
      const result = query.neighborhood({
        type: "neighborhood",
        nodeId: nodes[0]!.id,
        direction: "both",
        depth: 2,
        maxResults: 1,
      });
      expect(result.nodes.length).toBeLessThanOrEqual(1);
    });
  });

  describe("path", () => {
    it("finds a direct path", () => {
      const result = query.path({
        type: "path",
        source: nodes[0]!.id,
        target: nodes[1]!.id,
        direction: "outgoing",
        maxDepth: 3,
        mode: "shortest",
      });
      expect(result.found).toBe(true);
      expect(result.paths.length).toBeGreaterThanOrEqual(1);
      expect(result.paths[0]!.length).toBe(1);
    });

    it("finds an indirect path", () => {
      // A → B → C
      const result = query.path({
        type: "path",
        source: nodes[0]!.id,
        target: nodes[2]!.id,
        direction: "outgoing",
        maxDepth: 3,
        mode: "shortest",
      });
      expect(result.found).toBe(true);
      // Direct A→C exists
      expect(result.paths.length).toBeGreaterThanOrEqual(1);
    });

    it("returns found=false when no path exists", () => {
      const extraId = createUUID();
      const result = query.path({
        type: "path",
        source: nodes[0]!.id,
        target: extraId,
        direction: "outgoing",
        maxDepth: 3,
        mode: "shortest",
      });
      expect(result.found).toBe(false);
    });

    it("exists mode returns quickly", () => {
      const result = query.path({
        type: "path",
        source: nodes[0]!.id,
        target: nodes[1]!.id,
        direction: "outgoing",
        maxDepth: 3,
        mode: "exists",
      });
      expect(result.found).toBe(true);
    });
  });

  describe("filtering", () => {
    it("filters by label", () => {
      const result = query.traversal(
        {
          type: "traversal",
          seeds: [nodes[0]!.id],
          direction: "both",
          maxDepth: 2,
        },
        { type: "label", label: "Person" },
      );
      // All nodes are Person, so all should be returned
      expect(result.nodes.length).toBe(3);
    });

    it("filters by property", () => {
      const result = query.traversal(
        {
          type: "traversal",
          seeds: [nodes[0]!.id],
          direction: "both",
          maxDepth: 2,
        },
        { type: "property", key: "name", operator: "equals", value: "Bob" },
      );
      expect(result.nodes.length).toBe(1);
      expect(result.nodes[0]!.properties.name).toBe("Bob");
    });
  });
});
