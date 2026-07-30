import { describe, it, expect, beforeEach } from "vitest";
import { GraphRuntime } from "./runtime.js";
import type { UUID } from "./types.js";
import { createUUID } from "./types.js";

function makeParticipant(runtime: GraphRuntime): UUID {
  const id = createUUID();
  runtime.register(id);
  return id;
}

describe("GraphRuntime", () => {
  let runtime: GraphRuntime;

  beforeEach(() => {
    runtime = new GraphRuntime();
  });

  describe("lifecycle", () => {
    it("starts in Created state", () => {
      expect(runtime.status).toBe("Created");
    });

    it("transitions Created → Initializing → Ready", () => {
      runtime.init();
      expect(runtime.status).toBe("Ready");
    });

    it("transitions Ready → Active", () => {
      runtime.init();
      runtime.activate();
      expect(runtime.status).toBe("Active");
    });

    it("transitions Active → Ready (suspend)", () => {
      runtime.init();
      runtime.activate();
      runtime.suspend();
      expect(runtime.status).toBe("Ready");
    });

    it("transitions Active → ShuttingDown → Stopped", () => {
      runtime.init();
      runtime.activate();
      runtime.shutdown();
      expect(runtime.status).toBe("Stopped");
    });

    it("throws when activating from Created", () => {
      expect(() => runtime.activate()).toThrow();
    });

    it("throws when suspending from Ready", () => {
      runtime.init();
      expect(() => runtime.suspend()).toThrow();
    });

    it("throws when init called twice", () => {
      runtime.init();
      expect(() => runtime.init()).toThrow();
    });

    it("shutdown from Stopped is idempotent", () => {
      runtime.init();
      runtime.activate();
      runtime.shutdown();
      runtime.shutdown();
      expect(runtime.status).toBe("Stopped");
    });
  });

  describe("registration", () => {
    it("registers a participant", () => {
      runtime.init();
      const id = createUUID();
      const p = runtime.register(id);
      expect(p.id).toBe(id);
      expect(p.status).toBe("Registered");
    });

    it("throws on duplicate registration", () => {
      runtime.init();
      const id = createUUID();
      runtime.register(id);
      expect(() => runtime.register(id)).toThrow();
    });

    it("deregisters a participant", () => {
      runtime.init();
      const id = createUUID();
      runtime.register(id);
      runtime.deregister(id);
      expect(runtime.getParticipant(id)).toBeUndefined();
    });

    it("throws when deregistering unknown participant", () => {
      runtime.init();
      expect(() => runtime.deregister(createUUID())).toThrow();
    });
  });

  describe("transactions", () => {
    it("begins and commits a transaction", () => {
      runtime.init();
      runtime.activate();
      const pid = makeParticipant(runtime);
      const tx = runtime.beginTransaction(pid);
      expect(tx.status).toBe("Open");
      expect(runtime.getActiveTransaction()).not.toBeNull();
      runtime.commit(pid);
      expect(runtime.getActiveTransaction()).toBeNull();
    });

    it("throws when beginning transaction without participant", () => {
      runtime.init();
      runtime.activate();
      expect(() => runtime.beginTransaction(createUUID())).toThrow();
    });

    it("throws on double beginTransaction", () => {
      runtime.init();
      runtime.activate();
      const pid = makeParticipant(runtime);
      runtime.beginTransaction(pid);
      expect(() => runtime.beginTransaction(pid)).toThrow();
    });

    it("rolls back a transaction", () => {
      runtime.init();
      runtime.activate();
      const pid = makeParticipant(runtime);
      runtime.beginTransaction(pid);
      runtime.rollback(pid);
      expect(runtime.getActiveTransaction()).toBeNull();
    });

    it("commit fails without transaction", () => {
      runtime.init();
      runtime.activate();
      const pid = makeParticipant(runtime);
      expect(() => runtime.commit(pid)).toThrow();
    });
  });

  describe("mutations", () => {
    let pid: UUID;

    beforeEach(() => {
      runtime.init();
      runtime.activate();
      pid = makeParticipant(runtime);
    });

    it("adds a node", () => {
      runtime.beginTransaction(pid);
      const node = runtime.addNode(pid, { objectId: createUUID() });
      expect(node.id).toBeDefined();
      expect(node.labels).toEqual([]);
      expect(node.properties).toEqual({});
    });

    it("prevents duplicate objectId", () => {
      runtime.beginTransaction(pid);
      const oid = createUUID();
      runtime.addNode(pid, { objectId: oid });
      expect(() => runtime.addNode(pid, { objectId: oid })).toThrow();
    });

    it("adds an edge", () => {
      runtime.beginTransaction(pid);
      const n1 = runtime.addNode(pid, { objectId: createUUID() });
      const n2 = runtime.addNode(pid, { objectId: createUUID() });
      const edge = runtime.addEdge(pid, { sourceId: n1.id, targetId: n2.id, type: "KNOWS" });
      expect(edge.sourceId).toBe(n1.id);
      expect(edge.targetId).toBe(n2.id);
      expect(edge.type).toBe("KNOWS");
    });

    it("prevents edge to non-existent node", () => {
      runtime.beginTransaction(pid);
      const n1 = runtime.addNode(pid, { objectId: createUUID() });
      expect(() => runtime.addEdge(pid, { sourceId: n1.id, targetId: createUUID(), type: "KNOWS" })).toThrow();
    });

    it("prevents self-loop when disallowed", () => {
      runtime.beginTransaction(pid);
      const n1 = runtime.addNode(pid, { objectId: createUUID() });
      expect(() => runtime.addEdge(pid, { sourceId: n1.id, targetId: n1.id, type: "SELF" })).toThrow();
    });

    it("cascades node deletion to edges", () => {
      runtime.beginTransaction(pid);
      const n1 = runtime.addNode(pid, { objectId: createUUID() });
      const n2 = runtime.addNode(pid, { objectId: createUUID() });
      runtime.addEdge(pid, { sourceId: n1.id, targetId: n2.id, type: "LINKS" });
      const result = runtime.removeNode(pid, n1.id);
      expect(result.cascadeEdges.length).toBe(1);
      expect(runtime.hasNode(n1.id)).toBe(false);
    });

    it("updates node properties", () => {
      runtime.beginTransaction(pid);
      const n1 = runtime.addNode(pid, { objectId: createUUID(), properties: { a: 1 } });
      const updated = runtime.updateNodeProperties(pid, n1.id, { properties: { b: 2 } });
      expect(updated.properties.a).toBe(1);
      expect(updated.properties.b).toBe(2);
    });

    it("adds and removes node labels", () => {
      runtime.beginTransaction(pid);
      const n1 = runtime.addNode(pid, { objectId: createUUID() });
      runtime.addNodeLabel(pid, n1.id, "Concept");
      const withLabel = runtime.getNode(n1.id)!;
      expect(withLabel.labels).toContain("Concept");
      runtime.removeNodeLabel(pid, n1.id, "Concept");
      const withoutLabel = runtime.getNode(n1.id)!;
      expect(withoutLabel.labels).not.toContain("Concept");
    });

    it("adds and removes edge labels", () => {
      runtime.beginTransaction(pid);
      const n1 = runtime.addNode(pid, { objectId: createUUID() });
      const n2 = runtime.addNode(pid, { objectId: createUUID() });
      const edge = runtime.addEdge(pid, { sourceId: n1.id, targetId: n2.id, type: "LINKS" });
      runtime.addEdgeLabel(pid, edge.id, "Strong");
      const withLabel = runtime.getEdge(edge.id)!;
      expect(withLabel.labels).toContain("Strong");
      runtime.removeEdgeLabel(pid, edge.id, "Strong");
      const withoutLabel = runtime.getEdge(edge.id)!;
      expect(withoutLabel.labels).not.toContain("Strong");
    });
  });

  describe("read operations", () => {
    let pid: UUID;
    let n1Id: UUID;
    let n2Id: UUID;

    beforeEach(() => {
      runtime.init();
      runtime.activate();
      pid = makeParticipant(runtime);
      runtime.beginTransaction(pid);
      const n1 = runtime.addNode(pid, { objectId: createUUID() });
      const n2 = runtime.addNode(pid, { objectId: createUUID() });
      n1Id = n1.id;
      n2Id = n2.id;
      runtime.addEdge(pid, { sourceId: n1Id, targetId: n2Id, type: "LINKS" });
      runtime.commit(pid);
    });

    it("retrieves a node by id", () => {
      const node = runtime.getNode(n1Id);
      expect(node).toBeDefined();
      expect(node!.id).toBe(n1Id);
    });

    it("retrieves a node by objectId", () => {
      const node = runtime.getNode(n1Id);
      const byObj = runtime.getNodeByObjectId(node!.objectId);
      expect(byObj).toBeDefined();
      expect(byObj!.id).toBe(n1Id);
    });

    it("retrieves edges for a node", () => {
      const edges = runtime.getEdgesForNode(n1Id, "outgoing");
      expect(edges.length).toBe(1);
      expect(edges[0]!.sourceId).toBe(n1Id);
    });

    it("retrieves neighbors", () => {
      const neighbors = runtime.getNeighbors(n1Id, "outgoing");
      expect(neighbors.length).toBe(1);
      expect(neighbors[0]!.id).toBe(n2Id);
    });

    it("lists all nodes", () => {
      const nodes = runtime.getNodes();
      expect(nodes.length).toBe(2);
    });

    it("lists all edges", () => {
      const edges = runtime.getEdges();
      expect(edges.length).toBe(1);
    });
  });

  describe("events", () => {
    it("emits events on commit", () => {
      runtime.init();
      runtime.activate();
      const pid = makeParticipant(runtime);
      const events: string[] = [];
      runtime.subscribeAll((e) => events.push(e.eventType));

      runtime.beginTransaction(pid);
      runtime.addNode(pid, { objectId: createUUID() });
      runtime.commit(pid);

      expect(events).toContain("NodeCreated");
      expect(events).toContain("TransactionCommitted");
    });

    it("does not emit mutation events on rollback", () => {
      runtime.init();
      runtime.activate();
      const pid = makeParticipant(runtime);
      const events: string[] = [];
      runtime.subscribeAll((e) => events.push(e.eventType));

      runtime.beginTransaction(pid);
      runtime.addNode(pid, { objectId: createUUID() });
      runtime.rollback(pid);

      expect(events).not.toContain("NodeCreated");
      expect(events).toContain("TransactionRolledBack");
    });
  });

  describe("getState", () => {
    it("returns correct state summary", () => {
      runtime.init();
      runtime.activate();
      const pid = makeParticipant(runtime);
      runtime.beginTransaction(pid);
      runtime.addNode(pid, { objectId: createUUID() });

      const state = runtime.getState();
      expect(state.status).toBe("Active");
      expect(state.nodeCount).toBe(1);
      expect(state.participantCount).toBe(1);
      expect(state.hasActiveTransaction).toBe(true);
    });
  });
});
