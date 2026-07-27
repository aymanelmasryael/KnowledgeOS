# Knowledge Graph Runtime Specification

**Document Status:** Approved — 2026-07-27  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** Ayman Elmasry  
**Scope:** Knowledge Graph Layer — Runtime Behavior Only  
**Part of:** Phase 7 — Knowledge Graph Specification  
**Depends On:** Document 7.1 (Architecture), Document 7.2 (Data Model)

---

## Table of Contents

1. Purpose
2. Runtime Overview
3. Runtime Responsibilities
4. Graph Lifecycle
5. Registration Lifecycle
6. Mutation Pipeline
7. Transaction Model
8. Consistency Enforcement
9. Runtime State Model
10. Runtime Services
11. Runtime Constraints
12. Future Extensibility

---

## 1. Purpose

This document answers a single question:

> **How does the Knowledge Graph data model operate at runtime?**

It defines the behavioral semantics of the Knowledge Graph — the lifecycle of the graph and its entities, the mutation pipeline, the transaction model, and the consistency enforcement mechanisms.

This document is **purely behavioral**. It defines how things happen, not what things are (7.2), not how consumers interact (7.4), not how queries execute (7.5), not what events are emitted (7.6), and not what validation rules apply (7.7).

---

## 2. Runtime Overview

The Knowledge Graph Runtime is the **sole execution authority** for all graph mutations. It is a state machine that governs the lifecycle of the graph, enforces structural integrity, and ensures transactional consistency.

### 2.1 Runtime Position

```
Knowledge Object Runtime
        ↓
Knowledge Graph (Model)        ← 7.2 defines structure
        ↓
Knowledge Graph Runtime         ← THIS DOCUMENT defines behavior
        ↓
Domains / Engines
```

The Runtime sits between the Data Model (7.2) and the consumers (Domains/Engines). All graph operations pass through the Runtime.

### 2.2 Runtime Nature

The Runtime is a **state machine**. It maintains explicit state for:

- The Graph instance itself
- Each Node
- Each Edge
- Each active Transaction

State transitions are well-defined and atomic. The Runtime never enters an undefined state.

### 2.3 Runtime Authority

The Runtime is the **only component** permitted to:

- Create Nodes and Edges
- Modify Node and Edge properties
- Delete Nodes and Edges
- Start, commit, and rollback Transactions
- Enforce consistency rules
- Emit graph events

No other component may perform these operations directly.

---

## 3. Runtime Responsibilities

The Runtime is responsible for exactly the following:

### 3.1 Graph Lifecycle Management

- Initializing the Graph instance
- Loading graph state (when persistence is integrated)
- Activating the Graph for operations
- Shutting down the Graph gracefully
- Managing state transitions throughout the lifecycle

### 3.2 Entity Lifecycle Management

- Creating Nodes from Knowledge Object references
- Creating Edges between Nodes
- Updating Properties on Nodes and Edges
- Deleting Nodes (and cascading to Edges)
- Deleting Edges
- Managing Labels on Nodes and Edges

### 3.3 Transaction Management

- Beginning Transactions
- Accumulating mutations within a Transaction
- Committing Transactions atomically
- Rolling back Transactions on failure
- Ensuring isolation between concurrent Transactions

### 3.4 Consistency Enforcement

- Validating referential integrity before commit
- Enforcing Node-Knowledge Object correspondence
- Detecting orphaned Edges
- Enforcing structural rules defined in 7.2
- Rejecting mutations that violate constraints

### 3.5 Registration Management

- Registering participants (Domains, Engines) that interact with the Graph
- Tracking active participants
- Deregistering participants on disconnect

### 3.6 Event Coordination

- Emitting events for graph mutations (delegated to Event Emitter)
- Coordinating event emission with Transaction boundaries

---

## 4. Graph Lifecycle

The Graph instance follows a well-defined lifecycle.

### 4.1 Lifecycle States

```
Created → Initializing → Ready → Active → ShuttingDown → Stopped
                         ↑
                         └── Suspended (temporary, returns to Ready)
```

### 4.2 Lifecycle Transitions

| From | To | Trigger | Description |
|------|-----|---------|-------------|
| — | Created | System startup | Graph instance is allocated |
| Created | Initializing | `init()` called | Graph is being prepared for use |
| Initializing | Ready | Init complete | Graph is loaded and structurally valid |
| Ready | Active | `activate()` called | Graph is open for mutations and queries |
| Active | Ready | `suspend()` called | Graph temporarily pauses operations |
| Ready | Active | `activate()` called | Graph resumes operations |
| Active | ShuttingDown | `shutdown()` called | Graph begins graceful shutdown |
| ShuttingDown | Stopped | Shutdown complete | Graph is fully stopped |
| Any | Error | Fatal error | Graph enters error state (see 4.3) |

### 4.3 Error State

- A fatal error at any state transitions the Graph to **Error**.
- From Error, the Graph may be **recovered** (if recoverable) or **stopped**.
- Error state is not shown in the primary lifecycle for clarity but is always available.

### 4.4 Lifecycle Rules

- A Graph cannot accept mutations unless in **Active** state.
- A Graph can accept read operations in **Ready** and **Active** states.
- A Graph cannot be initialized twice.
- A Stopped Graph cannot be restarted (a new instance must be created).

---

## 5. Registration Lifecycle

The Runtime manages registration of participants that interact with the Graph.

### 5.1 Participant Definition

A **participant** is any Domain, Engine, or service that performs graph operations.

### 5.2 Participant States

```
Registered → Active → Deregistered
```

### 5.3 Registration Operations

| Operation | Description |
|-----------|-------------|
| `register(participantId, metadata)` | Add a participant to the Graph |
| `activate(participantId)` | Mark participant as actively using the Graph |
| `deregister(participantId)` | Remove participant from the Graph |

### 5.4 Registration Rules

- A participant must be registered before performing mutations.
- A participant may be registered before the Graph is Active (for setup).
- Deregistering a participant does not affect its existing Nodes or Edges.
- Multiple participants may be registered simultaneously.
- Registration is not transactional (it is a Runtime-level operation).

---

## 6. Mutation Pipeline

All graph mutations follow a defined pipeline.

### 6.1 Mutation Definition

A **mutation** is any operation that changes graph structure or state:

- `addNode(objectId, labels, properties)`
- `addEdge(sourceId, targetId, type, labels, properties)`
- `updateNodeProperties(nodeId, properties)`
- `updateEdgeProperties(edgeId, properties)`
- `addNodeLabel(nodeId, label)`
- `removeNodeLabel(nodeId, label)`
- `addEdgeLabel(edgeId, label)`
- `removeEdgeLabel(edgeId, label)`
- `removeNode(nodeId)`
- `removeEdge(edgeId)`

### 6.2 Mutation Pipeline Stages

Every mutation passes through the following stages:

```
1. Pre-condition Check
   ↓
2. Mutation Application
   ↓
3. Consistency Validation
   ↓
4. Metadata Update
   ↓
5. Event Emission (deferred to commit)
```

### 6.3 Stage Descriptions

**Stage 1: Pre-condition Check**
- Verify the Graph is in **Active** state.
- Verify a Transaction is open.
- Verify the participant is registered.
- Verify referenced entities exist (e.g., source Node for Edge creation).

**Stage 2: Mutation Application**
- Apply the structural change to the in-memory graph.
- The change is **not yet committed** — it exists only within the current Transaction.

**Stage 3: Consistency Validation**
- Validate that the mutation does not violate structural rules (Section 8).
- If validation fails, the mutation is rejected and the Transaction may be rolled back.

**Stage 4: Metadata Update**
- Update `modifiedAt`, `modifiedBy`, and `version` on the affected entity.
- Metadata updates are part of the same Transaction.

**Stage 5: Event Emission (Deferred)**
- Events are **not emitted during mutation**.
- Events are emitted **after Transaction commit**.
- This ensures that events only reflect committed state.

### 6.4 Mutation Rules

- Mutations are only permitted within an open Transaction.
- Mutations are only permitted when the Graph is Active.
- A failed pre-condition check aborts the mutation without side effects.
- A failed consistency check aborts the mutation and may abort the Transaction.

---

## 7. Transaction Model

The Runtime enforces transactional consistency for all mutations.

### 7.1 Transaction Definition

A **Transaction** is an atomic unit of graph mutation. All mutations within a Transaction either complete fully or roll back entirely.

### 7.2 Transaction States

```
Inactive → Open → Committing → Committed
              ↓
           RollingBack → RolledBack
```

### 7.3 Transaction Lifecycle

| Operation | Description |
|-----------|-------------|
| `beginTransaction()` | Opens a new Transaction. Mutations may now be applied. |
| `commit()` | Validates all mutations, applies them atomically, emits events. |
| `rollback()` | Discards all mutations in the current Transaction. Graph reverts to pre-transaction state. |

### 7.4 Transaction Rules

- Only **one Transaction** may be open at a time per Graph instance.
- A Transaction must be committed or rolled back before a new one can begin.
- If any mutation fails consistency validation, the Transaction enters **RollingBack** state.
- On rollback, all mutations in the Transaction are discarded.
- On commit, all mutations are applied atomically — either all succeed or all fail.
- Transactions are **serial** (not concurrent) within a single Graph instance.

### 7.5 Rollback Semantics

- Rollback reverts the Graph to its state at the time `beginTransaction()` was called.
- Rollback discards all mutations, including metadata updates.
- Rollback does not emit events.
- Rollback does not affect previously committed state.
- After rollback, the Graph remains in **Active** state and may accept new Transactions.

### 7.6 Commit Semantics

- Commit applies all mutations atomically.
- Commit updates metadata for all affected entities.
- Commit emits events for all committed mutations.
- Commit is the only point at which external observers can see the mutations.
- After commit, the Graph is **Consistent** (assuming all validations passed).

---

## 8. Consistency Enforcement

The Runtime enforces structural consistency at all times.

### 8.1 Consistency Rules

The following rules are enforced by the Runtime:

| Rule | Description | Source |
|------|-------------|--------|
| R1 | Node must reference a valid Knowledge Object | 7.2 §9.2 |
| R2 | Edge must reference valid source and target Nodes | 7.2 §9.4 |
| R3 | Node-Object mapping is 1:1 | 7.2 §9.2 |
| R4 | Deleting a Node cascades to its Edges | 7.2 §9.4 |
| R5 | Deleting a Knowledge Object cascades to its Node and Edges | 7.2 §9.4 |
| R6 | Self-loop policy is respected | 7.2 §9.5 |
| R7 | No orphaned Edges exist after mutation | 7.2 §9.4 |

### 8.2 Consistency Pipeline

Consistency is enforced at two points:

1. **Mutation-time validation** (within the Mutation Pipeline, Stage 3)
2. **Pre-commit validation** (before Transaction commit)

Mutation-time validation catches immediate violations. Pre-commit validation catches cumulative violations across multiple mutations within a Transaction.

### 8.3 Cascade Rules

When a Node is deleted:

1. Identify all Edges where `sourceId = nodeId` or `targetId = nodeId`.
2. Remove all identified Edges.
3. Remove the Node.
4. Update metadata on the Graph.

When a Knowledge Object is deleted:

1. Identify the corresponding Node (if any).
2. Execute Node deletion cascade (as above).
3. The Knowledge Object reference in the Node becomes invalid — the Node must be removed first.

### 8.4 Consistency Failure Handling

- If a consistency rule is violated during mutation, the mutation is rejected.
- If a consistency rule is violated during pre-commit, the Transaction is rolled back.
- Consistency failures do not leave the Graph in an inconsistent state.
- Consistency failures emit error information (not events).

---

## 9. Runtime State Model

The Runtime maintains state for itself, the Graph, and all entities.

### 9.1 Runtime-Level State

| State | Description |
|-------|-------------|
| `status` | Current lifecycle state of the Graph (Created, Initializing, Ready, Active, ShuttingDown, Stopped, Error) |
| `participantCount` | Number of registered participants |
| `activeTransaction` | Reference to the currently open Transaction (or null) |

### 9.2 Graph-Level State

| State | Description |
|-------|-------------|
| `nodeCount` | Total number of Nodes in the Graph |
| `edgeCount` | Total number of Edges in the Graph |
| `version` | Monotonic version counter for the Graph |
| `lastCommittedAt` | Timestamp of the last successful commit |

### 9.3 Entity-Level State

Each Node and Edge maintains:

| State | Description |
|-------|-------------|
| `metadata.version` | Monotonic version counter for this entity |
| `metadata.modifiedAt` | Timestamp of last modification |
| `labels` | Current set of Labels |
| `properties` | Current Property map |

### 9.4 State Transitions

All state transitions are **atomic** and **irreversible** within a Transaction:

- Node creation: adds a Node to the Graph.
- Node deletion: removes a Node and cascades to Edges.
- Edge creation: adds an Edge to the Graph.
- Edge deletion: removes an Edge.
- Property update: replaces a Property value.
- Label addition: adds a Label to a set.
- Label removal: removes a Label from a set.

---

## 10. Runtime Services

The Runtime exposes or internally uses the following services.

### 10.1 Lifecycle Service

Manages the Graph lifecycle states (Created → Initializing → Ready → Active → ShuttingDown → Stopped).

### 10.2 Mutation Service

Executes mutations through the Mutation Pipeline. Applies structural changes within Transaction boundaries.

### 10.3 Transaction Service

Manages Transaction lifecycle (begin, commit, rollback). Enforces single-Transaction rule.

### 10.4 Consistency Service

Enforces structural rules. Performs mutation-time and pre-commit validation. Manages cascade operations.

### 10.5 Registration Service

Manages participant registration, activation, and deregistration.

### 10.6 Event Emitter

Emits events for committed mutations. Manages event subscription. (Event schemas defined in Document 7.6.)

### 10.7 Service Interaction

```
┌─────────────────────────────────────────┐
│           Knowledge Graph Runtime        │
│                                          │
│  ┌──────────────┐  ┌─────────────────┐  │
│  │   Lifecycle   │  │   Transaction   │  │
│  │   Service     │  │   Service       │  │
│  └──────────────┘  └─────────────────┘  │
│                                          │
│  ┌──────────────┐  ┌─────────────────┐  │
│  │   Mutation   │  │   Consistency   │  │
│  │   Service    │  │   Service       │  │
│  └──────────────┘  └─────────────────┘  │
│                                          │
│  ┌──────────────┐  ┌─────────────────┐  │
│  │ Registration │  │   Event         │  │
│  │   Service    │  │   Emitter       │  │
│  └──────────────┘  └─────────────────┘  │
│                                          │
└─────────────────────────────────────────┘
```

---

## 11. Runtime Constraints

These constraints apply specifically to the Runtime behavior.

### RTC-1: Runtime is the Sole Mutator

No component other than the Runtime may modify graph state. All mutations flow through the Mutation Pipeline.

### RTC-2: Transactional Atomicity

All mutations within a Transaction are atomic. Partial commits are never permitted.

### RTC-3: Single Transaction

Only one Transaction may be open at a time per Graph instance. Concurrent Transactions are not supported.

### RTC-4: Event Deferral

Events are emitted only after Transaction commit. No events are emitted during mutation or on rollback.

### RTC-5: Cascade Integrity

Deleting a Node always cascades to its Edges. No orphaned Edges are permitted.

### RTC-6: State Machine Integrity

The Runtime may only transition between well-defined states. Invalid state transitions are rejected.

### RTC-7: No Bypass

No component may bypass the Mutation Pipeline to modify graph state directly.

### RTC-8: Consistency Before Commit

All consistency rules must pass before a Transaction can commit. A failed validation triggers rollback.

### RTC-9: Rollback Purity

Rollback reverts the Graph to its exact pre-transaction state. No partial rollback effects are permitted.

### RTC-10: Metadata Atomicity

Metadata updates are part of the same Transaction as the mutation they describe. They commit or rollback together.

---

## 12. Future Extensibility

The Runtime design accommodates future growth.

### 12.1 Concurrent Transactions

Future versions may support concurrent Transactions with isolation levels (e.g., optimistic locking). The current serial model is a safe starting point.

### 12.2 Transaction Nesting

Future versions may support nested Transactions (savepoints) for complex multi-step operations.

### 12.3 Distributed Transactions

Future versions may support distributed Transactions across multiple Graph instances.

### 12.4 Event Sourcing

The Runtime may support event-sourced persistence, where graph state is reconstructed from committed events.

### 12.5 Plugin Hooks

Future versions may support pre-mutation and post-mutation hooks for Domain-specific behavior without violating domain agnosticism.

### 12.6 Versioned Snapshots

The Runtime may support creating versioned snapshots at commit points for time-travel queries.

---

## Appendix A: Runtime State Transition Table

| Current State | Allowed Transitions | Conditions |
|---------------|---------------------|------------|
| Created | Initializing | `init()` called |
| Created | Error | Fatal initialization failure |
| Initializing | Ready | Initialization complete |
| Initializing | Error | Fatal initialization failure |
| Ready | Active | `activate()` called |
| Ready | ShuttingDown | `shutdown()` called |
| Active | Ready | `suspend()` called |
| Active | ShuttingDown | `shutdown()` called |
| Active | Error | Fatal runtime error |
| ShuttingDown | Stopped | Shutdown complete |
| ShuttingDown | Error | Fatal shutdown error |
| Error | Stopped | Unrecoverable error |
| Error | Ready | Recovery successful |
| Stopped | — | Terminal state |

---

## Appendix B: Mutation Pipeline Detail

```
Mutation Request
       ↓
[1. Pre-condition Check]
    ├── Graph state = Active? → FAIL if not
    ├── Transaction open? → FAIL if not
    ├── Participant registered? → FAIL if not
    └── Referenced entities exist? → FAIL if not
       ↓
[2. Mutation Application]
    └── Apply structural change to in-memory graph (not yet committed)
       ↓
[3. Consistency Validation]
    ├── All structural rules pass? → FAIL if not
    └── Cascade operations needed? → Queue cascade mutations
       ↓
[4. Metadata Update]
    └── Update modifiedAt, modifiedBy, version
       ↓
[5. Event Emission]
    └── Queue event (not yet emitted — deferred to commit)
       ↓
[6. Awaiting Commit or Rollback]
    ├── Commit → Apply all changes, emit all events
    └── Rollback → Discard all changes, discard all events
```

---

---

## Revision Notes

**Approved:** 2026-07-27

**Minor Recommendations (Non-blocking):**

1. **Explicit Read Path:** Clarify that read operations bypass transaction buffering or specify their visibility relative to active transactions.
2. **Internal vs External State:** Distinguish externally observable runtime state from internal execution state in future revisions.
3. **Runtime Context:** Consider introducing a dedicated `RuntimeContext` object encapsulating active transaction, participant identity, execution metadata, and execution options.

---

*End of Document 7.3 — Knowledge Graph Runtime Specification*
