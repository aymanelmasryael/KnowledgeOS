import { describe, it, expect } from "vitest";
import { GRAPH_EVENT_TYPES, EVENT_DOMAINS, getEventDomain } from "./events.js";

describe("events", () => {
  it("has 19 event types", () => {
    expect(GRAPH_EVENT_TYPES.length).toBe(19);
  });

  it("has all lifecycle events", () => {
    expect(GRAPH_EVENT_TYPES).toContain("GraphInitialized");
    expect(GRAPH_EVENT_TYPES).toContain("GraphActivated");
    expect(GRAPH_EVENT_TYPES).toContain("GraphSuspended");
    expect(GRAPH_EVENT_TYPES).toContain("GraphShuttingDown");
    expect(GRAPH_EVENT_TYPES).toContain("GraphStopped");
    expect(GRAPH_EVENT_TYPES).toContain("GraphError");
  });

  it("has all node events", () => {
    expect(GRAPH_EVENT_TYPES).toContain("NodeCreated");
    expect(GRAPH_EVENT_TYPES).toContain("NodeUpdated");
    expect(GRAPH_EVENT_TYPES).toContain("NodeDeleted");
  });

  it("has all edge events", () => {
    expect(GRAPH_EVENT_TYPES).toContain("EdgeCreated");
    expect(GRAPH_EVENT_TYPES).toContain("EdgeUpdated");
    expect(GRAPH_EVENT_TYPES).toContain("EdgeDeleted");
  });

  it("has all label events", () => {
    expect(GRAPH_EVENT_TYPES).toContain("LabelAdded");
    expect(GRAPH_EVENT_TYPES).toContain("LabelRemoved");
  });

  it("has all transaction events", () => {
    expect(GRAPH_EVENT_TYPES).toContain("TransactionStarted");
    expect(GRAPH_EVENT_TYPES).toContain("TransactionCommitted");
    expect(GRAPH_EVENT_TYPES).toContain("TransactionRolledBack");
  });

  it("has all registration events", () => {
    expect(GRAPH_EVENT_TYPES).toContain("ParticipantRegistered");
    expect(GRAPH_EVENT_TYPES).toContain("ParticipantDeregistered");
  });

  describe("EVENT_DOMAINS", () => {
    it("has correct domain counts", () => {
      expect(EVENT_DOMAINS.lifecycle.length).toBe(6);
      expect(EVENT_DOMAINS.node.length).toBe(3);
      expect(EVENT_DOMAINS.edge.length).toBe(3);
      expect(EVENT_DOMAINS.label.length).toBe(2);
      expect(EVENT_DOMAINS.transaction.length).toBe(3);
      expect(EVENT_DOMAINS.registration.length).toBe(2);
    });
  });

  describe("getEventDomain", () => {
    it("returns correct domain for NodeCreated", () => {
      expect(getEventDomain("NodeCreated")).toBe("node");
    });

    it("returns correct domain for EdgeDeleted", () => {
      expect(getEventDomain("EdgeDeleted")).toBe("edge");
    });

    it("returns correct domain for TransactionCommitted", () => {
      expect(getEventDomain("TransactionCommitted")).toBe("transaction");
    });

    it("returns correct domain for ParticipantRegistered", () => {
      expect(getEventDomain("ParticipantRegistered")).toBe("registration");
    });

    it("returns undefined for unknown event type", () => {
      expect(getEventDomain("Unknown")).toBeUndefined();
    });
  });
});
