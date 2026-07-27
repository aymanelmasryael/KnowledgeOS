# Knowledge Graph Event Specification

**Document Status:** Approved — 2026-07-27  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** Ayman Elmasry  
**Scope:** Knowledge Graph Layer — Event Model Only  
**Part of:** Phase 7 — Knowledge Graph Specification  
**Depends On:** Document 7.1 (Architecture), Document 7.2 (Data Model), Document 7.3 (Runtime), Document 7.4 (API)

---

## Table of Contents

1. Purpose
2. Event Model
3. Event Principles
4. Event Taxonomy
5. Event Lifecycle
6. Event Contracts
7. Event Ordering Semantics
8. Delivery Guarantees
9. Subscription Model
10. Event Metadata
11. Event Constraints
12. Future Extensibility

---

## 1. Purpose

This document answers a single question:

> **How does the system describe the changes that occur within the Knowledge Graph?**

It defines the **conceptual event model** — the taxonomy, structure, ordering, delivery guarantees, and subscription model for events produced by the Knowledge Graph Runtime.

This document is **conceptual, not technological**. It defines what events exist, what they mean, and what guarantees they carry. It does not define how events are transported, stored, or delivered by any specific messaging infrastructure.

This document does **not** define:

- Transport mechanisms (Kafka, RabbitMQ, WebSocket, etc.)
- Event storage or persistence
- Runtime execution of event emission (Document 7.3)
- API invocation of event subscription (Document 7.4)
- Validation rules for event data (Document 7.7)

---

## 2. Event Model

An **event** is a record of a fact that occurred within the Knowledge Graph.

### 2.1 Event Definition

An event consists of:

- A unique **identity**
- A **type** classifying the event
- A **timestamp** recording when the event occurred
- A **payload** containing the event data
- **Metadata** carrying system-level information
- A **causation** reference linking to the operation that caused the event
- A **correlation** reference linking events from the same origin

### 2.2 Event Nature

- Events are **immutable** — once created, an event's content never changes.
- Events are **facts** — they describe what happened, not what should happen.
- Events are **past-tense** — they describe completed operations, not pending ones.
- Events are **ordered** — the sequence of events is meaningful.

### 2.3 Event Scope

Events are produced by the Knowledge Graph Runtime in response to:

- Graph lifecycle changes
- Node mutations
- Edge mutations
- Label changes
- Transaction lifecycle changes
- Participant registration changes

---

## 3. Event Principles

### EP-1: Events are Facts

An event records a completed operation. It is never speculative or tentative.

### EP-2: Events are Immutable

Once emitted, an event's content is final. No field may be modified after creation.

### EP-3: Events are Ordered

Events have a well-defined order within their scope (see Section 7).

### EP-4: Events are Identified

Every event has a unique, immutable identity.

### EP-5: Events are Typed

Every event has a type that classifies its category and meaning.

### EP-6: Events are Causal

Every event can be traced to the operation that caused it.

### EP-7: Events are Correlated

Events from the same operation or Transaction share a correlation identifier.

---

## 4. Event Taxonomy

Events are organized by **domain** into six categories.

### 4.1 Lifecycle Events

Lifecycle events record changes to the Graph instance itself.

| Event | Trigger | Payload |
|-------|---------|---------|
| `GraphInitialized` | Graph completes initialization | `graphId`, `config` |
| `GraphActivated` | Graph enters Active state | `graphId` |
| `GraphSuspended` | Graph leaves Active state | `graphId` |
| `GraphShuttingDown` | Graph begins shutdown | `graphId` |
| `GraphStopped` | Graph reaches terminal state | `graphId` |
| `GraphError` | Graph enters Error state | `graphId`, `error` |

### 4.2 Node Events

Node events record changes to Node entities.

| Event | Trigger | Payload |
|-------|---------|---------|
| `NodeCreated` | A new Node is added to the Graph | `nodeId`, `objectId`, `labels`, `properties` |
| `NodeUpdated` | Node properties are modified | `nodeId`, `changedProperties`, `previousVersion`, `newVersion` |
| `NodeDeleted` | A Node is removed from the Graph | `nodeId`, `objectId`, `cascadeEdges` |

### 4.3 Edge Events

Edge events record changes to Edge entities.

| Event | Trigger | Payload |
|-------|---------|---------|
| `EdgeCreated` | A new Edge is added to the Graph | `edgeId`, `sourceId`, `targetId`, `type`, `labels`, `properties` |
| `EdgeUpdated` | Edge properties are modified | `edgeId`, `changedProperties`, `previousVersion`, `newVersion` |
| `EdgeDeleted` | An Edge is removed from the Graph | `edgeId`, `sourceId`, `targetId`, `type` |

### 4.4 Label Events

Label events record changes to Label assignments.

| Event | Trigger | Payload |
|-------|---------|---------|
| `LabelAdded` | A Label is added to a Node or Edge | `entityId`, `entityType`, `label` |
| `LabelRemoved` | A Label is removed from a Node or Edge | `entityId`, `entityType`, `label` |

### 4.5 Transaction Events

Transaction events record changes to Transaction state.

| Event | Trigger | Payload |
|-------|---------|---------|
| `TransactionStarted` | A new Transaction is opened | `transactionId`, `participantId` |
| `TransactionCommitted` | A Transaction is committed atomically | `transactionId`, `participantId`, `mutationCount`, `duration` |
| `TransactionRolledBack` | A Transaction is rolled back | `transactionId`, `participantId`, `reason` |

### 4.6 Registration Events

Registration events record changes to participant registration.

| Event | Trigger | Payload |
|-------|---------|---------|
| `ParticipantRegistered` | A new participant is registered | `participantId`, `metadata` |
| `ParticipantDeregistered` | A participant is deregistered | `participantId` |

### 4.7 Event Count Summary

| Domain | Events |
|--------|--------|
| Lifecycle | 6 |
| Node | 3 |
| Edge | 3 |
| Label | 2 |
| Transaction | 3 |
| Registration | 2 |
| **Total** | **19** |

---

## 5. Event Lifecycle

### 5.1 Event Creation

An event is created by the Runtime when a mutation is committed.

- Events are **not created during mutation** — they are created at commit time.
- Events are **not created on rollback** — rolled-back mutations produce no events.

### 5.2 Event Emission

After creation, events enter the emission phase:

```
Created → Emitted → Delivered
              ↓
           DeliveryFailed → Retrying → Delivered
```

### 5.3 Event States

| State | Description |
|-------|-------------|
| `Created` | Event has been generated but not yet emitted |
| `Emitted` | Event has been placed in the emission channel |
| `Delivered` | Event has been confirmed as delivered to all subscribers |
| `DeliveryFailed` | Delivery attempt failed |
| `Retrying` | Delivery is being retried |

### 5.4 Event Lifecycle Rules

- An event is only created for committed mutations.
- An event transitions from Created to Emitted atomically.
- An event may be delivered to multiple subscribers.
- Delivery failure triggers retry according to delivery policy (see Section 8).

---

## 6. Event Contracts

### 6.1 Base Event Structure

Every event follows a standard contract:

```json
{
  "eventId": "UUID",
  "eventType": "String",
  "timestamp": "ISO 8601",
  "graphId": "UUID",
  "payload": {},
  "metadata": {
    "causationId": "UUID",
    "correlationId": "UUID",
    "version": 1,
    "schemaVersion": "1.0"
  }
}
```

### 6.2 Event Identity

| Field | Type | Description |
|-------|------|-------------|
| `eventId` | UUID | Unique, immutable identifier for this event |

### 6.3 Event Type

| Field | Type | Description |
|-------|------|-------------|
| `eventType` | String | The event type (e.g., `NodeCreated`, `EdgeDeleted`) |

### 6.4 Event Timestamp

| Field | Type | Description |
|-------|------|-------------|
| `timestamp` | ISO 8601 | When the event was created (not when it was delivered) |

### 6.5 Event Graph Reference

| Field | Type | Description |
|-------|------|-------------|
| `graphId` | UUID | The Graph instance that produced this event |

### 6.6 Event Payload Contracts

#### NodeCreated

```json
{
  "nodeId": "UUID",
  "objectId": "UUID",
  "labels": ["String"],
  "properties": {}
}
```

#### NodeUpdated

```json
{
  "nodeId": "UUID",
  "changedProperties": {},
  "previousVersion": 1,
  "newVersion": 2
}
```

#### NodeDeleted

```json
{
  "nodeId": "UUID",
  "objectId": "UUID",
  "cascadeEdges": ["UUID"]
}
```

#### EdgeCreated

```json
{
  "edgeId": "UUID",
  "sourceId": "UUID",
  "targetId": "UUID",
  "type": "String",
  "labels": ["String"],
  "properties": {}
}
```

#### EdgeUpdated

```json
{
  "edgeId": "UUID",
  "changedProperties": {},
  "previousVersion": 1,
  "newVersion": 2
}
```

#### EdgeDeleted

```json
{
  "edgeId": "UUID",
  "sourceId": "UUID",
  "targetId": "UUID",
  "type": "String"
}
```

#### LabelAdded / LabelRemoved

```json
{
  "entityId": "UUID",
  "entityType": "Node | Edge",
  "label": "String"
}
```

#### TransactionStarted

```json
{
  "transactionId": "UUID",
  "participantId": "UUID"
}
```

#### TransactionCommitted

```json
{
  "transactionId": "UUID",
  "participantId": "UUID",
  "mutationCount": 5,
  "duration": "ISO 8601 duration"
}
```

#### TransactionRolledBack

```json
{
  "transactionId": "UUID",
  "participantId": "UUID",
  "reason": "String"
}
```

#### ParticipantRegistered / ParticipantDeregistered

```json
{
  "participantId": "UUID",
  "metadata": {}
}
```

---

## 7. Event Ordering Semantics

### 7.1 Ordering Scope

Event ordering is defined at three levels:

| Scope | Guarantee |
|-------|-----------|
| **Transaction** | Events within a single Transaction are ordered by mutation sequence |
| **Entity** | Events for a single entity (Node or Edge) are ordered by version |
| **Graph** | Events across the entire Graph are ordered by timestamp (with caveats) |

### 7.2 Transaction-Level Ordering

- Events produced by a single Transaction are **strictly ordered**.
- The order matches the sequence of mutations within the Transaction.
- This ordering is **absolute** and **guaranteed**.

### 7.3 Entity-Level Ordering

- Events for a single entity are ordered by `metadata.version`.
- `NodeCreated` has version 1.
- Each subsequent `NodeUpdated` increments the version.
- `NodeDeleted` is the final event for an entity.
- This ordering is **absolute** and **guaranteed**.

### 7.4 Graph-Level Ordering

- Events across the entire Graph are ordered by `timestamp`.
- However, **concurrent Transactions** may produce events with identical timestamps.
- When timestamps are identical, ordering between events from different Transactions is **undefined**.
- This is an inherent property of distributed systems and is architecturally acceptable.

### 7.5 Ordering Guarantees Summary

| Scope | Ordered? | Mechanism |
|-------|----------|-----------|
| Within Transaction | Yes (absolute) | Mutation sequence |
| Within Entity | Yes (absolute) | Version counter |
| Across Graph | Partially | Timestamp (ties are undefined) |

---

## 8. Delivery Guarantees

### 8.1 Delivery Models

The Knowledge Graph event system supports three conceptual delivery models:

| Model | Description |
|-------|-------------|
| **At-Most-Once** | Each event is delivered zero or one times. No retries on failure. |
| **At-Least-Once** | Each event is delivered one or more times. Retries on failure. Duplicate delivery possible. |
| **Exactly-Once** | Each event is delivered exactly one time. No duplicates, no losses. |

### 8.2 Default Delivery Model

The default delivery model is **At-Least-Once**. This provides:

- Guarantee that no event is silently lost.
- Tolerance for transient delivery failures.
- Responsibility for deduplication on the consumer side (using `eventId`).

### 8.3 Delivery Model Selection

The delivery model is a **system-level configuration**, not a per-event setting. The Runtime enforces the configured model consistently.

### 8.4 Delivery Failure Handling

When delivery fails:

1. The event enters `DeliveryFailed` state.
2. The system retries according to the retry policy.
3. After maximum retries, the event enters a **dead letter** state for manual inspection.

### 8.5 Dead Letter Policy

Events that cannot be delivered after maximum retries are:

- Stored in a **dead letter queue** (conceptual).
- Tagged with failure metadata (attempt count, last error).
- Available for manual inspection and replay.

---

## 9. Subscription Model

### 9.1 Subscription Definition

A **subscription** is a registration of interest in specific event types.

### 9.2 Subscription Types

| Type | Description |
|------|-------------|
| **Type Subscription** | Subscribe to all events of a specific type (e.g., all `NodeCreated` events) |
| **Domain Subscription** | Subscribe to all events in a domain (e.g., all Node events) |
| **Global Subscription** | Subscribe to all events from the Graph |
| **Filtered Subscription** | Subscribe to events matching specific criteria |

### 9.3 Subscription Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `subscriberId` | UUID | Unique identifier for the subscriber |
| `eventType` | String | Specific event type to subscribe to (optional) |
| `domain` | String | Event domain to subscribe to (optional) |
| `filter` | Criteria | Filter criteria for event selection (optional) |
| `deliveryModel` | Enum | Requested delivery model |

### 9.4 Subscription Semantics

- A subscriber may have **multiple active subscriptions**.
- A subscription is **active** until explicitly cancelled.
- A subscription receives events **after** it is registered (no historical events).
- A subscriber receives each matching event **once per subscription**.

### 9.5 Unsubscription

- A subscriber may cancel a subscription at any time.
- Cancellation is immediate — no further events are delivered.
- Existing in-flight deliveries are not affected by cancellation.

---

## 10. Event Metadata

### 10.1 Metadata Structure

```json
{
  "causationId": "UUID",
  "correlationId": "UUID",
  "version": 1,
  "schemaVersion": "1.0",
  "emittedAt": "ISO 8601",
  "participantId": "UUID"
}
```

### 10.2 Causation

| Field | Description |
|-------|-------------|
| `causationId` | The ID of the operation or Transaction that caused this event |

Causation links an event to its origin. For mutation events, this is the Transaction ID. For lifecycle events, this is the system operation ID.

### 10.3 Correlation

| Field | Description |
|-------|-------------|
| `correlationId` | The ID linking all events produced by the same request or Transaction |

Correlation groups related events. All events from a single Transaction share the same `correlationId`. This enables consumers to reconstruct the full picture of a multi-event operation.

### 10.4 Version

| Field | Description |
|-------|-------------|
| `version` | Monotonic version of this event (for entity events, matches entity version) |

### 10.5 Schema Version

| Field | Description |
|-------|-------------|
| `schemaVersion` | Version of the event schema (for forward compatibility) |

### 10.6 Emission Timestamp

| Field | Description |
|-------|-------------|
| `emittedAt` | When the event was emitted (may differ from `timestamp`) |

### 10.7 Participant Reference

| Field | Description |
|-------|-------------|
| `participantId` | The participant that triggered the operation producing this event |

---

## 11. Event Constraints

### EVC-1: Events are Post-Commit

Events are only created for committed mutations. No events for rolled-back operations.

### EVC-2: Events are Immutable

Once created, an event's content is final. No modification is permitted.

### EVC-3: Events are Identified

Every event has a unique, immutable `eventId`.

### EVC-4: Events are Typed

Every event has a valid `eventType` from the defined taxonomy.

### EVC-5: Events are Timestamped

Every event has a `timestamp` recording when it was created.

### EVC-6: Events are Causal

Every event has a `causationId` linking to its origin.

### EVC-7: Events are Correlated

Events from the same Transaction share a `correlationId`.

### EVC-8: Transaction Ordering is Absolute

Events within a single Transaction are strictly ordered.

### EVC-9: Entity Ordering is Absolute

Events for a single entity are strictly ordered by version.

### EVC-10: No Phantom Events

An event only exists if the underlying mutation was committed.

---

## 12. Future Extensibility

### 12.1 New Event Types

New event types may be added to any domain without modifying existing events.

### 12.2 Event Schema Evolution

Event schemas may evolve through versioning. New fields are additive and backward-compatible.

### 12.3 Cross-Graph Events

Future versions may support events spanning multiple Graph instances.

### 12.4 Event Sourcing Integration

Future versions may support event-sourced persistence, reconstructing graph state from events.

### 12.5 Event Replay

Future versions may support replaying historical events for debugging or state reconstruction.

### 12.6 Event Analytics

Future versions may support aggregation and analytics over event streams.

---

## Appendix A: Event Taxonomy Summary

| Domain | Event Types |
|--------|-------------|
| Lifecycle | `GraphInitialized`, `GraphActivated`, `GraphSuspended`, `GraphShuttingDown`, `GraphStopped`, `GraphError` |
| Node | `NodeCreated`, `NodeUpdated`, `NodeDeleted` |
| Edge | `EdgeCreated`, `EdgeUpdated`, `EdgeDeleted` |
| Label | `LabelAdded`, `LabelRemoved` |
| Transaction | `TransactionStarted`, `TransactionCommitted`, `TransactionRolledBack` |
| Registration | `ParticipantRegistered`, `ParticipantDeregistered` |

---

## Appendix B: Event Ordering Example

Given a Transaction that performs:

1. `addNode(A)`
2. `addEdge(A → B)`
3. `updateNodeProperties(A, {key: "value"})`

The committed events will be emitted in order:

1. `NodeCreated` (nodeId: A, version: 1)
2. `EdgeCreated` (edgeId: E1, sourceId: A, targetId: B)
3. `NodeUpdated` (nodeId: A, previousVersion: 1, newVersion: 2)

All three events share the same `transactionId` and `correlationId`.

---

---

## Revision Notes

**Approved:** 2026-07-27

**Minor Recommendations (Non-blocking):**

1. **Event Envelope Versioning:** Distinguish three independent version domains: event schema version, event contract version, and payload version.
2. **Event Classification:** Classify events into semantic classes (Lifecycle, Structural, Metadata, Transactional, Administrative) for routing, analytics, and filtering.
3. **Event Source Identity:** Introduce an optional immutable `eventSource` field (e.g., `KnowledgeGraphRuntime`, `KnowledgeGraphAPI`, `RegistrationService`) for diagnostics.
4. **Event Consistency Scope:** Define visibility consistency — all events from a committed transaction become externally observable atomically.

---

*End of Document 7.6 — Knowledge Graph Event Specification*
