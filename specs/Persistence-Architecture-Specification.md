# Persistence Architecture Specification

**Document Status:** Ready for Architectural Review  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** Ayman Elmasry  
**Scope:** Persistence Layer — Architecture Only  
**Part of:** Phase 8 — Persistence Specification  
**Depends On:** Document 7.1 (Graph Architecture), Document 7.2 (Graph Data Model), Document 7.3 (Graph Runtime)

---

## Table of Contents

1. Purpose
2. Architectural Position
3. Responsibilities
4. Non-Responsibilities
5. Design Principles
6. Design Constraints
7. Persistence Model
8. Storage Backend Abstraction
9. Serialization Contract
10. Persistence Pipeline
11. Transaction Persistence
12. Recovery Model
13. Integration with Knowledge Graph Runtime
14. Error Taxonomy
15. Future Extensibility

---

## 1. Purpose

This document defines the **architectural role** of the Persistence layer within KnowledgeOS.

The Persistence layer is responsible for **durability** — ensuring that Knowledge Graph state survives process termination and can be faithfully reconstructed.

This document answers:

> **"What does persistence mean for the Knowledge Graph, and where does it sit in the architecture?"**

It defines responsibilities, principles, constraints, and integration points — not storage engine implementations.

---

## 2. Architectural Position

The Persistence layer sits **below** the Knowledge Graph Runtime and **above** the storage backend:

```
Kernel
  ↓
Knowledge Object
  ↓
Knowledge Object Runtime
  ↓
Knowledge Graph
  ↓
Knowledge Graph Runtime
  ↓
┌─────────────────────┐
│  Persistence Layer  │  ← This document
└─────────────────────┘
  ↓
Storage Backend (IndexedDB, File, Memory, etc.)
```

### 2.1 Layer Relationships

| Relationship | Direction | Nature |
|-------------|-----------|--------|
| Graph Runtime → Persistence | Downward | Runtime delegates durability to Persistence |
| Persistence → Storage Backend | Downward | Persistence delegates I/O to Backend |
| Storage Backend → Persistence | Upward | Backend returns data to Persistence |
| Persistence → Graph Runtime | Upward | Persistence returns loaded state to Runtime |

### 2.2 Dependency Rules

- The Persistence layer depends **only** on the Knowledge Graph Runtime (above) and Storage Backends (below).
- The Persistence layer does **not** depend on any Domain, Engine, or Kernel component.
- Storage Backends do **not** depend on the Persistence layer — they are independent adapters.

---

## 3. Responsibilities

The Persistence layer is responsible for:

| Responsibility | Description |
|---------------|-------------|
| **State Serialization** | Convert in-memory Graph state to a portable format |
| **State Deserialization** | Reconstruct in-memory Graph state from persisted format |
| **Transaction Durability** | Ensure committed transactions are durably stored |
| **Recovery** | Rebuild Graph state from persisted data after process restart |
| **Backend Abstraction** | Provide a uniform interface across different storage backends |
| **Snapshot Management** | Create and manage point-in-time snapshots of Graph state |
| **Event Log Persistence** | Optionally persist committed events for event-sourced recovery |

---

## 4. Non-Responsibilities

The Persistence layer does **not** handle:

| Non-Responsibility | Owner |
|-------------------|-------|
| Graph mutation logic | Knowledge Graph Runtime (Phase 7.3) |
| Query execution | Knowledge Graph Query Layer (Phase 7.5) |
| Event emission logic | Knowledge Graph Runtime (Phase 7.6) |
| Validation rule evaluation | Knowledge Graph Validation (Phase 7.7) |
| Domain-specific serialization | Domain Layer (Phase 10+) |
| Network transport | Public API Layer (Phase 11) |
| Search indexing | Search Engine (Phase 9) |
| Encryption or access control | Security Layer (future) |
| Compression | Storage Backend (future) |

---

## 5. Design Principles

### PP-1: Persistence is Backend-Agnostic

The Persistence layer defines a contract. Storage backends implement it. The layer does not assume any specific storage technology.

### PP-2: Persistence is Transparent to the Runtime

The Knowledge Graph Runtime delegates persistence operations through a defined interface. The Runtime does not know whether state is stored in IndexedDB, files, or memory.

### PP-3: Persistence Preserves Semantic Fidelity

Serialized state must be faithfully reconstructable. No data loss, no semantic drift, no implicit transformations.

### PP-4: Persistence is Atomic at the Transaction Level

A committed Transaction is either fully persisted or not persisted at all. Partial persistence of a Transaction is not permitted.

### PP-5: Persistence is Idempotent

Loading the same persisted state multiple times produces identical in-memory state.

### PP-6: Persistence does not Block Runtime Operations

Persistence operations may be asynchronous. The Runtime may continue processing while persistence is in progress (subject to transaction semantics).

### PP-7: Persistence is Composable

Multiple persistence strategies (snapshot + event log) may be combined without architectural conflict.

### PP-8: Persistence is Extensible

New storage backends, serialization formats, and recovery strategies can be added without modifying the Persistence contract.

---

## 6. Design Constraints

### DC-P1: No Domain Knowledge

The Persistence layer does not understand domain-specific semantics. It stores and retrieves generic Graph structures.

### DC-P2: No Mutation Authority

The Persistence layer does not mutate Graph state. It only reads state for serialization and writes state for durability.

### DC-P3: No Query Execution

The Persistence layer does not execute queries. Queries are handled by the Graph Runtime.

### DC-P4: No Event Emission

The Persistence layer does not emit events. Events are emitted by the Graph Runtime.

### DC-P5: Serialization Format is Canonical

All persistence backends must serialize using the canonical JSON format defined in Document 7.2 §10.

### DC-P6: UUID Identity is Preserved

All UUIDs must be preserved exactly during serialization/deserialization. No reassignment, no generation.

### DC-P7: Metadata is Preserved

All metadata fields (`createdAt`, `createdBy`, `modifiedAt`, `modifiedBy`, `version`, `revision`) must be preserved exactly.

### DC-P8: No Implicit Schema Migration

Schema migration is a deliberate, versioned operation — not an implicit side-effect of loading.

---

## 7. Persistence Model

### 7.1 What is Persisted

The Persistence layer stores the complete state of the Knowledge Graph:

| Entity | Persisted Fields | Notes |
|--------|-----------------|-------|
| Graph | `id`, `name`, `description`, `version`, `properties`, `configuration`, `metadata` | `nodeCount` and `edgeCount` are Runtime-computed denormalized counters — persisted for recovery, not part of the Graph data model (7.2 §2.2) |
| Node | `id`, `objectId`, `labels`, `properties`, `metadata` | Per 7.2 §3.2 |
| Edge | `id`, `sourceId`, `targetId`, `type`, `labels`, `properties`, `metadata` | Per 7.2 §4.2 |
| Participant | `id`, `status`, `registeredAt`, `activatedAt`, `metadata` | `status`: `Registered`, `Active`, or `Deregistered` per 7.3 §5.2 |
| Runtime Counters | `nodeCount`, `edgeCount` | Denormalized counters — reconstructed during recovery |

### 7.2 What is Not Persisted

| Non-Persisted | Reason |
|---------------|--------|
| Active Transaction state | Transactions are transient; only committed state is persisted |
| Runtime lifecycle state | Reconstructed on startup |
| In-flight mutations | Only committed mutations are persisted |
| Event subscriptions | Runtime concern, not persistence concern |

### 7.3 Persistence Scope

```
Persisted State
├── Graph Entity (singleton)
│   └── Including configuration (self-loop policy, etc.)
├── All Nodes (collection)
├── All Edges (collection)
├── Registered Participants (collection)
│   └── Including status (Registered, Active, Deregistered)
├── Runtime Counters (denormalized)
│   └── nodeCount, edgeCount
├── Committed Event Log (optional)
└── Format Version (top-level)
```

---

## 8. Storage Backend Abstraction

### 8.1 Backend Interface

Every storage backend must implement the Persistence Backend contract (detailed in Document 8.4):

```
PersistenceBackend
├── init(config): Promise<void>
├── save(snapshot: PersistenceSnapshot): Promise<SaveResult>
├── load(): Promise<LoadResult>
├── appendEvent(event: PersistedEvent): Promise<AppendEventResult>
├── loadEvents(): Promise<LoadEventsResult>
├── clear(): Promise<ClearResult>
├── health(): Promise<HealthResult>
└── close(): Promise<CloseResult>
```

### 8.2 Backend Implementations

| Backend | Environment | Durability | Use Case |
|---------|-------------|------------|----------|
| `MemoryBackend` | Any | Volatile | Testing, development |
| `IndexedDBBackend` | Browser | Durable | Client-side persistence |
| `FileBackend` | Node.js | Durable | Server-side persistence |
| `NullBackend` | Any | None | Disabling persistence |

### 8.3 Backend Selection

The backend is selected at Graph initialization time and cannot be changed during the Graph lifecycle.

### 8.4 Backend Health

Each backend reports its health status:

```json
{
  "status": "healthy | degraded | unhealthy",
  "backend": "indexeddb | file | memory | null",
  "lastWrite": "ISO 8601 | null",
  "lastRead": "ISO 8601 | null",
  "error": null
}
```

---

## 9. Serialization Contract

### 9.1 Canonical Format

All persistence backends serialize using the canonical JSON format defined in Document 7.2 §10:

- Graph, Node, Edge entities serialized as JSON objects
- UUIDs as lowercase hyphenated strings (RFC 4122)
- Timestamps as ISO 8601 UTC
- Sets serialized as arrays (unordered, unique)
- Maps serialized as JSON objects

### 9.2 Serialization Integrity

- All fields present in the data model must be present in the serialized form.
- No additional fields may be added by the Persistence layer.
- Field types must be preserved exactly.
- Null values must be preserved (not omitted).

### 9.3 Deserialization Integrity

- Deserialized state must be structurally identical to the original in-memory state.
- UUIDs must match exactly.
- Metadata timestamps and versions must match exactly.
- Property values must be JSON-roundtrip safe.

### 9.4 PersistedEvent Type

The `PersistedEvent` type used in the Backend interface is a serialized form of the events defined in Document 7.6:

```json
{
  "eventId": "UUID",
  "eventType": "string",
  "timestamp": "ISO 8601",
  "graphId": "UUID",
  "payload": {},
  "metadata": {
    "causationId": "UUID",
    "correlationId": "UUID",
    "schemaVersion": "string",
    "emittedAt": "ISO 8601"
  }
}
```

### 9.5 Format Version

Every persistence snapshot includes a top-level `formatVersion` field to support future schema migration:

```json
{
  "formatVersion": "1.0.0",
  "graph": {},
  "nodes": [],
  "edges": [],
  "participants": [],
  "counters": {}
}
```

The current format version is `1.0.0`. This version is checked during deserialization. If the persisted version does not match the expected version, a `VERSION_CONFLICT` error is raised.

---

## 10. Persistence Pipeline

### 10.1 Save Pipeline (Runtime → Backend)

```
Graph Runtime (committed state)
       ↓
[Serialization]
    └── Convert entities to canonical JSON
       ↓
[Validation]
    └── Verify serialized data integrity
    └── Entity validation: 7.7 §6 (NV, EV, LV, PV rules)
       ↓
[Backend Write]
    └── Delegate to Storage Backend
       ↓
[Acknowledgment]
    └── Confirm durability
```

### 10.2 Load Pipeline (Backend → Runtime)

```
[Backend Read]
    └── Retrieve persisted snapshot
       ↓
[Deserialization]
    └── Parse canonical JSON to entities
       ↓
[Validation]
    └── Structural validation: 7.7 §5 (SV-001 through SV-014)
    └── Entity validation: 7.7 §6 (NV, EV, LV, PV rules)
    └── Referential integrity: SV-005 (no orphaned Edges), SV-006 (1:1 Node-Object)
       ↓
[Graph Runtime]
    └── Hydrate in-memory state
```

### 10.3 Pipeline Rules

- Serialization must be complete before backend write begins.
- Deserialization must be complete before Runtime hydration begins.
- Validation must pass at every stage.
- Errors at any stage halt the pipeline.

---

## 11. Transaction Persistence

### 11.1 Commit Durability

When a Transaction commits:

1. All mutations are applied to in-memory state.
2. The complete updated Graph state is serialized.
3. The serialized state is written to the Backend.
4. The Backend acknowledges durability.
5. The commit is considered persistent.

### 11.2 Durability Modes

| Mode | Description | Trade-off |
|------|-------------|-----------|
| `immediate` | Write to Backend on every commit | Maximum durability, highest latency |
| `deferred` | Write to Backend asynchronously after commit | Lower latency, risk of data loss on crash |
| `snapshot` | Write to Backend at explicit snapshot points | Configurable durability, manual control |

### 11.3 Event Log Persistence (Optional)

In addition to full snapshots, the Persistence layer may maintain an event log:

- Each committed Transaction produces a sequence of events.
- Events are appended to the Backend's event log.
- On recovery, events can be replayed to reconstruct state.

### 11.4 Snapshot vs. Event Log

| Strategy | Write Pattern | Read Pattern | Use Case |
|----------|--------------|--------------|----------|
| Snapshot | Full state on each commit | Single read | Simple, fast recovery |
| Event Log | Append events on each commit | Replay all events | Audit trail, time-travel |
| Hybrid | Periodic snapshots + event log | Load latest snapshot + replay events | Balance of speed and audit |

---

## 12. Recovery Model

### 12.1 Recovery Trigger

Recovery is triggered when:

- The Knowledge Graph Runtime initializes.
- The Backend reports stale or missing state.
- A crash recovery is requested.

### 12.2 Recovery Pipeline

```
[Backend Read]
    └── Retrieve persisted state (snapshot + events)
       ↓
[Deserialization]
    └── Parse all persisted data
       ↓
[Event Replay] (if event log exists)
    └── Replay committed events to reconstruct latest state
       ↓
[Structural Validation]
    └── 7.7 §5 rules: SV-001 through SV-014
    └── Verify referential integrity, uniqueness, counts
       ↓
[Entity Validation]
    └── 7.7 §6 rules: NV, EV, LV, PV
    └── Verify Node-Object 1:1 mapping (SV-006), no orphaned Edges (SV-005)
       ↓
[Graph Runtime Hydration]
    └── Populate in-memory Graph state
       ↓
[Ready]
    └── Graph enters Ready state
```

### 12.3 Recovery Rules

- Recovery must produce a structurally valid Graph.
- Recovery must preserve all UUIDs, metadata, and property values.
- Recovery must reconstruct denormalized counters (`nodeCount`, `edgeCount`).
- Recovery must detect and report corruption (not silently fix).
- Recovery must be idempotent — loading the same state twice produces identical results.

### 12.4 Corruption Handling

| Corruption Type | Detection | Response |
|----------------|-----------|----------|
| Missing Entity | Referential integrity check | Report error, halt recovery |
| Orphaned Edge | Structural validation | Report error, halt recovery |
| Duplicate ID | Uniqueness check | Report error, halt recovery |
| Invalid Metadata | Metadata validation | Report error, halt recovery |
| Truncated Data | Deserialization failure | Report error, halt recovery |

---

## 13. Integration with Knowledge Graph Runtime

### 13.1 Integration Points

| Integration Point | Direction | Description |
|-------------------|-----------|-------------|
| `init()` | Runtime → Persistence | Load persisted state on Graph initialization |
| `commit()` | Runtime → Persistence | Persist committed Transaction state |
| `snapshot()` | Runtime → Persistence | Create explicit snapshot |
| `health()` | Runtime → Persistence | Check Backend health |
| `close()` | Runtime → Persistence | Graceful shutdown, final flush |

### 13.2 Runtime Responsibility Boundary

The Runtime is responsible for:

- Deciding **when** to persist (on commit, on snapshot, on shutdown).
- Deciding **what** to persist (committed state, not in-flight state).
- Calling Persistence layer through the defined interface.

The Persistence layer is responsible for:

- **How** to serialize and store state.
- **How** to load and deserialize state.
- **How** to detect and report corruption.

### 13.3 Lifecycle Integration

```
Kernel Startup
       ↓
[Persistence Layer Init]
    └── Connect to Backend
       ↓
[Load Persisted State]
    └── Deserialize + Validate
       ↓
[Graph Runtime Hydration]
    └── Populate in-memory Graph
       ↓
[Graph Ready]
    └── Accept operations
       ↓
[Graph Active]
    └── Process mutations
       ↓
[Commit]
    └── Persist committed state
       ↓
[Shutdown]
    └── Final flush + close Backend
```

---

## 14. Error Taxonomy

| Category | Error Code | Description |
|----------|-----------|-------------|
| Backend | `BACKEND_UNAVAILABLE` | Storage Backend is not accessible |
| Backend | `BACKEND_NOT_INITIALIZED` | Operations attempted before Backend is ready |
| Backend | `BACKEND_CORRUPTED` | Storage Backend reports corruption |
| Backend | `BACKEND_TIMEOUT` | Storage Backend operation timed out |
| Backend | `STORAGE_QUOTA_EXCEEDED` | Backend storage limit reached (e.g., IndexedDB quota) |
| Serialization | `SERIALIZATION_FAILED` | Entity cannot be serialized |
| Serialization | `DESERIALIZATION_FAILED` | Persisted data cannot be deserialized |
| Serialization | `FORMAT_MISMATCH` | Persisted format does not match expected schema |
| Serialization | `VERSION_CONFLICT` | Persisted format version does not match expected version |
| Recovery | `RECOVERY_FAILED` | State cannot be recovered from persisted data |
| Recovery | `INTEGRITY_VIOLATION` | Recovered state violates structural integrity |
| Recovery | `REFERENCE_VIOLATION` | Recovered state has broken references |
| Transaction | `PERSIST_FAILED` | Committed Transaction could not be persisted |
| Transaction | `PARTIAL_PERSIST` | Only part of the Transaction was persisted (fatal) |
| Backend | `CLEAR_FAILED` | Clear operation failed |
| System | `PERSISTENCE_INTERNAL_ERROR` | Unexpected error in Persistence layer |

---

## 15. Future Extensibility

### 15.1 Pluggable Backends

Future versions may support dynamic backend selection at runtime (not just initialization).

### 15.2 Schema Migration

Future versions may support versioned schema migration for evolving the persistence format.

### 15.3 Compression

Future versions may support transparent compression of persisted data.

### 15.4 Encryption

Future versions may support encryption at rest for persisted data.

### 15.5 Replication

Future versions may support replicating persisted state across multiple backends.

### 15.6 Event Sourcing

Future versions may fully embrace event-sourced persistence as a first-class strategy.

### 15.7 Time-Travel

Future versions may support loading historical snapshots for time-travel queries.

---

*End of Document 8.1 — Persistence Architecture Specification*
