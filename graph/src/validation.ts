/**
 * Knowledge Graph Validation Rules
 *
 * Comprehensive validation across 5 layers: Structural, Entity,
 * Transaction, Query, and Event validation.
 *
 * @see specs/Knowledge-Graph-Validation-Specification.md
 */

import type { UUID } from "./types.js";
import type { Edge, Graph, Node, Transaction, TransactionStatus } from "./types.js";
import type { GraphEvent } from "./events.js";

// ─── Validation Result Types ─────────────────────────────────

export type ValidationSeverity = "violation" | "critical_warning" | "warning";

export interface ValidationError {
  readonly code: string;
  readonly message: string;
  readonly severity: ValidationSeverity;
  readonly context?: Record<string, unknown>;
}

export interface ValidationResult {
  readonly valid: boolean;
  readonly errors: ValidationError[];
  readonly warnings: ValidationError[];
}

function ok(): ValidationResult {
  return { valid: true, errors: [], warnings: [] };
}

function fail(errors: ValidationError[]): ValidationResult {
  return {
    valid: false,
    errors: errors.filter((e) => e.severity === "violation"),
    warnings: errors.filter((e) => e.severity !== "violation"),
  };
}

function merge(a: ValidationResult, b: ValidationResult): ValidationResult {
  const allErrors = [...a.errors, ...b.errors];
  const allWarnings = [...a.warnings, ...b.warnings];
  return {
    valid: a.valid && b.valid,
    errors: allErrors,
    warnings: allWarnings,
  };
}

// ─── Structural Validation (SV) ──────────────────────────────

export function validateGraphStructure(graph: Graph): ValidationResult {
  const errors: ValidationError[] = [];

  if (!graph.id || typeof graph.id !== "string" || graph.id.length === 0) {
    errors.push({ code: "SV-001", message: "Graph ID is missing or empty", severity: "violation" });
  }
  if (!graph.name || typeof graph.name !== "string" || graph.name.length === 0) {
    errors.push({ code: "SV-002", message: "Graph name is missing or empty", severity: "violation" });
  }
  if (graph.version === null || graph.version === undefined) {
    errors.push({ code: "SV-003", message: "Graph version is missing", severity: "violation" });
  }
  if (graph.configuration === null || graph.configuration === undefined) {
    errors.push({ code: "SV-004", message: "Graph configuration is missing", severity: "violation" });
  }
  if (typeof graph.nodeCount !== "number" || graph.nodeCount < 0) {
    errors.push({ code: "SV-005", message: "Graph nodeCount must be a non-negative number", severity: "violation" });
  }
  if (typeof graph.edgeCount !== "number" || graph.edgeCount < 0) {
    errors.push({ code: "SV-006", message: "Graph edgeCount must be a non-negative number", severity: "violation" });
  }
  if (graph.nodeCount !== undefined && graph.edgeCount !== undefined && graph.edgeCount > graph.nodeCount * graph.nodeCount) {
    errors.push({ code: "SV-007", message: "Graph edgeCount exceeds maximum possible edges", severity: "critical_warning" });
  }

  return errors.length === 0 ? ok() : fail(errors);
}

// ─── Node Validation (EV-N) ─────────────────────────────────

export function validateNode(
  node: Node,
  allNodes: Map<UUID, Node>,
): ValidationResult {
  const errors: ValidationError[] = [];

  if (!node.id || typeof node.id !== "string" || node.id.length === 0) {
    errors.push({ code: "EV-001", message: "Node ID is missing or empty", severity: "violation" });
  }
  if (!node.objectId || typeof node.objectId !== "string" || node.objectId.length === 0) {
    errors.push({ code: "EV-002", message: "Node objectId is missing or empty", severity: "violation" });
  }
  if (!Array.isArray(node.labels)) {
    errors.push({ code: "EV-003", message: "Node labels must be an array", severity: "violation" });
  } else {
    for (const label of node.labels) {
      if (typeof label !== "string" || label.length === 0) {
        errors.push({ code: "EV-004", message: "Node label must be a non-empty string", severity: "violation" });
      }
      if (label !== label.trim()) {
        errors.push({ code: "EV-005", message: `Node label "${label}" has leading/trailing whitespace`, severity: "critical_warning" });
      }
    }
    const uniqueLabels = new Set(node.labels);
    if (uniqueLabels.size !== node.labels.length) {
      errors.push({ code: "EV-006", message: "Node has duplicate labels", severity: "violation" });
    }
  }
  if (typeof node.properties !== "object" || node.properties === null) {
    errors.push({ code: "EV-007", message: "Node properties must be a non-null object", severity: "violation" });
  }
  if (node.metadata === null || node.metadata === undefined) {
    errors.push({ code: "EV-008", message: "Node metadata is missing", severity: "violation" });
  } else {
    if (!node.metadata.createdAt) {
      errors.push({ code: "EV-009", message: "Node metadata.createdAt is missing", severity: "violation" });
    }
    if (!node.metadata.modifiedAt) {
      errors.push({ code: "EV-010", message: "Node metadata.modifiedAt is missing", severity: "violation" });
    }
    if (typeof node.metadata.version !== "number" || node.metadata.version < 1) {
      errors.push({ code: "EV-011", message: "Node metadata.version must be >= 1", severity: "violation" });
    }
  }

  // EV-012: objectId uniqueness
  if (node.objectId) {
    for (const [otherId, otherNode] of allNodes) {
      if (otherId !== node.id && otherNode.objectId === node.objectId) {
        errors.push({ code: "EV-012", message: `Duplicate objectId "${node.objectId}" on nodes "${node.id}" and "${otherId}"`, severity: "violation" });
        break;
      }
    }
  }

  return errors.length === 0 ? ok() : fail(errors);
}

// ─── Edge Validation (EV-E) ─────────────────────────────────

export function validateEdge(
  edge: Edge,
  allNodes: Map<UUID, Node>,
  allEdges: Map<UUID, Edge>,
  graphConfig?: { allowSelfLoops: boolean },
): ValidationResult {
  const errors: ValidationError[] = [];

  if (!edge.id || typeof edge.id !== "string" || edge.id.length === 0) {
    errors.push({ code: "EV-101", message: "Edge ID is missing or empty", severity: "violation" });
  }
  if (!edge.sourceId || typeof edge.sourceId !== "string") {
    errors.push({ code: "EV-102", message: "Edge sourceId is missing", severity: "violation" });
  } else if (!allNodes.has(edge.sourceId)) {
    errors.push({ code: "EV-103", message: `Edge source node "${edge.sourceId}" not found`, severity: "violation" });
  }
  if (!edge.targetId || typeof edge.targetId !== "string") {
    errors.push({ code: "EV-104", message: "Edge targetId is missing", severity: "violation" });
  } else if (!allNodes.has(edge.targetId)) {
    errors.push({ code: "EV-105", message: `Edge target node "${edge.targetId}" not found`, severity: "violation" });
  }
  if (edge.sourceId && edge.targetId && edge.sourceId === edge.targetId && graphConfig !== undefined && !graphConfig.allowSelfLoops) {
    errors.push({ code: "EV-106", message: `Edge "${edge.id}" is a self-loop but self-loops are disabled`, severity: "violation" });
  }
  if (!edge.type || typeof edge.type !== "string" || edge.type.length === 0) {
    errors.push({ code: "EV-107", message: "Edge type is missing or empty", severity: "violation" });
  }
  if (!Array.isArray(edge.labels)) {
    errors.push({ code: "EV-108", message: "Edge labels must be an array", severity: "violation" });
  }
  if (typeof edge.properties !== "object" || edge.properties === null) {
    errors.push({ code: "EV-109", message: "Edge properties must be a non-null object", severity: "violation" });
  }
  if (edge.metadata === null || edge.metadata === undefined) {
    errors.push({ code: "EV-110", message: "Edge metadata is missing", severity: "violation" });
  } else {
    if (!edge.metadata.createdAt) {
      errors.push({ code: "EV-111", message: "Edge metadata.createdAt is missing", severity: "violation" });
    }
    if (typeof edge.metadata.version !== "number" || edge.metadata.version < 1) {
      errors.push({ code: "EV-112", message: "Edge metadata.version must be >= 1", severity: "violation" });
    }
  }

  // EV-113: Duplicate edge check
  if (edge.sourceId && edge.targetId && edge.type) {
    for (const [otherId, otherEdge] of allEdges) {
      if (otherId !== edge.id &&
          otherEdge.sourceId === edge.sourceId &&
          otherEdge.targetId === edge.targetId &&
          otherEdge.type === edge.type) {
        errors.push({ code: "EV-113", message: `Duplicate edge "${edge.id}" and "${otherId}" (same source, target, type)`, severity: "critical_warning" });
        break;
      }
    }
  }

  return errors.length === 0 ? ok() : fail(errors);
}

// ─── Transaction Validation (TV) ─────────────────────────────

export function validateTransaction(
  tx: Transaction,
  allTransactions: Transaction[],
): ValidationResult {
  const errors: ValidationError[] = [];

  if (!tx.id || typeof tx.id !== "string" || tx.id.length === 0) {
    errors.push({ code: "TV-001", message: "Transaction ID is missing", severity: "violation" });
  }
  if (!tx.startedAt) {
    errors.push({ code: "TV-002", message: "Transaction startedAt is missing", severity: "violation" });
  }
  const validStatuses: TransactionStatus[] = ["Inactive", "Open", "Committing", "Committed", "RollingBack", "RolledBack"];
  if (!validStatuses.includes(tx.status)) {
    errors.push({ code: "TV-003", message: `Invalid transaction status "${tx.status}"`, severity: "violation" });
  }
  if (tx.status === "Open") {
    const otherOpen = allTransactions.filter((t) => t.status === "Open" && t.id !== tx.id);
    if (otherOpen.length > 0) {
      errors.push({ code: "TV-004", message: "Multiple concurrent transactions are open", severity: "violation" });
    }
  }

  return errors.length === 0 ? ok() : fail(errors);
}

// ─── Query Validation (QV) ───────────────────────────────────

export function validateTraversalParams(
  seeds: UUID[],
  direction: string,
  maxDepth: number,
  maxResults?: number,
): ValidationResult {
  const errors: ValidationError[] = [];

  if (!Array.isArray(seeds) || seeds.length === 0) {
    errors.push({ code: "QV-001", message: "Traversal seeds must be a non-empty array", severity: "violation" });
  }
  const validDirections = ["outgoing", "incoming", "both"];
  if (!validDirections.includes(direction)) {
    errors.push({ code: "QV-002", message: `Invalid direction "${direction}"`, severity: "violation" });
  }
  if (typeof maxDepth !== "number" || maxDepth < 0) {
    errors.push({ code: "QV-003", message: "maxDepth must be a non-negative number", severity: "violation" });
  }
  if (maxDepth > 100) {
    errors.push({ code: "QV-004", message: "maxDepth exceeds maximum allowed (100)", severity: "critical_warning" });
  }
  if (maxResults !== undefined && (typeof maxResults !== "number" || maxResults < 1)) {
    errors.push({ code: "QV-005", message: "maxResults must be a positive number", severity: "violation" });
  }

  return errors.length === 0 ? ok() : fail(errors);
}

export function validatePathParams(
  source: UUID,
  target: UUID,
  direction: string,
  maxDepth: number,
  mode: string,
): ValidationResult {
  const errors: ValidationError[] = [];

  if (!source || source.length === 0) {
    errors.push({ code: "QV-101", message: "Path source is required", severity: "violation" });
  }
  if (!target || target.length === 0) {
    errors.push({ code: "QV-102", message: "Path target is required", severity: "violation" });
  }
  const validDirections = ["outgoing", "incoming", "both"];
  if (!validDirections.includes(direction)) {
    errors.push({ code: "QV-103", message: `Invalid direction "${direction}"`, severity: "violation" });
  }
  if (typeof maxDepth !== "number" || maxDepth < 1) {
    errors.push({ code: "QV-104", message: "maxDepth must be >= 1", severity: "violation" });
  }
  const validModes = ["shortest", "all", "first", "exists"];
  if (!validModes.includes(mode)) {
    errors.push({ code: "QV-105", message: `Invalid path mode "${mode}"`, severity: "violation" });
  }

  return errors.length === 0 ? ok() : fail(errors);
}

// ─── Event Validation (VEV) ──────────────────────────────────

export function validateEvent(event: GraphEvent): ValidationResult {
  const errors: ValidationError[] = [];

  if (!event.eventId || event.eventId.length === 0) {
    errors.push({ code: "VEV-001", message: "Event eventId is missing", severity: "violation" });
  }
  if (!event.eventType || event.eventType.length === 0) {
    errors.push({ code: "VEV-002", message: "Event eventType is missing", severity: "violation" });
  }
  if (!event.timestamp) {
    errors.push({ code: "VEV-003", message: "Event timestamp is missing", severity: "violation" });
  }
  if (!event.graphId || event.graphId.length === 0) {
    errors.push({ code: "VEV-004", message: "Event graphId is missing", severity: "violation" });
  }
  if (event.payload === null || event.payload === undefined) {
    errors.push({ code: "VEV-005", message: "Event payload is missing", severity: "violation" });
  }
  if (event.metadata === null || event.metadata === undefined) {
    errors.push({ code: "VEV-006", message: "Event metadata is missing", severity: "violation" });
  } else {
    if (!event.metadata.causationId || event.metadata.causationId.length === 0) {
      errors.push({ code: "VEV-007", message: "Event metadata.causationId is missing", severity: "violation" });
    }
    if (!event.metadata.correlationId || event.metadata.correlationId.length === 0) {
      errors.push({ code: "VEV-008", message: "Event metadata.correlationId is missing", severity: "violation" });
    }
    if (typeof event.metadata.version !== "number") {
      errors.push({ code: "VEV-009", message: "Event metadata.version must be a number", severity: "violation" });
    }
    if (!event.metadata.schemaVersion || event.metadata.schemaVersion.length === 0) {
      errors.push({ code: "VEV-010", message: "Event metadata.schemaVersion is missing", severity: "violation" });
    }
  }

  return errors.length === 0 ? ok() : fail(errors);
}

// ─── Consistency Validation (CV) ─────────────────────────────

export function validateConsistency(
  nodes: Map<UUID, Node>,
  edges: Map<UUID, Edge>,
  graphConfig?: { allowSelfLoops: boolean },
): ValidationResult {
  const errors: ValidationError[] = [];

  for (const edge of edges.values()) {
    if (!nodes.has(edge.sourceId)) {
      errors.push({ code: "CV-001", message: `Edge "${edge.id}" references missing source node "${edge.sourceId}"`, severity: "violation" });
    }
    if (!nodes.has(edge.targetId)) {
      errors.push({ code: "CV-002", message: `Edge "${edge.id}" references missing target node "${edge.targetId}"`, severity: "violation" });
    }
    if (graphConfig !== undefined && !graphConfig.allowSelfLoops && edge.sourceId === edge.targetId) {
      errors.push({ code: "CV-003", message: `Edge "${edge.id}" is a self-loop but self-loops are disabled`, severity: "violation" });
    }
  }

  const objectIds = new Map<UUID, UUID>();
  for (const node of nodes.values()) {
    const existing = objectIds.get(node.objectId);
    if (existing !== undefined && existing !== node.id) {
      errors.push({ code: "CV-004", message: `Duplicate objectId "${node.objectId}" on nodes "${existing}" and "${node.id}"`, severity: "violation" });
    }
    objectIds.set(node.objectId, node.id);
  }

  return errors.length === 0 ? ok() : fail(errors);
}

// ─── Full Validation Runner ──────────────────────────────────

export function validateAll(
  graph: Graph,
  nodes: Map<UUID, Node>,
  edges: Map<UUID, Edge>,
  transactions: Transaction[],
  events: GraphEvent[],
): ValidationResult {
  let result = ok();

  result = merge(result, validateGraphStructure(graph));

  for (const node of nodes.values()) {
    result = merge(result, validateNode(node, nodes));
  }

  for (const edge of edges.values()) {
    result = merge(result, validateEdge(edge, nodes, edges, graph.configuration));
  }

  for (const tx of transactions) {
    result = merge(result, validateTransaction(tx, transactions));
  }

  result = merge(result, validateConsistency(nodes, edges, graph.configuration));

  for (const event of events) {
    result = merge(result, validateEvent(event));
  }

  return result;
}
