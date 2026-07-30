import { describe, it, expect } from "vitest";
import {
  validateFormat,
  validateSnapshot,
  validateSerialization,
  validateRecovery,
  validatePipeline,
  validateAll,
} from "./validation.js";
import type { PersistenceSnapshot } from "./types.js";

function makeSnapshot(): PersistenceSnapshot {
  return {
    formatVersion: "1.0.0",
    graph: {
      id: "00000000-0000-4000-8000-000000000001",
      name: "Test Graph",
      description: null,
      version: "1.0.0",
      properties: {},
      configuration: { allowSelfLoops: false },
      metadata: {
        createdAt: "2025-01-01T00:00:00.000Z",
        createdBy: "00000000-0000-4000-8000-000000000002",
        modifiedAt: "2025-01-01T00:00:00.000Z",
        modifiedBy: "00000000-0000-4000-8000-000000000002",
        version: 0,
        revision: null,
      },
    },
    nodes: [],
    edges: [],
    participants: [],
    counters: { nodeCount: 0, edgeCount: 0 },
  };
}

describe("validateFormat", () => {
  it("should reject non-object data", () => {
    const result = validateFormat(null);
    expect(result.status).toBe("Invalid");
    expect(result.violations.some((v) => v.ruleId === "FV-001")).toBe(true);
  });

  it("should reject missing formatVersion", () => {
    const result = validateFormat({ graph: {}, nodes: [], edges: [], counters: {}, participants: [] });
    expect(result.status).toBe("Invalid");
    expect(result.violations.some((v) => v.ruleId === "FV-001")).toBe(true);
  });

  it("should reject invalid semver formatVersion", () => {
    const result = validateFormat({ formatVersion: "abc", graph: {}, nodes: [], edges: [], counters: {}, participants: [] });
    expect(result.status).toBe("Invalid");
    expect(result.violations.some((v) => v.ruleId === "FV-002")).toBe(true);
  });

  it("should reject MAJOR version mismatch", () => {
    const result = validateFormat({ formatVersion: "2.0.0", graph: {}, nodes: [], edges: [], counters: {}, participants: [] });
    expect(result.status).toBe("Invalid");
    expect(result.violations.some((v) => v.ruleId === "FV-003")).toBe(true);
  });

  it("should pass valid format", () => {
    const result = validateFormat(makeSnapshot());
    expect(result.status).toBe("Valid");
  });
});

describe("validateSnapshot", () => {
  it("should pass valid empty snapshot", () => {
    const result = validateSnapshot(makeSnapshot());
    expect(result.status).toBe("Valid");
  });

  it("should reject duplicate node IDs (SaV-002)", () => {
    const snap = makeSnapshot();
    const dupId = "00000000-0000-4000-8000-000000000003";
    const meta = { createdAt: "2025-01-01T00:00:00.000Z", createdBy: "00000000-0000-4000-8000-000000000002", modifiedAt: "2025-01-01T00:00:00.000Z", modifiedBy: "00000000-0000-4000-8000-000000000002", version: 0, revision: null };
    const snapWithDupes = {
      ...snap,
      nodes: [
        { id: dupId, objectId: "00000000-0000-4000-8000-000000000010", labels: [], properties: {}, metadata: meta },
        { id: dupId, objectId: "00000000-0000-4000-8000-000000000011", labels: [], properties: {}, metadata: meta },
      ],
    };
    const result = validateSnapshot(snapWithDupes);
    expect(result.violations.some((v) => v.ruleId === "SaV-002")).toBe(true);
  });

  it("should reject orphaned edges (SaV-004)", () => {
    const snap = makeSnapshot();
    const nodeMeta = { createdAt: "2025-01-01T00:00:00.000Z", createdBy: "00000000-0000-4000-8000-000000000002", modifiedAt: "2025-01-01T00:00:00.000Z", modifiedBy: "00000000-0000-4000-8000-000000000002", version: 0, revision: null };
    const snapWithOrphan = {
      ...snap,
      nodes: [
        { id: "00000000-0000-4000-8000-000000000003", objectId: "00000000-0000-4000-8000-000000000010", labels: [], properties: {}, metadata: nodeMeta },
      ],
      edges: [
        {
          id: "00000000-0000-4000-8000-000000000020",
          sourceId: "00000000-0000-4000-8000-000000000003",
          targetId: "00000000-0000-4000-8000-000000000099",
          type: "CONNECTS_TO",
          labels: [],
          properties: {},
          metadata: nodeMeta,
        },
      ],
    };
    const result = validateSnapshot(snapWithOrphan);
    expect(result.violations.some((v) => v.ruleId === "SaV-004")).toBe(true);
  });

  it("should reject nodeCount mismatch (SaV-005)", () => {
    const snap = makeSnapshot();
    const nodeMeta = { createdAt: "2025-01-01T00:00:00.000Z", createdBy: "00000000-0000-4000-8000-000000000002", modifiedAt: "2025-01-01T00:00:00.000Z", modifiedBy: "00000000-0000-4000-8000-000000000002", version: 0, revision: null };
    const snapWrongCount = {
      ...snap,
      nodes: [
        { id: "00000000-0000-4000-8000-000000000003", objectId: "00000000-0000-4000-8000-000000000010", labels: [], properties: {}, metadata: nodeMeta },
      ],
      counters: { nodeCount: 5, edgeCount: 0 },
    };
    const result = validateSnapshot(snapWrongCount);
    expect(result.violations.some((v) => v.ruleId === "SaV-005")).toBe(true);
  });

  it("should reject invalid participant status (SaV-010)", () => {
    const snap = makeSnapshot();
    // Create snapshot with intentionally invalid participant status for testing
    const raw = JSON.parse(JSON.stringify(snap));
    raw.participants = [
      { id: "00000000-0000-4000-8000-000000000030", status: "Unknown", registeredAt: "2025-01-01T00:00:00.000Z", activatedAt: null, metadata: null },
    ];
    const result = validateSnapshot(raw as PersistenceSnapshot);
    expect(result.violations.some((v) => v.ruleId === "SaV-010")).toBe(true);
  });
});

describe("validateSerialization", () => {
  it("should pass when snapshot matches itself", () => {
    const snap = makeSnapshot();
    const result = validateSerialization(snap, snap);
    expect(result.status).toBe("Valid");
  });

  it("should fail when snapshot differs from serialized form", () => {
    const snap = makeSnapshot();
    const different = { ...snap, formatVersion: "2.0.0" };
    const result = validateSerialization(snap, different);
    expect(result.status).toBe("Invalid");
  });
});

describe("validateRecovery", () => {
  it("should pass when recovery data matches", () => {
    const snap = makeSnapshot();
    const result = validateRecovery(snap, snap);
    expect(result.status).toBe("Valid");
  });

  it("should fail on format validation errors", () => {
    const snap = makeSnapshot();
    const result = validateRecovery(snap, null);
    expect(result.status).toBe("Invalid");
  });
});

describe("validatePipeline", () => {
  it("should pass when all stages complete", () => {
    const stages = [
      { name: "serialize", completed: true },
      { name: "write", completed: true },
    ];
    const result = validatePipeline(stages);
    expect(result.status).toBe("Valid");
  });

  it("should fail when stages incomplete (PlV-003, PlV-005)", () => {
    const stages = [
      { name: "serialize", completed: true },
      { name: "write", completed: false },
    ];
    const result = validatePipeline(stages);
    expect(result.status).toBe("Invalid");
    expect(result.violations.some((v) => v.ruleId === "PlV-005")).toBe(true);
  });

  it("should fail when none completed", () => {
    const stages = [
      { name: "serialize", completed: false },
      { name: "write", completed: false },
    ];
    const result = validatePipeline(stages);
    expect(result.status).toBe("Invalid");
  });
});

describe("validateAll", () => {
  it("should pass valid snapshot", () => {
    const result = validateAll(makeSnapshot());
    expect(result.status).toBe("Valid");
  });

  it("should fail on invalid data", () => {
    const result = validateAll(null);
    expect(result.status).toBe("Invalid");
  });
});
