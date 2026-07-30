import { describe, it, expect } from "vitest";
import { getContract, getAllContracts, registerContract } from "../src/contracts.js";

describe("contracts", () => {
  describe("getContract", () => {
    it("returns contract for known operation", () => {
      const contract = getContract("knowledge.create");
      expect(contract).toBeDefined();
      expect(contract?.operationId).toBe("knowledge.create");
      expect(contract?.inputFields.length).toBeGreaterThan(0);
      expect(contract?.outputFields.length).toBeGreaterThan(0);
      expect(contract?.errors.length).toBeGreaterThan(0);
    });

    it("returns undefined for unknown operation", () => {
      expect(getContract("unknown.op")).toBeUndefined();
    });

    it("all 27 operations have contracts", () => {
      const operationIds = [
        "knowledge.create", "knowledge.get", "knowledge.update", "knowledge.delete",
        "knowledge.list", "knowledge.exists", "knowledge.bulk_create", "knowledge.search_by_properties",
        "graph.get_node", "graph.add_node", "graph.add_edge", "graph.delete_node",
        "graph.traverse", "graph.get_neighbors", "graph.find_path",
        "search.query", "search.suggest", "search.index_build", "search.index_clear",
        "event.emit", "event.subscribe", "event.unsubscribe", "event.list_types", "event.history",
        "domain.get",
        "system.status", "system.shutdown",
      ];
      for (const id of operationIds) {
        const contract = getContract(id);
        expect(contract).toBeDefined();
        expect(contract?.operationId).toBe(id);
      }
    });
  });

  describe("getAllContracts", () => {
    it("returns all contracts", () => {
      const contracts = getAllContracts();
      expect(contracts.length).toBeGreaterThanOrEqual(27);
    });
  });

  describe("registerContract", () => {
    it("registers a new contract", () => {
      registerContract({
        operationId: "test.register",
        inputFields: [{ name: "id", type: "string", required: true, description: "Test" }],
        outputFields: [{ name: "result", type: "boolean", required: true, description: "Result" }],
        errors: ["API-VAL-001"],
      });
      const contract = getContract("test.register");
      expect(contract).toBeDefined();
      expect(contract?.inputFields.length).toBe(1);
    });
  });

  describe("contract structure", () => {
    it("knowledge.create contract has correct fields", () => {
      const contract = getContract("knowledge.create");
      expect(contract?.inputFields.some((f) => f.name === "type")).toBe(true);
      expect(contract?.inputFields.some((f) => f.name === "labels")).toBe(true);
      expect(contract?.inputFields.some((f) => f.name === "properties")).toBe(true);
      expect(contract?.inputFields.some((f) => f.name === "graphId")).toBe(true);
    });

    it("knowledge.get contract has id field", () => {
      const contract = getContract("knowledge.get");
      expect(contract?.inputFields.some((f) => f.name === "id" && f.required)).toBe(true);
    });

    it("system.status has no input fields", () => {
      const contract = getContract("system.status");
      expect(contract?.inputFields.length).toBe(0);
    });

    it("system.shutdown has no input fields", () => {
      const contract = getContract("system.shutdown");
      expect(contract?.inputFields.length).toBe(0);
    });
  });
});
