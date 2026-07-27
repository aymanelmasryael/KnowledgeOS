# Knowledge Graph API Specification

**Document Status:** Approved — 2026-07-27  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** Ayman Elmasry  
**Scope:** Knowledge Graph Layer — Public API Contracts Only  
**Part of:** Phase 7 — Knowledge Graph Specification  
**Depends On:** Document 7.1 (Architecture), Document 7.2 (Data Model), Document 7.3 (Runtime)

---

## Table of Contents

1. Purpose
2. API Overview
3. Design Principles
4. API Surface
5. Read Operations
6. Mutation Operations
7. Transaction Operations
8. Registration Operations
9. Request / Response Contracts
10. Error Taxonomy
11. Versioning Strategy
12. Future Extensibility

---

## 1. Purpose

This document answers a single question:

> **How do consumers interact with the Knowledge Graph Runtime?**

It defines the public contracts — the logical operations, their inputs, outputs, and error conditions — through which consumers read from and write to the Knowledge Graph.

This document is **transport-agnostic**. It defines logical contracts, not REST endpoints, gRPC services, or SDK methods. Any transport binding may be derived from these contracts without modification.

This document does **not** define:

- Internal execution semantics (Document 7.3)
- Query language or traversal semantics (Document 7.5)
- Event payloads or subscription protocol (Document 7.6)
- Validation rules or constraint definitions (Document 7.7)
- Persistence or storage mechanics (Phase 8)

---

## 2. API Overview

The Knowledge Graph API is organized into four surfaces:

| Surface | Purpose |
|---------|---------|
| **Read API** | Query graph structure without mutation |
| **Mutation API** | Create, update, and delete graph entities |
| **Transaction API** | Manage transaction lifecycle |
| **Registration API** | Register and deregister participants |

Each operation follows a **Contract-First** definition:

- **Identifier** — unique operation name
- **Purpose** — what the operation does
- **Preconditions** — what must be true before calling
- **Request Contract** — input structure
- **Response Contract** — output structure
- **Possible Errors** — failure conditions
- **Side Effects** — what changes as a result
- **Transaction Requirement** — whether a transaction is needed

---

## 3. Design Principles

### DP-1: Contract-First

Every operation is defined by its contract before its implementation. Contracts are the source of truth.

### DP-2: Transport-Agnostic

Contracts are logical. They do not assume REST, gRPC, IPC, or any transport. Transport bindings are derived, not defined here.

### DP-3: Explicit Errors

Every operation declares its possible error conditions. No implicit or undocumented failures.

### DP-4: Predictable Side Effects

Every operation declares its side effects. Consumers know exactly what state changes to expect.

### DP-5: Transactional Awareness

Every mutation declares whether it requires a transaction. Consumers are responsible for transaction management.

### DP-6: Stateless Reads

Read operations do not depend on server-side state beyond the current graph snapshot.

### DP-7: Composability

Operations are designed to be composed. Consumers may combine read and mutation operations to build complex workflows.

---

## 4. API Surface

### 4.1 Read API

| Operation | Purpose |
|-----------|---------|
| `getNode(nodeId)` | Retrieve a single Node by ID |
| `getEdge(edgeId)` | Retrieve a single Edge by ID |
| `getNodesByLabel(label)` | Retrieve all Nodes with a given Label |
| `getEdgesByLabel(label)` | Retrieve all Edges with a given Label |
| `getEdgesBySource(nodeId)` | Retrieve all outgoing Edges from a Node |
| `getEdgesByTarget(nodeId)` | Retrieve all incoming Edges to a Node |
| `getNeighbors(nodeId, direction)` | Retrieve neighboring Nodes (outgoing, incoming, or both) |
| `getNodeObject(nodeId)` | Retrieve the Knowledge Object backing a Node |
| `getGraphMetadata()` | Retrieve Graph-level metadata |
| `getRegisteredParticipants()` | Retrieve list of registered participants |

### 4.2 Mutation API

| Operation | Purpose |
|-----------|---------|
| `addNode(objectId, labels, properties)` | Create a new Node |
| `addEdge(sourceId, targetId, type, labels, properties)` | Create a new Edge |
| `updateNodeProperties(nodeId, properties)` | Update properties on a Node |
| `updateEdgeProperties(edgeId, properties)` | Update properties on an Edge |
| `addNodeLabel(nodeId, label)` | Add a Label to a Node |
| `removeNodeLabel(nodeId, label)` | Remove a Label from a Node |
| `addEdgeLabel(edgeId, label)` | Add a Label to an Edge |
| `removeEdgeLabel(edgeId, label)` | Remove a Label from an Edge |
| `removeNode(nodeId)` | Delete a Node and cascade to Edges |
| `removeEdge(edgeId)` | Delete an Edge |

### 4.3 Transaction API

| Operation | Purpose |
|-----------|---------|
| `beginTransaction()` | Open a new Transaction |
| `commit()` | Commit the current Transaction atomically |
| `rollback()` | Roll back the current Transaction |

### 4.4 Registration API

| Operation | Purpose |
|-----------|---------|
| `register(participantId, metadata)` | Register a participant |
| `deregister(participantId)` | Deregister a participant |

---

## 5. Read Operations

### 5.1 `getNode(nodeId)`

| Field | Value |
|-------|-------|
| **Identifier** | `getNode` |
| **Purpose** | Retrieve a single Node by its unique ID |
| **Preconditions** | Graph is Active or Ready; Node exists |
| **Request** | `nodeId: UUID` |
| **Response** | `Node` (see §9.2) or `null` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `NODE_NOT_FOUND` |
| **Side Effects** | None |
| **Transaction** | Not required |

### 5.2 `getEdge(edgeId)`

| Field | Value |
|-------|-------|
| **Identifier** | `getEdge` |
| **Purpose** | Retrieve a single Edge by its unique ID |
| **Preconditions** | Graph is Active or Ready; Edge exists |
| **Request** | `edgeId: UUID` |
| **Response** | `Edge` (see §9.3) or `null` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `EDGE_NOT_FOUND` |
| **Side Effects** | None |
| **Transaction** | Not required |

### 5.3 `getNodesByLabel(label)`

| Field | Value |
|-------|-------|
| **Identifier** | `getNodesByLabel` |
| **Purpose** | Retrieve all Nodes with a specific Label |
| **Preconditions** | Graph is Active or Ready |
| **Request** | `label: String` |
| **Response** | `Array<Node>` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `INVALID_LABEL` |
| **Side Effects** | None |
| **Transaction** | Not required |

### 5.4 `getEdgesByLabel(label)`

| Field | Value |
|-------|-------|
| **Identifier** | `getEdgesByLabel` |
| **Purpose** | Retrieve all Edges with a specific Label |
| **Preconditions** | Graph is Active or Ready |
| **Request** | `label: String` |
| **Response** | `Array<Edge>` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `INVALID_LABEL` |
| **Side Effects** | None |
| **Transaction** | Not required |

### 5.5 `getEdgesBySource(nodeId)`

| Field | Value |
|-------|-------|
| **Identifier** | `getEdgesBySource` |
| **Purpose** | Retrieve all outgoing Edges from a Node |
| **Preconditions** | Graph is Active or Ready; Node exists |
| **Request** | `nodeId: UUID` |
| **Response** | `Array<Edge>` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `NODE_NOT_FOUND` |
| **Side Effects** | None |
| **Transaction** | Not required |

### 5.6 `getEdgesByTarget(nodeId)`

| Field | Value |
|-------|-------|
| **Identifier** | `getEdgesByTarget` |
| **Purpose** | Retrieve all incoming Edges to a Node |
| **Preconditions** | Graph is Active or Ready; Node exists |
| **Request** | `nodeId: UUID` |
| **Response** | `Array<Edge>` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `NODE_NOT_FOUND` |
| **Side Effects** | None |
| **Transaction** | Not required |

### 5.7 `getNeighbors(nodeId, direction)`

| Field | Value |
|-------|-------|
| **Identifier** | `getNeighbors` |
| **Purpose** | Retrieve neighboring Nodes in the specified direction |
| **Preconditions** | Graph is Active or Ready; Node exists |
| **Request** | `nodeId: UUID`, `direction: "outgoing" \| "incoming" \| "both"` |
| **Response** | `Array<Node>` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `NODE_NOT_FOUND`, `INVALID_DIRECTION` |
| **Side Effects** | None |
| **Transaction** | Not required |

### 5.8 `getNodeObject(nodeId)`

| Field | Value |
|-------|-------|
| **Identifier** | `getNodeObject` |
| **Purpose** | Retrieve the Knowledge Object backing a Node |
| **Preconditions** | Graph is Active or Ready; Node exists |
| **Request** | `nodeId: UUID` |
| **Response** | `KnowledgeObject` or `null` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `NODE_NOT_FOUND`, `OBJECT_NOT_FOUND` |
| **Side Effects** | None |
| **Transaction** | Not required |

### 5.9 `getGraphMetadata()`

| Field | Value |
|-------|-------|
| **Identifier** | `getGraphMetadata` |
| **Purpose** | Retrieve Graph-level metadata |
| **Preconditions** | Graph is Active or Ready |
| **Request** | None |
| **Response** | `GraphMetadata` (see §9.4) |
| **Errors** | `GRAPH_NOT_ACTIVE` |
| **Side Effects** | None |
| **Transaction** | Not required |

### 5.10 `getRegisteredParticipants()`

| Field | Value |
|-------|-------|
| **Identifier** | `getRegisteredParticipants` |
| **Purpose** | Retrieve list of registered participants |
| **Preconditions** | Graph is Active or Ready |
| **Request** | None |
| **Response** | `Array<Participant>` |
| **Errors** | `GRAPH_NOT_ACTIVE` |
| **Side Effects** | None |
| **Transaction** | Not required |

---

## 6. Mutation Operations

### 6.1 `addNode(objectId, labels, properties)`

| Field | Value |
|-------|-------|
| **Identifier** | `addNode` |
| **Purpose** | Create a new Node referencing a Knowledge Object |
| **Preconditions** | Graph is Active; Transaction is open; Participant is registered; Knowledge Object exists; No existing Node for this Object |
| **Request** | `objectId: UUID`, `labels: Set<String>`, `properties: Map<String, Any>` |
| **Response** | `Node` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `NO_TRANSACTION`, `PARTICIPANT_NOT_REGISTERED`, `OBJECT_NOT_FOUND`, `DUPLICATE_NODE` |
| **Side Effects** | Node created; Graph nodeCount incremented; Metadata updated |
| **Transaction** | Required |

### 6.2 `addEdge(sourceId, targetId, type, labels, properties)`

| Field | Value |
|-------|-------|
| **Identifier** | `addEdge` |
| **Purpose** | Create a new directed Edge between two Nodes |
| **Preconditions** | Graph is Active; Transaction is open; Participant is registered; Source and Target Nodes exist |
| **Request** | `sourceId: UUID`, `targetId: UUID`, `type: String`, `labels: Set<String>`, `properties: Map<String, Any>` |
| **Response** | `Edge` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `NO_TRANSACTION`, `PARTICIPANT_NOT_REGISTERED`, `SOURCE_NOT_FOUND`, `TARGET_NOT_FOUND`, `INVALID_LABEL` |
| **Side Effects** | Edge created; Graph edgeCount incremented; Metadata updated |
| **Transaction** | Required |

### 6.3 `updateNodeProperties(nodeId, properties)`

| Field | Value |
|-------|-------|
| **Identifier** | `updateNodeProperties` |
| **Purpose** | Update properties on a Node (merge strategy) |
| **Preconditions** | Graph is Active; Transaction is open; Participant is registered; Node exists |
| **Request** | `nodeId: UUID`, `properties: Map<String, Any>` |
| **Response** | `Node` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `NO_TRANSACTION`, `PARTICIPANT_NOT_REGISTERED`, `NODE_NOT_FOUND` |
| **Side Effects** | Properties updated; Metadata updated |
| **Transaction** | Required |

### 6.4 `updateEdgeProperties(edgeId, properties)`

| Field | Value |
|-------|-------|
| **Identifier** | `updateEdgeProperties` |
| **Purpose** | Update properties on an Edge (merge strategy) |
| **Preconditions** | Graph is Active; Transaction is open; Participant is registered; Edge exists |
| **Request** | `edgeId: UUID`, `properties: Map<String, Any>` |
| **Response** | `Edge` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `NO_TRANSACTION`, `PARTICIPANT_NOT_REGISTERED`, `EDGE_NOT_FOUND` |
| **Side Effects** | Properties updated; Metadata updated |
| **Transaction** | Required |

### 6.5 `addNodeLabel(nodeId, label)`

| Field | Value |
|-------|-------|
| **Identifier** | `addNodeLabel` |
| **Purpose** | Add a Label to a Node |
| **Preconditions** | Graph is Active; Transaction is open; Participant is registered; Node exists |
| **Request** | `nodeId: UUID`, `label: String` |
| **Response** | `Node` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `NO_TRANSACTION`, `PARTICIPANT_NOT_REGISTERED`, `NODE_NOT_FOUND`, `INVALID_LABEL`, `LABEL_ALREADY_EXISTS` |
| **Side Effects** | Label added; Metadata updated |
| **Transaction** | Required |

### 6.6 `removeNodeLabel(nodeId, label)`

| Field | Value |
|-------|-------|
| **Identifier** | `removeNodeLabel` |
| **Purpose** | Remove a Label from a Node |
| **Preconditions** | Graph is Active; Transaction is open; Participant is registered; Node exists; Label exists on Node |
| **Request** | `nodeId: UUID`, `label: String` |
| **Response** | `Node` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `NO_TRANSACTION`, `PARTICIPANT_NOT_REGISTERED`, `NODE_NOT_FOUND`, `LABEL_NOT_FOUND` |
| **Side Effects** | Label removed; Metadata updated |
| **Transaction** | Required |

### 6.7 `addEdgeLabel(edgeId, label)`

| Field | Value |
|-------|-------|
| **Identifier** | `addEdgeLabel` |
| **Purpose** | Add a Label to an Edge |
| **Preconditions** | Graph is Active; Transaction is open; Participant is registered; Edge exists |
| **Request** | `edgeId: UUID`, `label: String` |
| **Response** | `Edge` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `NO_TRANSACTION`, `PARTICIPANT_NOT_REGISTERED`, `EDGE_NOT_FOUND`, `INVALID_LABEL`, `LABEL_ALREADY_EXISTS` |
| **Side Effects** | Label added; Metadata updated |
| **Transaction** | Required |

### 6.8 `removeEdgeLabel(edgeId, label)`

| Field | Value |
|-------|-------|
| **Identifier** | `removeEdgeLabel` |
| **Purpose** | Remove a Label from an Edge |
| **Preconditions** | Graph is Active; Transaction is open; Participant is registered; Edge exists; Label exists on Edge |
| **Request** | `edgeId: UUID`, `label: String` |
| **Response** | `Edge` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `NO_TRANSACTION`, `PARTICIPANT_NOT_REGISTERED`, `EDGE_NOT_FOUND`, `LABEL_NOT_FOUND` |
| **Side Effects** | Label removed; Metadata updated |
| **Transaction** | Required |

### 6.9 `removeNode(nodeId)`

| Field | Value |
|-------|-------|
| **Identifier** | `removeNode` |
| **Purpose** | Delete a Node and all associated Edges |
| **Preconditions** | Graph is Active; Transaction is open; Participant is registered; Node exists |
| **Request** | `nodeId: UUID` |
| **Response** | `void` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `NO_TRANSACTION`, `PARTICIPANT_NOT_REGISTERED`, `NODE_NOT_FOUND` |
| **Side Effects** | Node removed; Associated Edges removed (cascade); Graph nodeCount and edgeCount decremented; Metadata updated |
| **Transaction** | Required |

### 6.10 `removeEdge(edgeId)`

| Field | Value |
|-------|-------|
| **Identifier** | `removeEdge` |
| **Purpose** | Delete an Edge |
| **Preconditions** | Graph is Active; Transaction is open; Participant is registered; Edge exists |
| **Request** | `edgeId: UUID` |
| **Response** | `void` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `NO_TRANSACTION`, `PARTICIPANT_NOT_REGISTERED`, `EDGE_NOT_FOUND` |
| **Side Effects** | Edge removed; Graph edgeCount decremented; Metadata updated |
| **Transaction** | Required |

---

## 7. Transaction Operations

### 7.1 `beginTransaction()`

| Field | Value |
|-------|-------|
| **Identifier** | `beginTransaction` |
| **Purpose** | Open a new Transaction for mutations |
| **Preconditions** | Graph is Active; No Transaction currently open |
| **Request** | None |
| **Response** | `Transaction` (with ID) |
| **Errors** | `GRAPH_NOT_ACTIVE`, `TRANSACTION_ALREADY_OPEN` |
| **Side Effects** | Transaction created |
| **Transaction** | N/A (creates the Transaction) |

### 7.2 `commit()`

| Field | Value |
|-------|-------|
| **Identifier** | `commit` |
| **Purpose** | Commit all mutations in the current Transaction atomically |
| **Preconditions** | Graph is Active; Transaction is open |
| **Request** | None |
| **Response** | `CommitResult` (success: boolean, committedEntityCount: integer) |
| **Errors** | `GRAPH_NOT_ACTIVE`, `NO_TRANSACTION`, `COMMIT_FAILED`, `CONSISTENCY_VIOLATION` |
| **Side Effects** | All mutations applied; Events emitted; Transaction closed |
| **Transaction** | Commits the current Transaction |

### 7.3 `rollback()`

| Field | Value |
|-------|-------|
| **Identifier** | `rollback` |
| **Purpose** | Discard all mutations in the current Transaction |
| **Preconditions** | Graph is Active; Transaction is open |
| **Request** | None |
| **Response** | `void` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `NO_TRANSACTION` |
| **Side Effects** | All mutations discarded; Transaction closed; No events emitted |
| **Transaction** | Rolls back the current Transaction |

---

## 8. Registration Operations

### 8.1 `register(participantId, metadata)`

| Field | Value |
|-------|-------|
| **Identifier** | `register` |
| **Purpose** | Register a participant for graph operations |
| **Preconditions** | Graph is Active; Participant not already registered |
| **Request** | `participantId: UUID`, `metadata: Map<String, Any>` (optional) |
| **Response** | `Participant` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `PARTICIPANT_ALREADY_REGISTERED` |
| **Side Effects** | Participant registered |
| **Transaction** | Not required |

### 8.2 `deregister(participantId)`

| Field | Value |
|-------|-------|
| **Identifier** | `deregister` |
| **Purpose** | Remove a participant from the Graph |
| **Preconditions** | Graph is Active; Participant is registered |
| **Request** | `participantId: UUID` |
| **Response** | `void` |
| **Errors** | `GRAPH_NOT_ACTIVE`, `PARTICIPANT_NOT_FOUND` |
| **Side Effects** | Participant deregistered; Existing Nodes and Edges preserved |
| **Transaction** | Not required |

---

## 9. Request / Response Contracts

### 9.1 Type Definitions

| Type | Definition |
|------|-----------|
| `UUID` | RFC 4122 compliant UUID string |
| `String` | UTF-8 text, non-empty unless specified |
| `Integer` | 32-bit signed integer |
| `Any` | Any JSON-serializable value |
| `void` | No return value |

### 9.2 Node Response

```json
{
  "id": "UUID",
  "objectId": "UUID",
  "labels": ["String"],
  "properties": {},
  "metadata": {
    "createdAt": "ISO 8601",
    "createdBy": "UUID",
    "modifiedAt": "ISO 8601",
    "modifiedBy": "UUID",
    "version": 1
  }
}
```

### 9.3 Edge Response

```json
{
  "id": "UUID",
  "sourceId": "UUID",
  "targetId": "UUID",
  "type": "String",
  "labels": ["String"],
  "properties": {},
  "metadata": {
    "createdAt": "ISO 8601",
    "createdBy": "UUID",
    "modifiedAt": "ISO 8601",
    "modifiedBy": "UUID",
    "version": 1
  }
}
```

### 9.4 Graph Metadata Response

```json
{
  "id": "UUID",
  "name": "String",
  "description": "String | null",
  "version": "String",
  "nodeCount": 100,
  "edgeCount": 250,
  "metadata": {
    "createdAt": "ISO 8601",
    "createdBy": "UUID",
    "modifiedAt": "ISO 8601",
    "modifiedBy": "UUID",
    "version": 1
  }
}
```

### 9.5 Participant Response

```json
{
  "id": "UUID",
  "registeredAt": "ISO 8601",
  "metadata": {}
}
```

### 9.6 Transaction Response

```json
{
  "id": "UUID",
  "status": "Open | Committed | RolledBack",
  "startedAt": "ISO 8601"
}
```

### 9.7 Commit Result Response

```json
{
  "success": true,
  "committedEntityCount": 5
}
```

---

## 10. Error Taxonomy

### 10.1 Error Structure

Every error response follows a consistent structure:

```json
{
  "code": "ERROR_CODE",
  "message": "Human-readable description",
  "details": {}
}
```

### 10.2 Error Codes

| Code | Category | Description |
|------|----------|-------------|
| `GRAPH_NOT_ACTIVE` | Lifecycle | Graph is not in Active state |
| `GRAPH_NOT_INITIALIZED` | Lifecycle | Graph has not been initialized |
| `NO_TRANSACTION` | Transaction | No Transaction is currently open |
| `TRANSACTION_ALREADY_OPEN` | Transaction | A Transaction is already open |
| `COMMIT_FAILED` | Transaction | Transaction commit failed |
| `PARTICIPANT_NOT_REGISTERED` | Registration | Participant is not registered |
| `PARTICIPANT_ALREADY_REGISTERED` | Registration | Participant is already registered |
| `PARTICIPANT_NOT_FOUND` | Registration | Participant does not exist |
| `NODE_NOT_FOUND` | Entity | Node with given ID does not exist |
| `EDGE_NOT_FOUND` | Entity | Edge with given ID does not exist |
| `SOURCE_NOT_FOUND` | Entity | Source Node does not exist |
| `TARGET_NOT_FOUND` | Entity | Target Node does not exist |
| `OBJECT_NOT_FOUND` | Entity | Knowledge Object does not exist |
| `DUPLICATE_NODE` | Integrity | Node already exists for this Knowledge Object |
| `INVALID_LABEL` | Validation | Label is empty or contains invalid characters |
| `INVALID_DIRECTION` | Validation | Direction must be "outgoing", "incoming", or "both" |
| `LABEL_ALREADY_EXISTS` | Integrity | Label already exists on the entity |
| `LABEL_NOT_FOUND` | Integrity | Label does not exist on the entity |
| `CONSISTENCY_VIOLATION` | Integrity | Mutation violates structural consistency rules |
| `INTERNAL_ERROR` | System | Unexpected internal error |

### 10.3 Error Categories

| Category | Description |
|----------|-------------|
| `Lifecycle` | Graph state does not permit the operation |
| `Transaction` | Transaction management errors |
| `Registration` | Participant registration errors |
| `Entity` | Referenced entity does not exist |
| `Integrity` | Structural integrity violations |
| `Validation` | Input validation failures |
| `System` | Unexpected internal errors |

---

## 11. Versioning Strategy

### 11.1 API Version Format

The API version follows semantic versioning: `MAJOR.MINOR`

- **MAJOR** — Breaking changes to contracts (removed operations, changed signatures)
- **MINOR** — Non-breaking additions (new operations, new optional fields)

### 11.2 Version Inclusion

API version is included in all responses:

```json
{
  "apiVersion": "1.0",
  "data": { ... }
}
```

### 11.3 Backward Compatibility

- New operations may be added without breaking existing consumers.
- New fields may be added to responses without breaking existing consumers.
- Existing operations may not be removed within the same MAJOR version.
- Existing required fields may not be removed or renamed within the same MAJOR version.

### 11.4 Deprecation Policy

- Deprecated operations are flagged with a `deprecated` field in the response.
- Deprecated operations remain functional for at least one MAJOR version after deprecation.
- Deprecated operations emit a `deprecationWarning` in the response metadata.

---

## 12. Future Extensibility

### 12.1 Batch Operations

Future versions may support batch operations (e.g., `addNodes`, `addEdges`) for bulk mutations.

### 12.2 Pagination

Read operations returning arrays may be extended with pagination parameters.

### 12.3 Filtering

Read operations may be extended with filter parameters for fine-grained queries.

### 12.4 Projections

Read operations may support field selection (projections) to reduce response payload.

### 12.5 Streaming

Future versions may support streaming responses for large result sets.

### 12.6 Access Control

Future versions may add permission checks to operations based on participant identity.

---

## Appendix A: Operation Summary

| Surface | Operation | Transaction | Side Effects |
|---------|-----------|-------------|--------------|
| Read | `getNode` | No | None |
| Read | `getEdge` | No | None |
| Read | `getNodesByLabel` | No | None |
| Read | `getEdgesByLabel` | No | None |
| Read | `getEdgesBySource` | No | None |
| Read | `getEdgesByTarget` | No | None |
| Read | `getNeighbors` | No | None |
| Read | `getNodeObject` | No | None |
| Read | `getGraphMetadata` | No | None |
| Read | `getRegisteredParticipants` | No | None |
| Mutation | `addNode` | Yes | Node created |
| Mutation | `addEdge` | Yes | Edge created |
| Mutation | `updateNodeProperties` | Yes | Properties updated |
| Mutation | `updateEdgeProperties` | Yes | Properties updated |
| Mutation | `addNodeLabel` | Yes | Label added |
| Mutation | `removeNodeLabel` | Yes | Label removed |
| Mutation | `addEdgeLabel` | Yes | Label added |
| Mutation | `removeEdgeLabel` | Yes | Label removed |
| Mutation | `removeNode` | Yes | Node + Edges removed |
| Mutation | `removeEdge` | Yes | Edge removed |
| Transaction | `beginTransaction` | N/A | Transaction created |
| Transaction | `commit` | Commits | All mutations applied |
| Transaction | `rollback` | Rolls back | All mutations discarded |
| Registration | `register` | No | Participant registered |
| Registration | `deregister` | No | Participant deregistered |

---

---

## Revision Notes

**Approved:** 2026-07-27

**Minor Recommendations (Non-blocking):**

1. **Contract Identifiers:** Assign stable contract IDs (e.g., `KG-READ-001`, `KG-MUT-004`) for API governance, documentation tooling, and compatibility tracking.
2. **Idempotency Classification:** Classify each operation as Safe, Idempotent, or Non-idempotent for improved client behavior and retry strategies.
3. **Capability Discovery:** Define an optional `getCapabilities()` contract for consumers to determine supported optional features.

---

*End of Document 7.4 — Knowledge Graph API Specification*
