import { describe, it, expect, beforeEach } from "vitest";
import { KnowledgeGraphAPI } from "./api.js";
import { createUUID } from "./types.js";

describe("KnowledgeGraphAPI", () => {
  let api: KnowledgeGraphAPI;
  let pid: string;

  beforeEach(() => {
    api = new KnowledgeGraphAPI();
    pid = createUUID();
    api.init();
    api.activate();
    api.registerParticipant(pid);
  });

  describe("lifecycle via API", () => {
    it("returns state", () => {
      expect(api.state.status).toBe("Active");
    });

    it("suspend returns Ready", () => {
      api.suspend();
      expect(api.state.status).toBe("Ready");
    });

    it("shutdown returns Stopped", () => {
      api.shutdown();
      expect(api.state.status).toBe("Stopped");
    });
  });

  describe("mutation + commit cycle", () => {
    it("adds node and commits", () => {
      const txResult = api.beginTransaction(pid);
      expect(txResult.success).toBe(true);

      const nodeResult = api.addNode(pid, { objectId: createUUID(), labels: ["Test"] });
      expect(nodeResult.success).toBe(true);
      expect(nodeResult.data).toBeDefined();

      const commitResult = api.commit(pid);
      expect(commitResult.success).toBe(true);

      const getNode = api.getNode(nodeResult.data!.id);
      expect(getNode.success).toBe(true);
      expect(getNode.data).toBeDefined();
    });

    it("rollback discards mutations", () => {
      api.beginTransaction(pid);
      const nodeResult = api.addNode(pid, { objectId: createUUID() });
      api.rollback(pid);

      const getNode = api.getNode(nodeResult.data!.id);
      expect(getNode.success).toBe(true);
      expect(getNode.data).toBeUndefined();
    });

    it("returns error on invalid operation", () => {
      const result = api.addNode(pid, { objectId: createUUID() });
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe("edge operations", () => {
    it("adds edge between two nodes", () => {
      api.beginTransaction(pid);
      const n1 = api.addNode(pid, { objectId: createUUID() });
      const n2 = api.addNode(pid, { objectId: createUUID() });
      const edgeResult = api.addEdge(pid, {
        sourceId: n1.data!.id,
        targetId: n2.data!.id,
        type: "LINKS",
      });
      expect(edgeResult.success).toBe(true);
      api.commit(pid);
    });
  });

  describe("queries", () => {
    it("lookup finds a node", () => {
      api.beginTransaction(pid);
      const n1 = api.addNode(pid, { objectId: createUUID() });
      api.commit(pid);

      const result = api.lookup(n1.data!.id);
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });

    it("traversal works", () => {
      api.beginTransaction(pid);
      const n1 = api.addNode(pid, { objectId: createUUID() });
      const n2 = api.addNode(pid, { objectId: createUUID() });
      api.addEdge(pid, { sourceId: n1.data!.id, targetId: n2.data!.id, type: "LINKS" });
      api.commit(pid);

      const result = api.traversal({
        type: "traversal",
        seeds: [n1.data!.id],
        direction: "outgoing",
        maxDepth: 2,
      });
      expect(result.success).toBe(true);
      expect(result.data!.nodes.length).toBeGreaterThanOrEqual(1);
    });

    it("neighborhood works", () => {
      api.beginTransaction(pid);
      const n1 = api.addNode(pid, { objectId: createUUID() });
      const n2 = api.addNode(pid, { objectId: createUUID() });
      api.addEdge(pid, { sourceId: n1.data!.id, targetId: n2.data!.id, type: "LINKS" });
      api.commit(pid);

      const result = api.neighborhood({
        type: "neighborhood",
        nodeId: n1.data!.id,
        direction: "outgoing",
        depth: 1,
      });
      expect(result.success).toBe(true);
      // Seed node (distance 0) + neighbor (distance 1)
      expect(result.data!.nodes.length).toBe(2);
    });

    it("path works", () => {
      api.beginTransaction(pid);
      const n1 = api.addNode(pid, { objectId: createUUID() });
      const n2 = api.addNode(pid, { objectId: createUUID() });
      api.addEdge(pid, { sourceId: n1.data!.id, targetId: n2.data!.id, type: "LINKS" });
      api.commit(pid);

      const result = api.path({
        type: "path",
        source: n1.data!.id,
        target: n2.data!.id,
        direction: "outgoing",
        maxDepth: 3,
        mode: "shortest",
      });
      expect(result.success).toBe(true);
      expect(result.data!.found).toBe(true);
    });
  });

  describe("events", () => {
    it("subscribe receives events", () => {
      const events: string[] = [];
      api.subscribeAll((e) => events.push(e.eventType));

      api.beginTransaction(pid);
      api.addNode(pid, { objectId: createUUID() });
      api.commit(pid);

      expect(events).toContain("NodeCreated");
      expect(events).toContain("TransactionCommitted");
    });
  });

  describe("label operations", () => {
    it("add and remove node label", () => {
      api.beginTransaction(pid);
      const n1 = api.addNode(pid, { objectId: createUUID() });
      api.addNodeLabel(pid, n1.data!.id, "Concept");
      const withLabel = api.getNode(n1.data!.id);
      expect(withLabel.data!.labels).toContain("Concept");

      api.removeNodeLabel(pid, n1.data!.id, "Concept");
      const withoutLabel = api.getNode(n1.data!.id);
      expect(withoutLabel.data!.labels).not.toContain("Concept");
      api.commit(pid);
    });
  });
});
