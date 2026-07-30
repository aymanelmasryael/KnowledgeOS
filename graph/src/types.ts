/**
 * Knowledge Graph Data Model Types
 *
 * Canonical types for the Knowledge Graph structural model.
 * Aligned with Knowledge Graph Data Model Specification (Document 7.2).
 *
 * @see specs/Knowledge-Graph-Data-Model-Specification.md
 */

// ─── Identity ────────────────────────────────────────────────

/** UUID v4 — lowercase hyphenated (RFC 4122) */
export type UUID = string;

/** Generate a UUID v4 */
export function createUUID(): UUID {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/** ISO 8601 UTC timestamp */
export type ISOTimestamp = string;

// ─── Label ───────────────────────────────────────────────────

/** Label — case-sensitive string classification tag */
export type Label = string;

// ─── Metadata ────────────────────────────────────────────────

/**
 * Metadata is system-level information attached to every graph entity.
 * Not user-editable through the Graph API.
 *
 * @see Document 7.2 §7
 */
export interface Metadata {
  readonly createdAt: ISOTimestamp;
  readonly createdBy: UUID;
  readonly modifiedAt: ISOTimestamp;
  readonly modifiedBy: UUID;
  readonly version: number;
  readonly revision: string | null;
}

// ─── Graph Entity ────────────────────────────────────────────

/**
 * A Graph is the top-level container for all knowledge relationships.
 * Directed, attributed, multi-graph structure.
 *
 * @see Document 7.2 §2
 */
export interface Graph {
  readonly id: UUID;
  readonly name: string;
  readonly description: string | null;
  readonly version: string;
  readonly properties: Record<string, unknown>;
  readonly configuration: GraphConfiguration;
  readonly metadata: Metadata;
  /** Snapshot of current node and edge counts */
  readonly nodeCount: number;
  readonly edgeCount: number;
}

/**
 * Graph-level configuration.
 *
 * @see Document 7.2 §9.5
 */
export interface GraphConfiguration {
  readonly allowSelfLoops: boolean;
}

// ─── Node Entity ─────────────────────────────────────────────

/**
 * A Node is a graph-level reference to a single Knowledge Object,
 * carrying graph-specific properties.
 *
 * @see Document 7.2 §3
 */
export interface Node {
  readonly id: UUID;
  readonly objectId: UUID;
  readonly labels: Label[];
  readonly properties: Record<string, unknown>;
  readonly metadata: Metadata;
}

// ─── Edge Entity ─────────────────────────────────────────────

/**
 * An Edge is a first-class, directed, typed relationship between two Nodes.
 *
 * @see Document 7.2 §4
 */
export interface Edge {
  readonly id: UUID;
  readonly sourceId: UUID;
  readonly targetId: UUID;
  readonly type: Label;
  readonly labels: Label[];
  readonly properties: Record<string, unknown>;
  readonly metadata: Metadata;
}

// ─── Participant ─────────────────────────────────────────────

/**
 * A participant is any Domain, Engine, or service that performs graph operations.
 *
 * @see Document 7.3 §5
 */
export type ParticipantStatus = "Registered" | "Active" | "Deregistered";

export interface Participant {
  readonly id: UUID;
  readonly status: ParticipantStatus;
  readonly registeredAt: ISOTimestamp;
  readonly metadata: Record<string, unknown> | null;
}

// ─── Transaction ─────────────────────────────────────────────

/**
 * A Transaction is an atomic unit of graph mutation.
 *
 * @see Document 7.3 §7
 */
export type TransactionStatus = "Inactive" | "Open" | "Committing" | "Committed" | "RollingBack" | "RolledBack";

export interface Transaction {
  readonly id: UUID;
  readonly status: TransactionStatus;
  readonly startedAt: ISOTimestamp;
}

// ─── Runtime Lifecycle ───────────────────────────────────────

/**
 * Graph lifecycle states.
 *
 * @see Document 7.3 §4
 */
export type GraphLifecycleState =
  | "Created"
  | "Initializing"
  | "Ready"
  | "Active"
  | "Suspended"
  | "ShuttingDown"
  | "Stopped"
  | "Error";

// ─── Direction ───────────────────────────────────────────────

export type Direction = "outgoing" | "incoming" | "both";

// ─── Mutation Types ──────────────────────────────────────────

export interface AddNodeParams {
  readonly objectId: UUID;
  readonly labels?: Label[];
  readonly properties?: Record<string, unknown>;
}

export interface AddEdgeParams {
  readonly sourceId: UUID;
  readonly targetId: UUID;
  readonly type: Label;
  readonly labels?: Label[];
  readonly properties?: Record<string, unknown>;
}

export interface UpdatePropertiesParams {
  readonly properties: Record<string, unknown>;
}

// ─── Query Types ─────────────────────────────────────────────

export type QueryType = "lookup" | "traversal" | "neighborhood" | "path" | "pattern";

export type PathDiscoveryMode = "shortest" | "all" | "first" | "exists";

export interface TraversalQuery {
  readonly type: "traversal";
  readonly seeds: UUID[];
  readonly direction: Direction;
  readonly maxDepth: number;
  readonly maxResults?: number;
}

export interface PathQuery {
  readonly type: "path";
  readonly source: UUID;
  readonly target: UUID;
  readonly direction: Direction;
  readonly maxDepth: number;
  readonly mode: PathDiscoveryMode;
}

export interface NeighborhoodQuery {
  readonly type: "neighborhood";
  readonly nodeId: UUID;
  readonly direction: Direction;
  readonly depth?: number;
  readonly maxResults?: number;
}

export interface LookupQuery {
  readonly type: "lookup";
  readonly id: UUID;
}

export interface GraphPath {
  readonly nodes: UUID[];
  readonly edges: UUID[];
  readonly length: number;
}

export interface TraversalResult {
  readonly nodes: Node[];
  readonly edges: Edge[];
  readonly paths: GraphPath[];
}

export interface RuntimeState {
  readonly status: GraphLifecycleState;
  readonly nodeCount: number;
  readonly edgeCount: number;
  readonly graphVersion: number;
  readonly participantCount: number;
  readonly hasActiveTransaction: boolean;
}

export interface NeighborhoodResult {
  readonly nodes: Array<{ node: Node; distance: number }>;
  readonly edges: Edge[];
}

export interface PathResult {
  readonly paths: GraphPath[];
  readonly found: boolean;
}
