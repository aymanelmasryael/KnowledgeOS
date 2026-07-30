/**
 * Knowledge Graph Event Types
 *
 * Typed event hierarchy for all graph mutations and lifecycle changes.
 *
 * @see specs/Knowledge-Graph-Event-Specification.md
 */

import type { ISOTimestamp, UUID } from "./types.js";

// ─── Event Metadata ──────────────────────────────────────────

export interface GraphEventMetadata {
  readonly causationId: UUID;
  readonly correlationId: UUID;
  readonly version: number;
  readonly schemaVersion: string;
  readonly emittedAt: ISOTimestamp;
  readonly participantId: UUID;
}

// ─── Base Event ──────────────────────────────────────────────

export interface GraphEventBase {
  readonly eventId: UUID;
  readonly eventType: string;
  readonly timestamp: ISOTimestamp;
  readonly graphId: UUID;
  readonly metadata: GraphEventMetadata;
}

// ─── Lifecycle Events ────────────────────────────────────────

export interface GraphInitializedEvent extends GraphEventBase {
  readonly eventType: "GraphInitialized";
  readonly payload: {
    readonly graphId: UUID;
    readonly config: Record<string, unknown>;
  };
}

export interface GraphActivatedEvent extends GraphEventBase {
  readonly eventType: "GraphActivated";
  readonly payload: { readonly graphId: UUID };
}

export interface GraphSuspendedEvent extends GraphEventBase {
  readonly eventType: "GraphSuspended";
  readonly payload: { readonly graphId: UUID };
}

export interface GraphShuttingDownEvent extends GraphEventBase {
  readonly eventType: "GraphShuttingDown";
  readonly payload: { readonly graphId: UUID };
}

export interface GraphStoppedEvent extends GraphEventBase {
  readonly eventType: "GraphStopped";
  readonly payload: { readonly graphId: UUID };
}

export interface GraphErrorEvent extends GraphEventBase {
  readonly eventType: "GraphError";
  readonly payload: {
    readonly graphId: UUID;
    readonly error: { readonly code: string; readonly message: string };
  };
}

// ─── Node Events ─────────────────────────────────────────────

export interface NodeCreatedEvent extends GraphEventBase {
  readonly eventType: "NodeCreated";
  readonly payload: {
    readonly nodeId: UUID;
    readonly objectId: UUID;
    readonly labels: string[];
    readonly properties: Record<string, unknown>;
  };
}

export interface NodeUpdatedEvent extends GraphEventBase {
  readonly eventType: "NodeUpdated";
  readonly payload: {
    readonly nodeId: UUID;
    readonly changedProperties: Record<string, unknown>;
    readonly previousVersion: number;
    readonly newVersion: number;
  };
}

export interface NodeDeletedEvent extends GraphEventBase {
  readonly eventType: "NodeDeleted";
  readonly payload: {
    readonly nodeId: UUID;
    readonly objectId: UUID;
    readonly cascadeEdges: UUID[];
  };
}

// ─── Edge Events ─────────────────────────────────────────────

export interface EdgeCreatedEvent extends GraphEventBase {
  readonly eventType: "EdgeCreated";
  readonly payload: {
    readonly edgeId: UUID;
    readonly sourceId: UUID;
    readonly targetId: UUID;
    readonly type: string;
    readonly labels: string[];
    readonly properties: Record<string, unknown>;
  };
}

export interface EdgeUpdatedEvent extends GraphEventBase {
  readonly eventType: "EdgeUpdated";
  readonly payload: {
    readonly edgeId: UUID;
    readonly changedProperties: Record<string, unknown>;
    readonly previousVersion: number;
    readonly newVersion: number;
  };
}

export interface EdgeDeletedEvent extends GraphEventBase {
  readonly eventType: "EdgeDeleted";
  readonly payload: {
    readonly edgeId: UUID;
    readonly sourceId: UUID;
    readonly targetId: UUID;
    readonly type: string;
  };
}

// ─── Label Events ────────────────────────────────────────────

export interface LabelAddedEvent extends GraphEventBase {
  readonly eventType: "LabelAdded";
  readonly payload: {
    readonly entityId: UUID;
    readonly entityType: "Node" | "Edge";
    readonly label: string;
  };
}

export interface LabelRemovedEvent extends GraphEventBase {
  readonly eventType: "LabelRemoved";
  readonly payload: {
    readonly entityId: UUID;
    readonly entityType: "Node" | "Edge";
    readonly label: string;
  };
}

// ─── Transaction Events ──────────────────────────────────────

export interface TransactionStartedEvent extends GraphEventBase {
  readonly eventType: "TransactionStarted";
  readonly payload: {
    readonly transactionId: UUID;
    readonly participantId: UUID;
  };
}

export interface TransactionCommittedEvent extends GraphEventBase {
  readonly eventType: "TransactionCommitted";
  readonly payload: {
    readonly transactionId: UUID;
    readonly participantId: UUID;
    readonly mutationCount: number;
    readonly duration: string;
  };
}

export interface TransactionRolledBackEvent extends GraphEventBase {
  readonly eventType: "TransactionRolledBack";
  readonly payload: {
    readonly transactionId: UUID;
    readonly participantId: UUID;
    readonly reason: string;
  };
}

// ─── Registration Events ─────────────────────────────────────

export interface ParticipantRegisteredEvent extends GraphEventBase {
  readonly eventType: "ParticipantRegistered";
  readonly payload: {
    readonly participantId: UUID;
    readonly metadata: Record<string, unknown> | null;
  };
}

export interface ParticipantDeregisteredEvent extends GraphEventBase {
  readonly eventType: "ParticipantDeregistered";
  readonly payload: { readonly participantId: UUID };
}

// ─── Union Type ──────────────────────────────────────────────

export type GraphEvent =
  | GraphInitializedEvent
  | GraphActivatedEvent
  | GraphSuspendedEvent
  | GraphShuttingDownEvent
  | GraphStoppedEvent
  | GraphErrorEvent
  | NodeCreatedEvent
  | NodeUpdatedEvent
  | NodeDeletedEvent
  | EdgeCreatedEvent
  | EdgeUpdatedEvent
  | EdgeDeletedEvent
  | LabelAddedEvent
  | LabelRemovedEvent
  | TransactionStartedEvent
  | TransactionCommittedEvent
  | TransactionRolledBackEvent
  | ParticipantRegisteredEvent
  | ParticipantDeregisteredEvent;

// ─── Event Type Constants ────────────────────────────────────

export const GRAPH_EVENT_TYPES = [
  "GraphInitialized",
  "GraphActivated",
  "GraphSuspended",
  "GraphShuttingDown",
  "GraphStopped",
  "GraphError",
  "NodeCreated",
  "NodeUpdated",
  "NodeDeleted",
  "EdgeCreated",
  "EdgeUpdated",
  "EdgeDeleted",
  "LabelAdded",
  "LabelRemoved",
  "TransactionStarted",
  "TransactionCommitted",
  "TransactionRolledBack",
  "ParticipantRegistered",
  "ParticipantDeregistered",
] as const;

export type GraphEventType = (typeof GRAPH_EVENT_TYPES)[number];

// ─── Event Domain Classification ─────────────────────────────

export const EVENT_DOMAINS = {
  lifecycle: [
    "GraphInitialized",
    "GraphActivated",
    "GraphSuspended",
    "GraphShuttingDown",
    "GraphStopped",
    "GraphError",
  ],
  node: ["NodeCreated", "NodeUpdated", "NodeDeleted"],
  edge: ["EdgeCreated", "EdgeUpdated", "EdgeDeleted"],
  label: ["LabelAdded", "LabelRemoved"],
  transaction: ["TransactionStarted", "TransactionCommitted", "TransactionRolledBack"],
  registration: ["ParticipantRegistered", "ParticipantDeregistered"],
} as const;

export type EventDomain = keyof typeof EVENT_DOMAINS;

export function getEventDomain(eventType: string): EventDomain | undefined {
  for (const [domain, types] of Object.entries(EVENT_DOMAINS)) {
    if ((types as readonly string[]).includes(eventType)) {
      return domain as EventDomain;
    }
  }
  return undefined;
}
