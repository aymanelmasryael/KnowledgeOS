import { describe, it, expect } from "vitest";
import {
  validateGraphStructure,
  validateNode,
  validateEdge,
  validateTransaction,
  validateTraversalParams,
  validatePathParams,
  validateEvent,
  validateConsistency,
} from "./validation.js";
import type { Graph, Node, Edge, Transaction, TransactionStatus, UUID } from "./types.js";
import type { GraphEvent } from "./events.js";
import { createUUID } from "./types.js";

function makeGraph(overrides?: Partial<Graph>): Graph {
  return {
    id: createUUID(),
    name: "Test Graph",
    description: null,
    version: "1.0.0",
    properties: {},
    configuration: { allowSelfLoops: false },
    metadata: {
      createdAt: new Date().toISOString(),
      createdBy: createUUID(),
      modifiedAt: new Date().toISOString(),
      modifiedBy: createUUID(),
      version: 1,
      revision: null,
    },
    nodeCount: 0,
    edgeCount: 0,
    ...overrides,
  };
}

function makeNode(overrides?: Partial<Node>): Node {
  return {
    id: createUUID(),
    objectId: createUUID(),
    labels: ["Test"],
    properties: {},
    metadata: {
      createdAt: new Date().toISOString(),
      createdBy: createUUID(),
      modifiedAt: new Date().toISOString(),
      modifiedBy: createUUID(),
      version: 1,
      revision: null,
    },
    ...overrides,
  };
}

function makeEdge(sourceId: UUID, targetId: UUID, overrides?: Partial<Edge>): Edge {
  return {
    id: createUUID(),
    sourceId,
    targetId,
    type: "LINKS",
    labels: [],
    properties: {},
    metadata: {
      createdAt: new Date().toISOString(),
      createdBy: createUUID(),
      modifiedAt: new Date().toISOString(),
      modifiedBy: createUUID(),
      version: 1,
      revision: null,
    },
    ...overrides,
  };
}

function makeTransaction(overrides?: Partial<Transaction>): Transaction {
  return {
    id: createUUID(),
    status: "Open",
    startedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe("validateGraphStructure", () => {
  it("passes for valid graph", () => {
    expect(validateGraphStructure(makeGraph()).valid).toBe(true);
  });

  it("fails without name", () => {
    expect(validateGraphStructure(makeGraph({ name: "" })).valid).toBe(false);
  });

  it("fails without version", () => {
    expect(validateGraphStructure(makeGraph({ version: undefined as unknown as string })).valid).toBe(false);
  });
});

describe("validateNode", () => {
  it("passes for valid node", () => {
    const allNodes = new Map<UUID, Node>();
    const node = makeNode();
    allNodes.set(node.id, node);
    expect(validateNode(node, allNodes).valid).toBe(true);
  });

  it("fails without objectId", () => {
    const allNodes = new Map<UUID, Node>();
    const node = makeNode({ objectId: "" as unknown as UUID });
    allNodes.set(node.id, node);
    expect(validateNode(node, allNodes).valid).toBe(false);
  });

  it("fails with duplicate objectId", () => {
    const oid = createUUID();
    const n1 = makeNode({ id: createUUID(), objectId: oid });
    const n2 = makeNode({ id: createUUID(), objectId: oid });
    const allNodes = new Map<UUID, Node>();
    allNodes.set(n1.id, n1);
    allNodes.set(n2.id, n2);
    const result = validateNode(n1, allNodes);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === "EV-012")).toBe(true);
  });

  it("fails with duplicate labels", () => {
    const allNodes = new Map<UUID, Node>();
    const node = makeNode({ labels: ["A", "A"] });
    allNodes.set(node.id, node);
    const result = validateNode(node, allNodes);
    expect(result.valid).toBe(false);
  });
});

describe("validateEdge", () => {
  it("passes for valid edge", () => {
    const n1 = makeNode();
    const n2 = makeNode();
    const allNodes = new Map<UUID, Node>();
    allNodes.set(n1.id, n1);
    allNodes.set(n2.id, n2);
    const edge = makeEdge(n1.id, n2.id);
    const allEdges = new Map<UUID, Edge>();
    allEdges.set(edge.id, edge);
    expect(validateEdge(edge, allNodes, allEdges).valid).toBe(true);
  });

  it("fails with missing source node", () => {
    const n2 = makeNode();
    const allNodes = new Map<UUID, Node>();
    allNodes.set(n2.id, n2);
    const edge = makeEdge(createUUID(), n2.id);
    const allEdges = new Map<UUID, Edge>();
    allEdges.set(edge.id, edge);
    const result = validateEdge(edge, allNodes, allEdges);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === "EV-103")).toBe(true);
  });

  it("fails with self-loop when disabled", () => {
    const n1 = makeNode();
    const allNodes = new Map<UUID, Node>();
    allNodes.set(n1.id, n1);
    const edge = makeEdge(n1.id, n1.id);
    const allEdges = new Map<UUID, Edge>();
    allEdges.set(edge.id, edge);
    const result = validateEdge(edge, allNodes, allEdges, { allowSelfLoops: false });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === "EV-106")).toBe(true);
  });

  it("passes with self-loop when enabled", () => {
    const n1 = makeNode();
    const allNodes = new Map<UUID, Node>();
    allNodes.set(n1.id, n1);
    const edge = makeEdge(n1.id, n1.id);
    const allEdges = new Map<UUID, Edge>();
    allEdges.set(edge.id, edge);
    expect(validateEdge(edge, allNodes, allEdges, { allowSelfLoops: true }).valid).toBe(true);
  });
});

describe("validateTransaction", () => {
  it("passes for valid transaction", () => {
    expect(validateTransaction(makeTransaction(), []).valid).toBe(true);
  });

  it("fails with invalid status", () => {
    const result = validateTransaction(makeTransaction({ status: "Invalid" as unknown as TransactionStatus }), []);
    expect(result.valid).toBe(false);
  });
});

describe("validateTraversalParams", () => {
  it("passes for valid params", () => {
    expect(validateTraversalParams([createUUID()], "outgoing", 3).valid).toBe(true);
  });

  it("fails with empty seeds", () => {
    expect(validateTraversalParams([], "outgoing", 3).valid).toBe(false);
  });

  it("fails with invalid direction", () => {
    expect(validateTraversalParams([createUUID()], "up", 3).valid).toBe(false);
  });

  it("fails with negative maxDepth", () => {
    expect(validateTraversalParams([createUUID()], "outgoing", -1).valid).toBe(false);
  });
});

describe("validatePathParams", () => {
  it("passes for valid params", () => {
    expect(validatePathParams(createUUID(), createUUID(), "outgoing", 5, "shortest").valid).toBe(true);
  });

  it("fails with invalid mode", () => {
    expect(validatePathParams(createUUID(), createUUID(), "outgoing", 5, "invalid").valid).toBe(false);
  });
});

describe("validateConsistency", () => {
  it("passes for consistent graph", () => {
    const n1 = makeNode();
    const n2 = makeNode();
    const nodes = new Map<UUID, Node>();
    nodes.set(n1.id, n1);
    nodes.set(n2.id, n2);
    const edge = makeEdge(n1.id, n2.id);
    const edges = new Map<UUID, Edge>();
    edges.set(edge.id, edge);
    expect(validateConsistency(nodes, edges).valid).toBe(true);
  });

  it("fails with orphaned edge", () => {
    const n1 = makeNode();
    const nodes = new Map<UUID, Node>();
    nodes.set(n1.id, n1);
    const edge = makeEdge(n1.id, createUUID());
    const edges = new Map<UUID, Edge>();
    edges.set(edge.id, edge);
    const result = validateConsistency(nodes, edges);
    expect(result.valid).toBe(false);
  });

  it("fails with duplicate objectId across nodes", () => {
    const oid = createUUID();
    const n1 = makeNode({ id: createUUID(), objectId: oid });
    const n2 = makeNode({ id: createUUID(), objectId: oid });
    const nodes = new Map<UUID, Node>();
    nodes.set(n1.id, n1);
    nodes.set(n2.id, n2);
    const result = validateConsistency(nodes, new Map());
    expect(result.valid).toBe(false);
  });
});

describe("validateEvent", () => {
  it("passes for valid event", () => {
    const evt = {
      eventId: createUUID(),
      eventType: "NodeCreated",
      timestamp: new Date().toISOString(),
      graphId: createUUID(),
      payload: { nodeId: createUUID(), objectId: createUUID(), labels: [] as string[], properties: {} },
      metadata: {
        causationId: createUUID(),
        correlationId: createUUID(),
        version: 1,
        schemaVersion: "1.0",
        emittedAt: new Date().toISOString(),
        participantId: createUUID(),
      },
    } as unknown as GraphEvent;
    const result = validateEvent(evt);
    expect(result.valid).toBe(true);
  });

  it("fails with missing eventId", () => {
    const evt = {
      eventId: "",
      eventType: "NodeCreated",
      timestamp: new Date().toISOString(),
      graphId: createUUID(),
      payload: {},
      metadata: {
        causationId: createUUID(),
        correlationId: createUUID(),
        version: 1,
        schemaVersion: "1.0",
        emittedAt: new Date().toISOString(),
        participantId: createUUID(),
      },
    } as unknown as GraphEvent;
    const result = validateEvent(evt);
    expect(result.valid).toBe(false);
  });
});
