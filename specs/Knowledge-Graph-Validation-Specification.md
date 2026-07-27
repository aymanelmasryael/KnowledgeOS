# Knowledge Graph Validation Specification

**Document Status:** Ready for Architectural Review  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** Ayman Elmasry  
**Scope:** Knowledge Graph Layer — Validation Rules Only  
**Part of:** Phase 7 — Knowledge Graph Specification  
**Depends On:** Document 7.1 (Architecture), Document 7.2 (Data Model), Document 7.3 (Runtime), Document 7.4 (API), Document 7.5 (Query), Document 7.6 (Events)

---

## Table of Contents

1. Purpose
2. Validation Model
3. Validation Principles
4. Validation Taxonomy
5. Structural Validation
6. Entity Validation
7. Transaction Validation
8. Query Validation
9. Event Validation
10. Validation Lifecycle
11. Validation Result Model
12. Validation Constraints
13. Future Extensibility

---

## 1. Purpose

This document answers a single question:

> **What makes the Knowledge Graph, its state, and its operations valid?**

It defines the **validity semantics** — the rules that determine whether the Graph, its entities, transactions, queries, and events conform to the architectural contracts established in Documents 7.1–7.6.

This document is **normative**. It specifies what constitutes validity, not how validation is executed. The same validation rules may be implemented at different points in the pipeline, by different engines, or through different strategies without changing the rules themselves.

This document does **not** define:

- Runtime execution of validation (Document 7.3)
- API contracts for validation errors (Document 7.4)
- Query language validation syntax (Document 7.5)
- Event emission logic (Document 7.6)
- Storage or transport concerns (Phase 8+)

---

## 2. Validation Model

**Validation** is the process of determining whether a graph entity, state, or operation conforms to its architectural contracts.

### 2.1 Validation Definition

Validation consists of:

- A set of **rules** defining what is valid
- A set of **subjects** to validate (entities, states, operations)
- A set of **outcomes** indicating pass or failure
- A set of **severity levels** classifying the importance of failures

### 2.2 Validation Nature

- Validation is **declarative** — rules describe what must be true, not how to check.
- Validation is **stateless** — the same input always produces the same output.
- Validation is **composable** — rules may be combined to form complex validation sets.
- Validation is **layered** — different rules apply at different levels (Structural, Entity, Transaction, Query, Event).

### 2.3 Validation Scope

Validation applies to:

- **Structural rules** — the Graph as a whole
- **Entity rules** — individual Nodes and Edges
- **Transaction rules** — mutation operations
- **Query rules** — retrieval operations
- **Event rules** — emitted events

---

## 3. Validation Principles

### VP-1: Validation is Deterministic

For a given input, validation always produces the same outcome. There is no randomness or non-determinism.

### VP-2: Validation is Side-Effect Free

Validation never modifies graph state. It reads state to evaluate rules but never writes state as a result.

### VP-3: Validation Precedes Mutation

All validation rules must pass before a mutation is applied. Validation is a pre-condition, not a post-condition.

### VP-4: Validation Failures Prevent Partial Mutation

If any validation rule fails, the entire mutation is rejected. No partial state changes are permitted.

### VP-5: Validation Results are Reproducible

The same graph state and the same operation will always produce the same validation result.

### VP-6: Validation Rules are Composable

Individual rules may be combined into composite validation sets. The result of a composite set is the union of all individual results.

### VP-7: Validation is Transport-Independent

Validation rules are logical. They do not assume any transport, storage, or execution mechanism.

### VP-8: Validation is Exhaustive

Validation checks all applicable rules. No rule is skipped or deferred.

### VP-9: Validation Failures are Classified

Every failure is classified by severity and includes a reference to the violated rule.

---

## 4. Validation Taxonomy

Validation rules are organized into five layers:

```
Validation
├── Structural Validation    — Graph-level integrity
├── Entity Validation        — Node and Edge integrity
├── Transaction Validation   — Mutation atomicity and consistency
├── Query Validation         — Retrieval correctness
└── Event Validation         — Emission conformance
```

### 4.1 Layer Responsibilities

| Layer | Subject | Validates |
|-------|---------|-----------|
| Structural | Graph instance | Graph-level integrity, cross-entity consistency |
| Entity | Node, Edge | Identity, properties, labels, metadata |
| Transaction | Mutation operation | Pre-conditions, post-conditions, atomicity |
| Query | Query request | Parameters, filters, constraints |
| Event | Event emission | Contract conformance, ordering, metadata |

### 4.2 Layer Interaction

- **Structural** validation is the broadest — it validates the Graph as a whole.
- **Entity** validation is per-entity — it validates individual Nodes and Edges.
- **Transaction** validation wraps entity validation — it validates that a set of mutations is collectively valid.
- **Query** validation is independent — it validates query parameters before execution.
- **Event** validation is post-commit — it validates that emitted events conform to contracts.

---

## 5. Structural Validation

Structural validation ensures the Graph maintains global integrity.

### 5.1 Structural Rules

| Rule ID | Rule | Severity |
|---------|------|----------|
| `SV-001` | Graph must have exactly one instance | Error |
| `SV-002` | Graph must be in a valid lifecycle state | Error |
| `SV-003` | All Nodes must have unique IDs | Error |
| `SV-004` | All Edges must have unique IDs | Error |
| `SV-005` | No orphaned Edges may exist | Error |
| `SV-006` | No duplicate Node-Object mappings may exist | Error |
| `SV-007` | Node count must be non-negative | Error |
| `SV-008` | Edge count must be non-negative | Error |
| `SV-009` | Graph `id` must be a valid UUID | Error |
| `SV-010` | Graph `name` must be a non-empty string | Error |
| `SV-011` | Graph `version` must be a valid semantic version string | Error |
| `SV-012` | Graph metadata must be valid | Error |
| `SV-013` | Graph `metadata.version` (integer) must be monotonically increasing | Error |
| `SV-014` | Self-loop policy must be respected | Error |

### 5.2 Structural Rule Descriptions

**SV-001: Single Instance**
There must be exactly one Graph instance per KnowledgeOS Kernel.

**SV-002: Valid Lifecycle State**
The Graph must be in a state that permits the operation being validated (see 7.3 §4).

**SV-003: Node ID Uniqueness**
No two Nodes in the Graph may share the same `id`.

**SV-004: Edge ID Uniqueness**
No two Edges in the Graph may share the same `id`.

**SV-005: No Orphaned Edges**
Every Edge must reference valid source and target Nodes. No Edge may exist without valid Node references.

**SV-006: No Duplicate Mappings**
No two Nodes may reference the same Knowledge Object. The 1:1 mapping is enforced.

**SV-007: Non-Negative Node Count**
The Graph's node count must be greater than or equal to zero.

**SV-008: Non-Negative Edge Count**
The Graph's edge count must be greater than or equal to zero.

**SV-009: Graph ID**
The Graph's `id` must be a valid UUID.

**SV-010: Graph Name**
The Graph's `name` must be a non-empty string.

**SV-011: Graph Version**
The Graph's `version` must be a valid semantic version string (e.g., `1.0.0`).

**SV-012: Graph Metadata**
The Graph's `metadata` must conform to the metadata contract defined in Document 7.2 §7.

**SV-013: Monotonic Metadata Version**
The Graph's `metadata.version` (integer counter) must never decrease.

**SV-014: Self-Loop Policy**
If the Graph is configured to disallow self-loops, no Edge may have `sourceId = targetId`.

---

## 6. Entity Validation

Entity validation ensures individual Nodes and Edges conform to their contracts.

### 6.1 Node Validation Rules

| Rule ID | Rule | Severity |
|---------|------|----------|
| `NV-001` | Node must have a valid UUID `id` | Error |
| `NV-002` | Node must have a valid UUID `objectId` | Error |
| `NV-003` | Node must reference an existing Knowledge Object | Error |
| `NV-004` | Node must have a `labels` set (may be empty) | Error |
| `NV-005` | Node must have a `properties` map (may be empty) | Error |
| `NV-006` | Node must have valid `metadata` | Error |
| `NV-007` | Node labels must be non-empty strings | Error |
| `NV-008` | Node property keys must be non-empty strings | Error |
| `NV-009` | Node property values must be JSON-serializable | Error |
| `NV-010` | Node metadata version must be a positive integer | Error |
| `NV-011` | Node metadata timestamps must be valid ISO 8601 | Error |
| `NV-012` | Node must not reference itself as its own Knowledge Object | Error |

### 6.2 Edge Validation Rules

| Rule ID | Rule | Severity |
|---------|------|----------|
| `EV-001` | Edge must have a valid UUID `id` | Error |
| `EV-002` | Edge must have a valid UUID `sourceId` | Error |
| `EV-003` | Edge must have a valid UUID `targetId` | Error |
| `EV-004` | Edge must reference an existing source Node | Error |
| `EV-005` | Edge must reference an existing target Node | Error |
| `EV-006` | Edge must have a valid `type` (non-empty string) | Error |
| `EV-007` | Edge must have a `labels` set (may be empty) | Error |
| `EV-008` | Edge must have a `properties` map (may be empty) | Error |
| `EV-009` | Edge must have valid `metadata` | Error |
| `EV-010` | Edge labels must be non-empty strings | Error |
| `EV-011` | Edge property keys must be non-empty strings | Error |
| `EV-012` | Edge property values must be JSON-serializable | Error |
| `EV-013` | Edge metadata version must be a positive integer | Error |
| `EV-014` | Edge metadata timestamps must be valid ISO 8601 | Error |

### 6.3 Label Validation Rules

| Rule ID | Rule | Severity |
|---------|------|----------|
| `LV-001` | Label must be a non-empty string | Error |
| `LV-002` | Label must not contain control characters | Warning |
| `LV-003` | Label must not exceed maximum length | Warning |
| `LV-004` | Label set must not contain duplicates | Error |

### 6.4 Property Validation Rules

| Rule ID | Rule | Severity |
|---------|------|----------|
| `PV-001` | Property key must be a non-empty string | Error |
| `PV-002` | Property key must not exceed maximum length | Warning |
| `PV-003` | Property value must be JSON-serializable | Error |
| `PV-004` | Property value must not contain circular references | Error |
| `PV-005` | Property map must not exceed maximum size | Warning |

---

## 7. Transaction Validation

Transaction validation ensures mutations are collectively valid before commit.

### 7.1 Transaction Pre-Conditions

| Rule ID | Rule | Severity |
|---------|------|----------|
| `TV-001` | Graph must be in Active state | Error |
| `TV-002` | A Transaction must be open | Error |
| `TV-003` | Participant must be registered | Error |
| `TV-004` | Only one Transaction may be open at a time | Error |

### 7.2 Transaction Mutation Validation

| Rule ID | Rule | Severity |
|---------|------|----------|
| `TV-005` | `addNode` requires valid `objectId` | Error |
| `TV-006` | `addNode` requires no existing Node for this Object | Error |
| `TV-007` | `addEdge` requires valid `sourceId` and `targetId` | Error |
| `TV-008` | `addEdge` requires existing source and target Nodes | Error |
| `TV-009` | `addEdge` requires valid `type` | Error |
| `TV-010` | `updateNodeProperties` requires existing Node | Error |
| `TV-011` | `updateEdgeProperties` requires existing Edge | Error |
| `TV-012` | `removeNode` requires existing Node | Error |
| `TV-013` | `removeEdge` requires existing Edge | Error |
| `TV-014` | `removeNode` must cascade to associated Edges | Error |

### 7.3 Transaction Post-Conditions

| Rule ID | Rule | Severity |
|---------|------|----------|
| `TV-015` | After commit, no orphaned Edges may exist | Error |
| `TV-016` | After commit, Node-Object 1:1 mapping must hold | Error |
| `TV-017` | After commit, all metadata must be updated | Error |
| `TV-018` | After commit, Graph version must be incremented | Error |

### 7.4 Transaction Integrity

| Rule ID | Rule | Severity |
|---------|------|----------|
| `TV-019` | All mutations within a Transaction must be atomic | Error |
| `TV-020` | Rollback must revert all mutations completely | Error |
| `TV-021` | Rollback must not emit events | Error |
| `TV-022` | Commit must emit events for all mutations | Error |

---

## 8. Query Validation

Query validation ensures queries are well-formed before execution.

### 8.1 Query Pre-Conditions

| Rule ID | Rule | Severity |
|---------|------|----------|
| `QV-001` | Graph must be in Active or Ready state | Error |
| `QV-002` | Query type must be valid | Error |
| `QV-003` | Query parameters must match the query type | Error |

### 8.2 Lookup Query Validation

| Rule ID | Rule | Severity |
|---------|------|----------|
| `QV-025` | Lookup query `id` must be a valid UUID | Error |

### 8.3 Traversal Query Validation

| Rule ID | Rule | Severity |
|---------|------|----------|
| `QV-004` | Seeds must be non-empty set of valid UUIDs | Error |
| `QV-005` | Direction must be `outgoing`, `incoming`, or `both` | Error |
| `QV-006` | `maxDepth` must be a positive integer | Error |
| `QV-007` | `maxDepth` must not exceed system maximum | Error |
| `QV-008` | `maxResults` must be a positive integer | Error |
| `QV-009` | `maxResults` must not exceed system maximum | Error |

### 8.4 Path Query Validation

| Rule ID | Rule | Severity |
|---------|------|----------|
| `QV-010` | `source` must be a valid UUID | Error |
| `QV-011` | `target` must be a valid UUID | Error |
| `QV-012` | `maxDepth` must be a positive integer | Error |
| `QV-013` | `mode` must be `shortest`, `all`, `first`, or `exists` | Error |
| `QV-014` | Cyclic path queries must specify `maxDepth` | Error |

### 8.5 Neighborhood Query Validation

| Rule ID | Rule | Severity |
|---------|------|----------|
| `QV-015` | `nodeId` must be a valid UUID | Error |
| `QV-016` | `depth` must be a positive integer | Error |
| `QV-017` | `depth` must not exceed system maximum | Error |

### 8.6 Pattern Query Validation

| Rule ID | Rule | Severity |
|---------|------|----------|
| `QV-018` | Pattern must contain at least one Node pattern | Error |
| `QV-019` | Pattern Node patterns must have valid structure | Error |
| `QV-020` | Pattern Edge patterns must reference valid Node patterns | Error |
| `QV-021` | Variable bindings must reference pattern elements | Error |

### 8.7 Filter Validation

| Rule ID | Rule | Severity |
|---------|------|----------|
| `QV-022` | Filter operator must be valid for the entity type | Error |
| `QV-023` | Filter key must reference an existing property or label | Warning |
| `QV-024` | Filter value must be compatible with the operator | Error |

### 8.8 Projection Validation

| Rule ID | Rule | Severity |
|---------|------|----------|
| `QV-026` | Projection fields must reference valid entity properties | Warning |
| `QV-027` | Projection must not contain duplicate fields | Warning |

### 8.9 Ordering Validation

| Rule ID | Rule | Severity |
|---------|------|----------|
| `QV-028` | `orderBy` field must reference a valid entity property | Error |
| `QV-029` | `orderBy` direction must be `asc` or `desc` | Error |

### 8.10 Limit Validation

| Rule ID | Rule | Severity |
|---------|------|----------|
| `QV-030` | `limit` must be a positive integer | Error |
| `QV-031` | `limit` must not exceed system maximum | Error |

---

## 9. Event Validation

Event validation ensures emitted events conform to contracts.

### 9.1 Event Contract Validation

| Rule ID | Rule | Severity |
|---------|------|----------|
| `XV-001` | Event must have a valid UUID `eventId` | Error |
| `XV-002` | Event must have a valid `eventType` from the taxonomy | Error |
| `XV-003` | Event must have a valid ISO 8601 `timestamp` | Error |
| `XV-004` | Event must have a valid UUID `graphId` | Error |
| `XV-005` | Event must have a valid `payload` | Error |
| `XV-006` | Event must have valid `metadata` | Error |

### 9.2 Event Metadata Validation

| Rule ID | Rule | Severity |
|---------|------|----------|
| `XV-007` | `causationId` must be a valid UUID | Error |
| `XV-008` | `correlationId` must be a valid UUID | Error |
| `XV-009` | `schemaVersion` must be a valid version string | Error |
| `XV-010` | `emittedAt` must be valid ISO 8601 | Error |

### 9.3 Event Payload Validation

| Rule ID | Rule | Severity |
|---------|------|----------|
| `XV-011` | `NodeCreated` payload must include `nodeId`, `objectId` | Error |
| `XV-012` | `NodeUpdated` payload must include `nodeId`, `changedProperties` | Error |
| `XV-013` | `NodeDeleted` payload must include `nodeId`, `cascadeEdges` | Error |
| `XV-014` | `EdgeCreated` payload must include `edgeId`, `sourceId`, `targetId`, `type` | Error |
| `XV-015` | `EdgeUpdated` payload must include `edgeId`, `changedProperties` | Error |
| `XV-016` | `EdgeDeleted` payload must include `edgeId`, `sourceId`, `targetId`, `type` | Error |

### 9.4 Event Payload Validation (Extended)

| Rule ID | Rule | Severity |
|---------|------|----------|
| `XV-021` | `LabelAdded` payload must include `entityId`, `entityType`, `label` | Error |
| `XV-022` | `LabelRemoved` payload must include `entityId`, `entityType`, `label` | Error |
| `XV-023` | `TransactionStarted` payload must include `transactionId`, `participantId` | Error |
| `XV-024` | `TransactionCommitted` payload must include `transactionId`, `participantId`, `mutationCount`, `duration` | Error |
| `XV-025` | `TransactionRolledBack` payload must include `transactionId`, `participantId`, `reason` | Error |
| `XV-026` | `ParticipantRegistered` payload must include `participantId` | Error |
| `XV-027` | `ParticipantDeregistered` payload must include `participantId` | Error |
| `XV-028` | `GraphInitialized` payload must include `graphId`, `config` | Error |
| `XV-029` | `GraphActivated` payload must include `graphId` | Error |
| `XV-030` | `GraphSuspended` payload must include `graphId` | Error |
| `XV-031` | `GraphShuttingDown` payload must include `graphId` | Error |
| `XV-032` | `GraphStopped` payload must include `graphId` | Error |
| `XV-033` | `GraphError` payload must include `graphId`, `error` | Error |

### 9.5 Event Ordering Validation

| Rule ID | Rule | Severity |
|---------|------|----------|
| `XV-017` | Events within a Transaction must be ordered by mutation sequence | Error |
| `XV-018` | Entity events must be ordered by version | Error |
| `XV-019` | Events must only be created for committed mutations | Error |
| `XV-020` | Rolled-back mutations must not produce events | Error |

---

## 10. Validation Lifecycle

### 10.1 When Validation Occurs

| Phase | Validation Point | Layers |
|-------|-----------------|--------|
| Pre-Mutation | Before applying any mutation | Entity, Transaction |
| Pre-Commit | Before committing a Transaction | Structural, Entity, Transaction |
| Pre-Query | Before executing a query | Query |
| Post-Commit | After committing (for event validation) | Event |
| Periodic | On-demand full graph validation | Structural, Entity |

### 10.2 Validation Pipeline

```
Operation Request
       ↓
[Pre-Validation]
    ├── Query Validation (if query)
    ├── Entity Validation (if mutation)
    └── Transaction Validation (if mutation)
       ↓
[Execution]
    └── Apply mutation (if validation passed)
       ↓
[Post-Validation]
    ├── Structural Validation (pre-commit)
    ├── Event Validation (post-commit)
    └── Full Graph Validation (periodic)
```

### 10.3 Validation Timing Rules

- Pre-validation must complete before execution begins.
- Pre-commit validation must complete before Transaction commits.
- Post-commit validation is advisory — it does not block commit.
- Periodic validation is for monitoring and diagnostics.

---

## 11. Validation Result Model

### 11.1 Result Structure

Every validation produces a result object:

```json
{
  "status": "Valid | Invalid",
  "violations": [],
  "summary": {
    "totalRules": 135,
    "passed": 128,
    "failed": 0,
    "warnings": 7
  }
}
```

### 11.2 Violation Structure

Each violation includes:

```json
{
  "ruleId": "SV-005",
  "severity": "Error | Warning | Info",
  "message": "Orphaned Edge detected: edge E1 references non-existent Node N99",
  "entityId": "E1",
  "entityType": "Edge",
  "context": {}
}
```

### 11.3 Severity Levels

| Severity | Description | Impact |
|----------|-------------|--------|
| `Error` | Violates an architectural invariant | Blocks operation |
| `Warning` | Violates a best practice or recommended constraint | Does not block; logged for review |
| `Info` | Informational observation | Does not block; for diagnostics |

### 11.4 Status Semantics

| Status | Meaning |
|--------|---------|
| `Valid` | All Error-level rules passed. Warnings may exist. |
| `Invalid` | At least one Error-level rule failed. |

### 11.5 Result Composition

Validation results are **composable**:

- The result of a composite validation set is the union of all individual results.
- If any individual result is `Invalid`, the composite result is `Invalid`.
- Warnings do not affect the overall `Valid` status.

---

## 12. Validation Constraints

### VC-1: Validation is Side-Effect Free

Validation never modifies graph state. It reads state to evaluate rules but never writes state.

### VC-2: Validation is Deterministic

For a given input, validation always produces the same output.

### VC-3: Validation Precedes Mutation

All validation must complete before any mutation is applied.

### VC-4: No Partial Mutation on Failure

If validation fails, no part of the mutation is applied.

### VC-5: Validation is Exhaustive

All applicable rules are checked. No rule is skipped.

### VC-6: Validation Results are Reproducible

The same graph state and operation always produce the same validation result.

### VC-7: Validation is Transport-Independent

Validation rules are logical. They do not assume any transport or storage mechanism.

### VC-8: Validation Failures are Classified

Every failure includes a severity level and a reference to the violated rule.

### VC-9: Validation is Composable

Individual rules may be combined into composite validation sets.

### VC-10: Validation is Layered

Different rules apply at different layers (Structural, Entity, Transaction, Query, Event).

---

## 13. Future Extensibility

### 13.1 Domain-Specific Validation

Future versions may support Domain-specific validation rules that extend the base rules without modifying them.

### 13.2 Custom Rule Engines

Future versions may support pluggable validation rule engines for specialized validation logic.

### 13.3 Validation Policies

Future versions may support configurable validation policies (e.g., strict vs. lenient mode).

### 13.4 Async Validation

Future versions may support asynchronous validation for long-running validation checks.

### 13.5 Validation Caching

Future versions may support caching validation results for repeated queries.

### 13.6 Validation Analytics

Future versions may support analytics over validation results for monitoring graph health.

---

## Appendix A: Validation Rule Count

| Layer | Rules |
|-------|-------|
| Structural | 14 |
| Entity (Node) | 12 |
| Entity (Edge) | 14 |
| Entity (Label) | 4 |
| Entity (Property) | 5 |
| Transaction | 22 |
| Query | 31 |
| Event | 33 |
| **Total** | **135** |

---

## Appendix B: Validation Rule Summary by Severity

| Severity | Count |
|----------|-------|
| Error | 128 |
| Warning | 7 |
| Info | 0 |
| **Total** | **135** |

---

*End of Document 7.7 — Knowledge Graph Validation Specification*
