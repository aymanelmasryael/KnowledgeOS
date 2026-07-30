import { describe, it, expect } from "vitest";
import {
  ALL_OPERATIONS,
  OPERATIONS_BY_GROUP,
  OPERATIONS_BY_ID,
  getOperation,
  getOperationsByGroup,
  getDeprecatedOperations,
  getExperimentalOperations,
  KNOWLEDGE_CREATE,
  KNOWLEDGE_GET,
  KNOWLEDGE_UPDATE,
  KNOWLEDGE_DELETE,
  KNOWLEDGE_LIST,
  KNOWLEDGE_EXISTS,
  KNOWLEDGE_BULK_CREATE,
  KNOWLEDGE_SEARCH_BY_PROPERTIES,
  GRAPH_GET_NODE,
  GRAPH_ADD_NODE,
  GRAPH_ADD_EDGE,
  GRAPH_DELETE_NODE,
  GRAPH_TRAVERSE,
  GRAPH_GET_NEIGHBORS,
  GRAPH_FIND_PATH,
  SEARCH_QUERY,
  SEARCH_SUGGEST,
  SEARCH_INDEX_BUILD,
  SEARCH_INDEX_CLEAR,
  EVENT_EMIT,
  EVENT_SUBSCRIBE,
  EVENT_UNSUBSCRIBE,
  EVENT_LIST_TYPES,
  EVENT_HISTORY,
  SYSTEM_SHUTDOWN,
} from "../src/operations.js";

describe("operations", () => {
  describe("ALL_OPERATIONS", () => {
    it("has 27 operations", () => {
      expect(ALL_OPERATIONS.length).toBe(27);
    });

    it("each operation has required fields", () => {
      for (const op of ALL_OPERATIONS) {
        expect(op.id).toBeTruthy();
        expect(op.name).toBeTruthy();
        expect(op.category).toBeTruthy();
        expect(op.kind).toBeTruthy();
        expect(op.version).toBeTruthy();
        expect(["query", "mutation", "command", "event", "subscription", "streaming"]).toContain(op.kind);
        expect(["knowledge", "graph", "search", "event", "domain", "system"]).toContain(op.category);
      }
    });
  });

  describe("OPERATIONS_BY_GROUP", () => {
    it("has 6 groups", () => {
      expect(OPERATIONS_BY_GROUP.size).toBe(6);
    });

    it("knowledge group has 8 operations", () => {
      expect(OPERATIONS_BY_GROUP.get("knowledge")?.length).toBe(8);
    });

    it("graph group has 7 operations", () => {
      expect(OPERATIONS_BY_GROUP.get("graph")?.length).toBe(7);
    });

    it("search group has 4 operations", () => {
      expect(OPERATIONS_BY_GROUP.get("search")?.length).toBe(4);
    });

    it("event group has 5 operations", () => {
      expect(OPERATIONS_BY_GROUP.get("event")?.length).toBe(5);
    });

    it("domain group has 1 operation", () => {
      expect(OPERATIONS_BY_GROUP.get("domain")?.length).toBe(1);
    });

    it("system group has 2 operations", () => {
      expect(OPERATIONS_BY_GROUP.get("system")?.length).toBe(2);
    });
  });

  describe("OPERATIONS_BY_ID", () => {
    it("maps all 27 operations", () => {
      expect(OPERATIONS_BY_ID.size).toBe(27);
    });

    it("maps KNOWLEDGE_CREATE correctly", () => {
      expect(OPERATIONS_BY_ID.get("knowledge.create")).toBe(KNOWLEDGE_CREATE);
    });
  });

  describe("getOperation", () => {
    it("returns operation for known id", () => {
      const op = getOperation("knowledge.create");
      expect(op).toBeDefined();
      expect(op?.id).toBe("knowledge.create");
    });

    it("returns undefined for unknown id", () => {
      expect(getOperation("unknown.op")).toBeUndefined();
    });
  });

  describe("getOperationsByGroup", () => {
    it("returns operations for known group", () => {
      const ops = getOperationsByGroup("knowledge");
      expect(ops.length).toBe(8);
    });

    it("returns empty array for unknown group", () => {
      expect(getOperationsByGroup("unknown")).toEqual([]);
    });
  });

  describe("getDeprecatedOperations", () => {
    it("returns empty initially (no deprecated ops)", () => {
      expect(getDeprecatedOperations().length).toBe(0);
    });
  });

  describe("getExperimentalOperations", () => {
    it("returns system.shutdown", () => {
      const ops = getExperimentalOperations();
      expect(ops.length).toBe(1);
      expect(ops[0]?.id).toBe("system.shutdown");
    });
  });

  describe("individual operation exports", () => {
    it("KNOWLEDGE operations have correct properties", () => {
      expect(KNOWLEDGE_CREATE.kind).toBe("mutation");
      expect(KNOWLEDGE_GET.kind).toBe("query");
      expect(KNOWLEDGE_UPDATE.kind).toBe("mutation");
      expect(KNOWLEDGE_DELETE.kind).toBe("mutation");
      expect(KNOWLEDGE_LIST.kind).toBe("query");
      expect(KNOWLEDGE_EXISTS.kind).toBe("query");
      expect(KNOWLEDGE_BULK_CREATE.kind).toBe("command");
      expect(KNOWLEDGE_SEARCH_BY_PROPERTIES.kind).toBe("query");
    });

    it("GRAPH operations have correct properties", () => {
      expect(GRAPH_GET_NODE.kind).toBe("query");
      expect(GRAPH_ADD_NODE.kind).toBe("mutation");
      expect(GRAPH_ADD_EDGE.kind).toBe("mutation");
      expect(GRAPH_DELETE_NODE.kind).toBe("mutation");
      expect(GRAPH_TRAVERSE.kind).toBe("query");
      expect(GRAPH_GET_NEIGHBORS.kind).toBe("query");
      expect(GRAPH_FIND_PATH.kind).toBe("query");
    });

    it("SEARCH operations have correct properties", () => {
      expect(SEARCH_QUERY.kind).toBe("query");
      expect(SEARCH_SUGGEST.kind).toBe("query");
      expect(SEARCH_INDEX_BUILD.kind).toBe("command");
      expect(SEARCH_INDEX_CLEAR.kind).toBe("command");
    });

    it("EVENT operations have correct properties", () => {
      expect(EVENT_EMIT.kind).toBe("mutation");
      expect(EVENT_SUBSCRIBE.kind).toBe("subscription");
      expect(EVENT_UNSUBSCRIBE.kind).toBe("command");
      expect(EVENT_LIST_TYPES.kind).toBe("query");
      expect(EVENT_HISTORY.kind).toBe("query");
    });

    it("idempotent operations are marked correctly", () => {
      expect(KNOWLEDGE_GET.idempotent).toBe(true);
      expect(KNOWLEDGE_DELETE.idempotent).toBe(true);
      expect(KNOWLEDGE_CREATE.idempotent).toBe(false);
      expect(SYSTEM_SHUTDOWN.idempotent).toBe(true);
    });
  });
});
