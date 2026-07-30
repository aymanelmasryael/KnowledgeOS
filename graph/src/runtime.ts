/**
 * Knowledge Graph Runtime
 *
 * Core state machine managing graph lifecycle, mutations,
 * transactions, consistency, and event coordination.
 *
 * @see specs/Knowledge-Graph-Runtime-Specification.md
 */

import type {
  AddEdgeParams,
  AddNodeParams,
  Direction,
  Edge,
  GraphConfiguration,
  GraphLifecycleState,
  Label,
  Metadata,
  Node,
  Participant,
  ParticipantStatus,
  RuntimeState,
  Transaction,
  UpdatePropertiesParams,
  UUID,
  ISOTimestamp,
} from "./types.js";
import { createUUID } from "./types.js";
import type { GraphEvent, GraphEventMetadata } from "./events.js";
import { graphError } from "./errors.js";

// ─── Helpers ─────────────────────────────────────────────────

function now(): ISOTimestamp {
  return new Date().toISOString();
}

function createMetadata(createdBy: UUID): Metadata {
  const ts = now();
  return {
    createdAt: ts,
    createdBy,
    modifiedAt: ts,
    modifiedBy: createdBy,
    version: 1,
    revision: null,
  };
}

function bumpMetadata(meta: Metadata, modifiedBy: UUID): Metadata {
  return {
    ...meta,
    modifiedAt: now(),
    modifiedBy,
    version: meta.version + 1,
  };
}

// ─── Event Queue ─────────────────────────────────────────────

interface QueuedEvent {
  readonly event: GraphEvent;
  readonly sequence: number;
}

// ─── Snapshot (for rollback) ─────────────────────────────────

interface GraphSnapshot {
  readonly nodes: Map<UUID, Node>;
  readonly edges: Map<UUID, Edge>;
  readonly graphVersion: number;
  readonly nodeCount: number;
  readonly edgeCount: number;
}

// ─── Runtime Implementation ──────────────────────────────────

export class GraphRuntime {
  private _status: GraphLifecycleState = "Created";
  private _graphId: UUID;
  private _graphConfig: GraphConfiguration = { allowSelfLoops: false };

  private _nodes = new Map<UUID, Node>();
  private _edges = new Map<UUID, Edge>();
  private _nodeByObjectId = new Map<UUID, UUID>();
  private _participants = new Map<UUID, Participant>();

  private _activeTransaction: Transaction | null = null;
  private _snapshot: GraphSnapshot | null = null;
  private _pendingMutations: QueuedEvent[] = [];
  private _mutationSequence = 0;
  private _graphVersionCounter = 0;

  private _eventSubscribers = new Map<string, Set<(event: GraphEvent) => void>>();
  private _globalSubscribers = new Set<(event: GraphEvent) => void>();

  constructor(graphId?: UUID) {
    this._graphId = graphId ?? createUUID();
  }

  // ── Lifecycle ─────────────────────────────────────────────

  get status(): GraphLifecycleState {
    return this._status;
  }

  get graphId(): UUID {
    return this._graphId;
  }

  getState(): RuntimeState {
    return {
      status: this._status,
      nodeCount: this._nodes.size,
      edgeCount: this._edges.size,
      graphVersion: this._graphVersionCounter,
      participantCount: this._participants.size,
      hasActiveTransaction: this._activeTransaction !== null,
    };
  }

  init(): void {
    this.requireState("Created");
    this._status = "Initializing";
    this._status = "Ready";
  }

  activate(): void {
    this.requireState("Ready");
    this._status = "Active";
  }

  suspend(): void {
    this.requireState("Active");
    this._status = "Ready";
  }

  shutdown(): void {
    if (this._status === "Stopped") {
      return;
    }
    if (this._activeTransaction !== null) {
      this.rollbackInternal();
    }
    this._status = "ShuttingDown";
    this._status = "Stopped";
  }

  private requireState(...allowed: GraphLifecycleState[]): void {
    if (!allowed.includes(this._status)) {
      throw graphError(
        this._status === "Created" ? "GRAPH_NOT_INITIALIZED" : "GRAPH_NOT_ACTIVE",
        `Graph is in state "${this._status}"; expected one of [${allowed.join(", ")}]`,
        { current: this._status, expected: allowed },
      );
    }
  }

  private requireActive(): void {
    this.requireState("Active");
  }

  private requireReadyOrActive(): void {
    this.requireState("Ready", "Active");
  }

  // ── Registration ──────────────────────────────────────────

  register(participantId: UUID, metadata?: Record<string, unknown>): Participant {
    this.requireReadyOrActive();
    if (this._participants.has(participantId)) {
      throw graphError(
        "PARTICIPANT_ALREADY_REGISTERED",
        `Participant "${participantId}" is already registered`,
        { participantId },
      );
    }
    const participant: Participant = {
      id: participantId,
      status: "Registered",
      registeredAt: now(),
      metadata: metadata ?? null,
    };
    this._participants.set(participantId, participant);

    this.emitEvent({
      eventId: createUUID(),
      eventType: "ParticipantRegistered",
      timestamp: now(),
      graphId: this._graphId,
      payload: { participantId, metadata: metadata ?? null },
      metadata: this.makeEventMetadata(participantId),
    });

    return participant;
  }

  activateParticipant(participantId: UUID): Participant {
    this.requireReadyOrActive();
    const p = this._participants.get(participantId);
    if (p === undefined) {
      throw graphError(
        "PARTICIPANT_NOT_FOUND",
        `Participant "${participantId}" not found`,
        { participantId },
      );
    }
    const updated: Participant = { ...p, status: "Active" as ParticipantStatus };
    this._participants.set(participantId, updated);
    return updated;
  }

  deregister(participantId: UUID): void {
    this.requireReadyOrActive();
    if (!this._participants.has(participantId)) {
      throw graphError(
        "PARTICIPANT_NOT_FOUND",
        `Participant "${participantId}" not found`,
        { participantId },
      );
    }
    this._participants.delete(participantId);

    this.emitEvent({
      eventId: createUUID(),
      eventType: "ParticipantDeregistered",
      timestamp: now(),
      graphId: this._graphId,
      payload: { participantId },
      metadata: this.makeEventMetadata(participantId),
    });
  }

  getParticipant(id: UUID): Participant | undefined {
    return this._participants.get(id);
  }

  private requireParticipant(id: UUID): void {
    if (!this._participants.has(id)) {
      throw graphError(
        "PARTICIPANT_NOT_REGISTERED",
        `Participant "${id}" is not registered`,
        { participantId: id },
      );
    }
  }

  // ── Transaction ───────────────────────────────────────────

  beginTransaction(participantId: UUID): Transaction {
    this.requireActive();
    this.requireParticipant(participantId);
    if (this._activeTransaction !== null) {
      throw graphError(
        "TRANSACTION_ALREADY_OPEN",
        "A transaction is already open; commit or rollback first",
        { existingTransactionId: this._activeTransaction.id },
      );
    }

    this._snapshot = {
      nodes: new Map(this._nodes),
      edges: new Map(this._edges),
      graphVersion: this._graphVersionCounter,
      nodeCount: this._nodes.size,
      edgeCount: this._edges.size,
    };

    const tx: Transaction = {
      id: createUUID(),
      status: "Open",
      startedAt: now(),
    };
    this._activeTransaction = tx;
    this._pendingMutations = [];
    this._mutationSequence = 0;

    this.emitEvent({
      eventId: createUUID(),
      eventType: "TransactionStarted",
      timestamp: now(),
      graphId: this._graphId,
      payload: { transactionId: tx.id, participantId },
      metadata: this.makeEventMetadata(participantId),
    });

    return tx;
  }

  commit(participantId: UUID): void {
    this.requireActive();
    this.requireParticipant(participantId);
    if (this._activeTransaction === null) {
      throw graphError("NO_TRANSACTION", "No active transaction to commit");
    }

    this.validateConsistency();

    this._activeTransaction = { ...this._activeTransaction, status: "Committing" };
    this._graphVersionCounter++;
    this._snapshot = null;

    const events = [...this._pendingMutations];
    this._pendingMutations = [];

    this._activeTransaction = { ...this._activeTransaction, status: "Committed" };
    const completedTx = this._activeTransaction;
    this._activeTransaction = null;

    this.emitEvent({
      eventId: createUUID(),
      eventType: "TransactionCommitted",
      timestamp: now(),
      graphId: this._graphId,
      payload: {
        transactionId: completedTx.id,
        participantId,
        mutationCount: events.length,
        duration: this.computeDuration(completedTx.startedAt),
      },
      metadata: this.makeEventMetadata(participantId),
    });

    for (const qe of events) {
      this.deliverEvent(qe.event);
    }
  }

  rollback(participantId: UUID): void {
    this.requireActive();
    this.requireParticipant(participantId);
    if (this._activeTransaction === null) {
      throw graphError("NO_TRANSACTION", "No active transaction to rollback");
    }
    this.rollbackInternal();
  }

  private rollbackInternal(): void {
    const txId = this._activeTransaction?.id;
    const participantId = this._activeTransaction !== null
      ? (this.extractParticipantFromEvents() ?? "unknown")
      : "unknown";

    if (this._snapshot !== null) {
      this._nodes = this._snapshot.nodes;
      this._edges = this._snapshot.edges;
      this._graphVersionCounter = this._snapshot.graphVersion;
      this._snapshot = null;
    }

    this._pendingMutations = [];
    this._mutationSequence = 0;

    if (this._activeTransaction !== null) {
      this._activeTransaction = { ...this._activeTransaction, status: "RolledBack" };

      this.emitEvent({
        eventId: createUUID(),
        eventType: "TransactionRolledBack",
        timestamp: now(),
        graphId: this._graphId,
        payload: { transactionId: txId!, participantId, reason: "Rollback requested" },
        metadata: this.makeEventMetadata(participantId),
      });

      this._activeTransaction = null;
    }
  }

  private extractParticipantFromEvents(): string | null {
    for (const qe of this._pendingMutations) {
      if (qe.event.metadata.participantId) {
        return qe.event.metadata.participantId;
      }
    }
    return null;
  }

  private computeDuration(startedAt: ISOTimestamp): string {
    const ms = Date.now() - new Date(startedAt).getTime();
    return `PT${(ms / 1000).toFixed(3)}S`;
  }

  getActiveTransaction(): Transaction | null {
    return this._activeTransaction;
  }

  // ── Mutation Pipeline ─────────────────────────────────────

  addNode(participantId: UUID, params: AddNodeParams): Node {
    this.preCheck(participantId);
    this.requireOpenTransaction();

    if (this._nodeByObjectId.has(params.objectId)) {
      throw graphError(
        "DUPLICATE_NODE",
        `A node already exists for object "${params.objectId}"`,
        { objectId: params.objectId },
      );
    }

    const id = createUUID();
    const node: Node = {
      id,
      objectId: params.objectId,
      labels: [...(params.labels ?? [])],
      properties: { ...(params.properties ?? {}) },
      metadata: createMetadata(participantId),
    };

    this._nodes.set(id, node);
    this._nodeByObjectId.set(params.objectId, id);

    this.queueEvent({
      eventId: createUUID(),
      eventType: "NodeCreated",
      timestamp: now(),
      graphId: this._graphId,
      payload: { nodeId: id, objectId: params.objectId, labels: node.labels, properties: { ...node.properties } },
      metadata: this.makeEventMetadata(participantId),
    });

    return node;
  }

  addEdge(participantId: UUID, params: AddEdgeParams): Edge {
    this.preCheck(participantId);
    this.requireOpenTransaction();

    const source = this._nodes.get(params.sourceId);
    if (source === undefined) {
      throw graphError(
        "SOURCE_NOT_FOUND",
        `Source node "${params.sourceId}" not found`,
        { sourceId: params.sourceId },
      );
    }
    const target = this._nodes.get(params.targetId);
    if (target === undefined) {
      throw graphError(
        "TARGET_NOT_FOUND",
        `Target node "${params.targetId}" not found`,
        { targetId: params.targetId },
      );
    }

    if (params.sourceId === params.targetId && !this._graphConfig.allowSelfLoops) {
      throw graphError(
        "CONSISTENCY_VIOLATION",
        "Self-loops are not allowed",
        { sourceId: params.sourceId, targetId: params.targetId },
      );
    }

    const id = createUUID();
    const edge: Edge = {
      id,
      sourceId: params.sourceId,
      targetId: params.targetId,
      type: params.type,
      labels: [...(params.labels ?? [])],
      properties: { ...(params.properties ?? {}) },
      metadata: createMetadata(participantId),
    };

    this._edges.set(id, edge);

    this.queueEvent({
      eventId: createUUID(),
      eventType: "EdgeCreated",
      timestamp: now(),
      graphId: this._graphId,
      payload: {
        edgeId: id,
        sourceId: params.sourceId,
        targetId: params.targetId,
        type: params.type,
        labels: edge.labels,
        properties: { ...edge.properties },
      },
      metadata: this.makeEventMetadata(participantId),
    });

    return edge;
  }

  updateNodeProperties(
    participantId: UUID,
    nodeId: UUID,
    params: UpdatePropertiesParams,
  ): Node {
    this.preCheck(participantId);
    this.requireOpenTransaction();

    const node = this._nodes.get(nodeId);
    if (node === undefined) {
      throw graphError("NODE_NOT_FOUND", `Node "${nodeId}" not found`, { nodeId });
    }

    const previousVersion = node.metadata.version;
    const newProperties = { ...node.properties, ...params.properties };
    const updated: Node = {
      ...node,
      properties: newProperties,
      metadata: bumpMetadata(node.metadata, participantId),
    };

    this._nodes.set(nodeId, updated);

    this.queueEvent({
      eventId: createUUID(),
      eventType: "NodeUpdated",
      timestamp: now(),
      graphId: this._graphId,
      payload: {
        nodeId,
        changedProperties: params.properties,
        previousVersion,
        newVersion: updated.metadata.version,
      },
      metadata: this.makeEventMetadata(participantId),
    });

    return updated;
  }

  updateEdgeProperties(
    participantId: UUID,
    edgeId: UUID,
    params: UpdatePropertiesParams,
  ): Edge {
    this.preCheck(participantId);
    this.requireOpenTransaction();

    const edge = this._edges.get(edgeId);
    if (edge === undefined) {
      throw graphError("EDGE_NOT_FOUND", `Edge "${edgeId}" not found`, { edgeId });
    }

    const previousVersion = edge.metadata.version;
    const newProperties = { ...edge.properties, ...params.properties };
    const updated: Edge = {
      ...edge,
      properties: newProperties,
      metadata: bumpMetadata(edge.metadata, participantId),
    };

    this._edges.set(edgeId, updated);

    this.queueEvent({
      eventId: createUUID(),
      eventType: "EdgeUpdated",
      timestamp: now(),
      graphId: this._graphId,
      payload: {
        edgeId,
        changedProperties: params.properties,
        previousVersion,
        newVersion: updated.metadata.version,
      },
      metadata: this.makeEventMetadata(participantId),
    });

    return updated;
  }

  addNodeLabel(participantId: UUID, nodeId: UUID, label: Label): Node {
    this.preCheck(participantId);
    this.requireOpenTransaction();

    const node = this._nodes.get(nodeId);
    if (node === undefined) {
      throw graphError("NODE_NOT_FOUND", `Node "${nodeId}" not found`, { nodeId });
    }
    if (node.labels.includes(label)) {
      throw graphError(
        "LABEL_ALREADY_EXISTS",
        `Label "${label}" already exists on node "${nodeId}"`,
        { nodeId, label },
      );
    }

    const updated: Node = {
      ...node,
      labels: [...node.labels, label],
      metadata: bumpMetadata(node.metadata, participantId),
    };
    this._nodes.set(nodeId, updated);

    this.queueEvent({
      eventId: createUUID(),
      eventType: "LabelAdded",
      timestamp: now(),
      graphId: this._graphId,
      payload: { entityId: nodeId, entityType: "Node" as const, label },
      metadata: this.makeEventMetadata(participantId),
    });

    return updated;
  }

  removeNodeLabel(participantId: UUID, nodeId: UUID, label: Label): Node {
    this.preCheck(participantId);
    this.requireOpenTransaction();

    const node = this._nodes.get(nodeId);
    if (node === undefined) {
      throw graphError("NODE_NOT_FOUND", `Node "${nodeId}" not found`, { nodeId });
    }
    if (!node.labels.includes(label)) {
      throw graphError(
        "LABEL_NOT_FOUND",
        `Label "${label}" not found on node "${nodeId}"`,
        { nodeId, label },
      );
    }

    const updated: Node = {
      ...node,
      labels: node.labels.filter((l) => l !== label),
      metadata: bumpMetadata(node.metadata, participantId),
    };
    this._nodes.set(nodeId, updated);

    this.queueEvent({
      eventId: createUUID(),
      eventType: "LabelRemoved",
      timestamp: now(),
      graphId: this._graphId,
      payload: { entityId: nodeId, entityType: "Node" as const, label },
      metadata: this.makeEventMetadata(participantId),
    });

    return updated;
  }

  addEdgeLabel(participantId: UUID, edgeId: UUID, label: Label): Edge {
    this.preCheck(participantId);
    this.requireOpenTransaction();

    const edge = this._edges.get(edgeId);
    if (edge === undefined) {
      throw graphError("EDGE_NOT_FOUND", `Edge "${edgeId}" not found`, { edgeId });
    }
    if (edge.labels.includes(label)) {
      throw graphError(
        "LABEL_ALREADY_EXISTS",
        `Label "${label}" already exists on edge "${edgeId}"`,
        { edgeId, label },
      );
    }

    const updated: Edge = {
      ...edge,
      labels: [...edge.labels, label],
      metadata: bumpMetadata(edge.metadata, participantId),
    };
    this._edges.set(edgeId, updated);

    this.queueEvent({
      eventId: createUUID(),
      eventType: "LabelAdded",
      timestamp: now(),
      graphId: this._graphId,
      payload: { entityId: edgeId, entityType: "Edge" as const, label },
      metadata: this.makeEventMetadata(participantId),
    });

    return updated;
  }

  removeEdgeLabel(participantId: UUID, edgeId: UUID, label: Label): Edge {
    this.preCheck(participantId);
    this.requireOpenTransaction();

    const edge = this._edges.get(edgeId);
    if (edge === undefined) {
      throw graphError("EDGE_NOT_FOUND", `Edge "${edgeId}" not found`, { edgeId });
    }
    if (!edge.labels.includes(label)) {
      throw graphError(
        "LABEL_NOT_FOUND",
        `Label "${label}" not found on edge "${edgeId}"`,
        { edgeId, label },
      );
    }

    const updated: Edge = {
      ...edge,
      labels: edge.labels.filter((l) => l !== label),
      metadata: bumpMetadata(edge.metadata, participantId),
    };
    this._edges.set(edgeId, updated);

    this.queueEvent({
      eventId: createUUID(),
      eventType: "LabelRemoved",
      timestamp: now(),
      graphId: this._graphId,
      payload: { entityId: edgeId, entityType: "Edge" as const, label },
      metadata: this.makeEventMetadata(participantId),
    });

    return updated;
  }

  removeNode(participantId: UUID, nodeId: UUID): { node: Node; cascadeEdges: UUID[] } {
    this.preCheck(participantId);
    this.requireOpenTransaction();

    const node = this._nodes.get(nodeId);
    if (node === undefined) {
      throw graphError("NODE_NOT_FOUND", `Node "${nodeId}" not found`, { nodeId });
    }

    const cascadeEdges: UUID[] = [];
    for (const [edgeId, edge] of this._edges) {
      if (edge.sourceId === nodeId || edge.targetId === nodeId) {
        cascadeEdges.push(edgeId);
      }
    }

    for (const edgeId of cascadeEdges) {
      const edge = this._edges.get(edgeId)!;
      this._edges.delete(edgeId);
      this.queueEvent({
        eventId: createUUID(),
        eventType: "EdgeDeleted",
        timestamp: now(),
        graphId: this._graphId,
        payload: { edgeId, sourceId: edge.sourceId, targetId: edge.targetId, type: edge.type },
        metadata: this.makeEventMetadata(participantId),
      });
    }

    this._nodes.delete(nodeId);
    this._nodeByObjectId.delete(node.objectId);

    this.queueEvent({
      eventId: createUUID(),
      eventType: "NodeDeleted",
      timestamp: now(),
      graphId: this._graphId,
      payload: { nodeId, objectId: node.objectId, cascadeEdges },
      metadata: this.makeEventMetadata(participantId),
    });

    return { node, cascadeEdges };
  }

  removeEdge(participantId: UUID, edgeId: UUID): Edge {
    this.preCheck(participantId);
    this.requireOpenTransaction();

    const edge = this._edges.get(edgeId);
    if (edge === undefined) {
      throw graphError("EDGE_NOT_FOUND", `Edge "${edgeId}" not found`, { edgeId });
    }

    this._edges.delete(edgeId);

    this.queueEvent({
      eventId: createUUID(),
      eventType: "EdgeDeleted",
      timestamp: now(),
      graphId: this._graphId,
      payload: { edgeId, sourceId: edge.sourceId, targetId: edge.targetId, type: edge.type },
      metadata: this.makeEventMetadata(participantId),
    });

    return edge;
  }

  private preCheck(participantId: UUID): void {
    this.requireActive();
    this.requireParticipant(participantId);
  }

  private requireOpenTransaction(): void {
    if (this._activeTransaction === null) {
      throw graphError("NO_TRANSACTION", "No active transaction; call beginTransaction first");
    }
  }

  // ── Consistency ───────────────────────────────────────────

  private validateConsistency(): void {
    for (const edge of this._edges.values()) {
      if (!this._nodes.has(edge.sourceId)) {
        throw graphError(
          "CONSISTENCY_VIOLATION",
          `Edge "${edge.id}" references missing source node "${edge.sourceId}"`,
          { edgeId: edge.id, sourceId: edge.sourceId },
        );
      }
      if (!this._nodes.has(edge.targetId)) {
        throw graphError(
          "CONSISTENCY_VIOLATION",
          `Edge "${edge.id}" references missing target node "${edge.targetId}"`,
          { edgeId: edge.id, targetId: edge.targetId },
        );
      }
      if (!this._graphConfig.allowSelfLoops && edge.sourceId === edge.targetId) {
        throw graphError(
          "CONSISTENCY_VIOLATION",
          `Edge "${edge.id}" is a self-loop but self-loops are disabled`,
          { edgeId: edge.id },
        );
      }
    }

    for (const node of this._nodes.values()) {
      if (!this._nodeByObjectId.has(node.objectId)) {
        throw graphError(
          "CONSISTENCY_VIOLATION",
          `Node "${node.id}" has no registered object mapping`,
          { nodeId: node.id },
        );
      }
    }
  }

  // ── Read Operations ───────────────────────────────────────

  getNode(id: UUID): Node | undefined {
    this.requireReadyOrActive();
    return this._nodes.get(id);
  }

  getNodeByObjectId(objectId: UUID): Node | undefined {
    this.requireReadyOrActive();
    const nodeId = this._nodeByObjectId.get(objectId);
    return nodeId !== undefined ? this._nodes.get(nodeId) : undefined;
  }

  getEdge(id: UUID): Edge | undefined {
    this.requireReadyOrActive();
    return this._edges.get(id);
  }

  hasNode(id: UUID): boolean {
    this.requireReadyOrActive();
    return this._nodes.has(id);
  }

  hasEdge(id: UUID): boolean {
    this.requireReadyOrActive();
    return this._edges.has(id);
  }

  getNodes(): Node[] {
    this.requireReadyOrActive();
    return Array.from(this._nodes.values());
  }

  getEdges(): Edge[] {
    this.requireReadyOrActive();
    return Array.from(this._edges.values());
  }

  getEdgesForNode(nodeId: UUID, direction: Direction = "both"): Edge[] {
    this.requireReadyOrActive();
    const result: Edge[] = [];
    for (const edge of this._edges.values()) {
      if (direction === "outgoing" && edge.sourceId === nodeId) result.push(edge);
      else if (direction === "incoming" && edge.targetId === nodeId) result.push(edge);
      else if (direction === "both" && (edge.sourceId === nodeId || edge.targetId === nodeId)) result.push(edge);
    }
    return result;
  }

  getNeighbors(nodeId: UUID, direction: Direction = "both"): Node[] {
    this.requireReadyOrActive();
    const neighborIds = new Set<UUID>();
    for (const edge of this._edges.values()) {
      if (direction === "outgoing" && edge.sourceId === nodeId) neighborIds.add(edge.targetId);
      else if (direction === "incoming" && edge.targetId === nodeId) neighborIds.add(edge.sourceId);
      else if (direction === "both") {
        if (edge.sourceId === nodeId) neighborIds.add(edge.targetId);
        if (edge.targetId === nodeId) neighborIds.add(edge.sourceId);
      }
    }
    return Array.from(neighborIds)
      .map((id) => this._nodes.get(id)!)
      .filter((n): n is Node => n !== undefined);
  }

  // ── Event System ──────────────────────────────────────────

  subscribe(type: string, handler: (event: GraphEvent) => void): () => void {
    let subs = this._eventSubscribers.get(type);
    if (subs === undefined) {
      subs = new Set();
      this._eventSubscribers.set(type, subs);
    }
    subs.add(handler);
    return () => {
      subs!.delete(handler);
    };
  }

  subscribeAll(handler: (event: GraphEvent) => void): () => void {
    this._globalSubscribers.add(handler);
    return () => {
      this._globalSubscribers.delete(handler);
    };
  }

  private queueEvent(event: GraphEvent): void {
    this._mutationSequence++;
    this._pendingMutations.push({ event, sequence: this._mutationSequence });
  }

  private emitEvent(event: GraphEvent): void {
    this.deliverEvent(event);
  }

  private deliverEvent(event: GraphEvent): void {
    const typeSubs = this._eventSubscribers.get(event.eventType);
    if (typeSubs !== undefined) {
      for (const handler of typeSubs) {
        handler(event);
      }
    }
    for (const handler of this._globalSubscribers) {
      handler(event);
    }
  }

  private makeEventMetadata(participantId: UUID): GraphEventMetadata {
    return {
      causationId: this._activeTransaction?.id ?? createUUID(),
      correlationId: this._activeTransaction?.id ?? createUUID(),
      version: this._graphVersionCounter,
      schemaVersion: "1.0",
      emittedAt: now(),
      participantId,
    };
  }
}
