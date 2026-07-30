/**
 * Knowledge Graph Public API
 *
 * Thin façade over the GraphRuntime providing the public surface
 * for all graph operations.
 *
 * @see specs/Knowledge-Graph-API-Specification.md
 */

import type {
  AddEdgeParams,
  AddNodeParams,
  Direction,
  Edge,
  Label,
  NeighborhoodQuery,
  NeighborhoodResult,
  Node,
  PathQuery,
  PathResult,
  RuntimeState,
  TraversalQuery,
  TraversalResult,
  UpdatePropertiesParams,
  UUID,
} from "./types.js";
import { GraphRuntime } from "./runtime.js";
import { GraphQueryEngine } from "./query.js";
import type { Filter } from "./query.js";
import type { GraphEvent } from "./events.js";
import { GraphError, graphError } from "./errors.js";

// ─── Operation Results ───────────────────────────────────────

export interface GraphResult<T> {
  readonly success: boolean;
  readonly data?: T;
  readonly error?: GraphError;
}

function success<T>(data: T): GraphResult<T> {
  return { success: true, data };
}

function failure<T>(error: GraphError): GraphResult<T> {
  return { success: false, error };
}

// ─── Knowledge Graph API ─────────────────────────────────────

export class KnowledgeGraphAPI {
  private runtime: GraphRuntime;
  private queryEngine: GraphQueryEngine;

  constructor(graphId?: UUID) {
    this.runtime = new GraphRuntime(graphId);
    this.queryEngine = new GraphQueryEngine({
      getNode: (id): Node | undefined => this.runtime.getNode(id),
      getEdge: (id): Edge | undefined => this.runtime.getEdge(id),
      getNodes: (): Node[] => this.runtime.getNodes(),
      getEdges: (): Edge[] => this.runtime.getEdges(),
      getEdgesForNode: (id, dir): Edge[] => this.runtime.getEdgesForNode(id, dir),
      getNeighbors: (id, dir): Node[] => this.runtime.getNeighbors(id, dir),
      hasNode: (id): boolean => this.runtime.hasNode(id),
      hasEdge: (id): boolean => this.runtime.hasEdge(id),
    });
  }

  // ── Lifecycle ─────────────────────────────────────────────

  get state(): RuntimeState {
    return this.runtime.getState();
  }

  get graphId(): UUID {
    return this.runtime.graphId;
  }

  init(): GraphResult<void> {
    try {
      this.runtime.init();
      return success(undefined);
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  activate(): GraphResult<void> {
    try {
      this.runtime.activate();
      return success(undefined);
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  suspend(): GraphResult<void> {
    try {
      this.runtime.suspend();
      return success(undefined);
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  shutdown(): GraphResult<void> {
    try {
      this.runtime.shutdown();
      return success(undefined);
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  // ── Registration ──────────────────────────────────────────

  registerParticipant(participantId: UUID, metadata?: Record<string, unknown>): GraphResult<void> {
    try {
      this.runtime.register(participantId, metadata);
      return success(undefined);
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  deregisterParticipant(participantId: UUID): GraphResult<void> {
    try {
      this.runtime.deregister(participantId);
      return success(undefined);
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  // ── Transactions ──────────────────────────────────────────

  beginTransaction(participantId: UUID): GraphResult<UUID> {
    try {
      const tx = this.runtime.beginTransaction(participantId);
      return success(tx.id);
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  commit(participantId: UUID): GraphResult<void> {
    try {
      this.runtime.commit(participantId);
      return success(undefined);
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  rollback(participantId: UUID): GraphResult<void> {
    try {
      this.runtime.rollback(participantId);
      return success(undefined);
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  // ── Mutations ─────────────────────────────────────────────

  addNode(participantId: UUID, params: AddNodeParams): GraphResult<Node> {
    try {
      return success(this.runtime.addNode(participantId, params));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  addEdge(participantId: UUID, params: AddEdgeParams): GraphResult<Edge> {
    try {
      return success(this.runtime.addEdge(participantId, params));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  updateNodeProperties(participantId: UUID, nodeId: UUID, params: UpdatePropertiesParams): GraphResult<Node> {
    try {
      return success(this.runtime.updateNodeProperties(participantId, nodeId, params));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  updateEdgeProperties(participantId: UUID, edgeId: UUID, params: UpdatePropertiesParams): GraphResult<Edge> {
    try {
      return success(this.runtime.updateEdgeProperties(participantId, edgeId, params));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  addNodeLabel(participantId: UUID, nodeId: UUID, label: Label): GraphResult<Node> {
    try {
      return success(this.runtime.addNodeLabel(participantId, nodeId, label));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  removeNodeLabel(participantId: UUID, nodeId: UUID, label: Label): GraphResult<Node> {
    try {
      return success(this.runtime.removeNodeLabel(participantId, nodeId, label));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  addEdgeLabel(participantId: UUID, edgeId: UUID, label: Label): GraphResult<Edge> {
    try {
      return success(this.runtime.addEdgeLabel(participantId, edgeId, label));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  removeEdgeLabel(participantId: UUID, edgeId: UUID, label: Label): GraphResult<Edge> {
    try {
      return success(this.runtime.removeEdgeLabel(participantId, edgeId, label));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  removeNode(participantId: UUID, nodeId: UUID): GraphResult<{ node: Node; cascadeEdges: UUID[] }> {
    try {
      return success(this.runtime.removeNode(participantId, nodeId));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  removeEdge(participantId: UUID, edgeId: UUID): GraphResult<Edge> {
    try {
      return success(this.runtime.removeEdge(participantId, edgeId));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  // ── Reads ─────────────────────────────────────────────────

  getNode(id: UUID): GraphResult<Node | undefined> {
    try {
      return success(this.runtime.getNode(id));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  getEdge(id: UUID): GraphResult<Edge | undefined> {
    try {
      return success(this.runtime.getEdge(id));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  getNodes(): GraphResult<Node[]> {
    try {
      return success(this.runtime.getNodes());
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  getEdges(): GraphResult<Edge[]> {
    try {
      return success(this.runtime.getEdges());
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  getEdgesForNode(nodeId: UUID, direction?: Direction): GraphResult<Edge[]> {
    try {
      return success(this.runtime.getEdgesForNode(nodeId, direction));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  getNeighbors(nodeId: UUID, direction?: Direction): GraphResult<Node[]> {
    try {
      return success(this.runtime.getNeighbors(nodeId, direction));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  // ── Queries ───────────────────────────────────────────────

  lookup(id: UUID): GraphResult<Node | undefined> {
    try {
      return success(this.queryEngine.lookup(id));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  traversal(query: TraversalQuery, filter?: Filter): GraphResult<TraversalResult> {
    try {
      return success(this.queryEngine.traversal(query, filter));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  neighborhood(query: NeighborhoodQuery, filter?: Filter): GraphResult<NeighborhoodResult> {
    try {
      return success(this.queryEngine.neighborhood(query, filter));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  path(query: PathQuery): GraphResult<PathResult> {
    try {
      return success(this.queryEngine.path(query));
    } catch (e) {
      return failure(e instanceof GraphError ? e : graphError("INTERNAL_ERROR", String(e)));
    }
  }

  // ── Events ────────────────────────────────────────────────

  subscribe(type: string, handler: (event: GraphEvent) => void): () => void {
    return this.runtime.subscribe(type, handler);
  }

  subscribeAll(handler: (event: GraphEvent) => void): () => void {
    return this.runtime.subscribeAll(handler);
  }
}
