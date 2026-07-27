# Persistence Runtime Specification

**Document Status:** Ready for Architectural Review
**Version:** 1.0
**Date:** 2026-07-27
**Author:** Ayman Elmasry
**Scope:** Persistence Layer — Runtime Behavior Only
**Part of:** Phase 8 — Persistence Specification
**Depends On:** Document 8.1 (Persistence Architecture), Document 8.2 (Persistence Data Model)

---

## Table of Contents

1. Purpose
2. Runtime Position
3. Lifecycle States
4. Initialization
5. Save Lifecycle
6. Load Lifecycle
7. Snapshot Lifecycle
7A. SaveEvent Lifecycle
7B. Health Lifecycle
8. Recovery Execution Flow
9. Transaction Durability
10. Flush Policies
11. Failure and Retry Semantics
12. Backend Interaction Lifecycle
13. Concurrency Model
14. Error Propagation
15. Shutdown
16. Future Extensibility

---

## 1. Purpose

This document defines the **runtime behavior** of the Persistence subsystem.

It answers:

> **"How does the Persistence subsystem behave during execution?"**

It specifies:

- When and how persistence operations are triggered
- How the subsystem transitions between states
- How failures are handled and retried
- How the subsystem interacts with the Storage Backend

It does **not** specify:

- The data model (Document 8.2)
- The Backend interface (Document 8.1)
- Transaction semantics (Document 8.4)
- Recovery rules (Document 8.5)
- API contracts (Document 8.6)

---

## 2. Runtime Position

The Persistence Runtime sits between the Graph Runtime and the Storage Backend:

```
Knowledge Graph Runtime
        |
  [Calls persistence interface]
        |
Persistence Runtime  <-- This document
        |
  [Delegates to Backend]
        |
Storage Backend
```

### 2.1 Interaction Model

The Persistence Runtime is a **passive subsystem** -- it does not initiate operations independently. It responds to requests from the Graph Runtime:

| Request | Direction | Description |
|---------|-----------|-------------|
| `init()` | Graph Runtime to Persistence | Initialize backend, connect to storage |
| `save(snapshot)` | Graph Runtime to Persistence | Persist a complete snapshot (corresponds to `commit()` in 8.1 section 13.1) |
| `saveEvent(event)` | Graph Runtime to Persistence | Append a single event to the event log |
| `createSnapshot()` | Graph Runtime to Persistence | Create an explicit snapshot |
| `health()` | Graph Runtime to Persistence | Check backend status |
| `close()` | Graph Runtime to Persistence | Graceful shutdown |

---

## 3. Lifecycle States

The Persistence subsystem has four lifecycle states:

```
Uninitialized
      |
  [init()]
      |
  Ready
      |
  [save() | load() | snapshot()]
      |
  Busy
      |
  [operation complete]
      |
  Ready
      |
  [close()]
      |
  Closed
```

### 3.1 State Definitions

| State | Description |
|-------|-------------|
| `Uninitialized` | Backend not connected. No operations permitted. |
| `Ready` | Backend connected. Accepting operations. |
| `Busy` | An operation is in progress. New operations queued or rejected. |
| `Closed` | Backend disconnected. Terminal state. |

### 3.2 State Transitions

| From | To | Trigger | Guard |
|------|----|---------|-------|
| Uninitialized | Ready | `init()` succeeds | Backend accessible |
| Uninitialized | Closed | `init()` fails fatally | Backend permanently unavailable |
| Ready | Busy | Operation started | No operation in progress |
| Busy | Ready | Operation completed (success or failure) | Operation finished |
| Busy | Closed | `close()` called during operation | Graceful shutdown |
| Ready | Closed | `close()` called | No pending operations |

### 3.3 State Rules

- No persistence operations are permitted in `Uninitialized` state.
- Only one operation may be in progress at a time (`Busy` state is exclusive).
- `close()` is only permitted from `Ready` state (or during `Busy` for graceful shutdown).
- `Closed` is a terminal state -- the subsystem cannot be re-initialized.

---

## 4. Initialization

### 4.1 Init Pipeline

```
[Validate Config]
    |  Backend type valid?
    |  Configuration complete?
    v
[Connect to Backend]
    |  Backend accessible?
    |  Backend healthy?
    v
[Mark Ready]
    |  State: Uninitialized -> Ready
    v
[Return InitResult]
    |  {success: true, backend: "indexeddb"}
    v
```

### 4.2 Init Rules

- `init()` must be called exactly once before any other operation.
- `init()` validates the Backend configuration before connecting.
- If `init()` fails, the subsystem transitions to `Closed` (not `Ready`).
- `init()` does not load persisted state -- that is a separate `load()` operation.
- `init()` must complete before the Graph Runtime proceeds to `load()`.

### 4.3 Init Failure Handling

| Failure | Response |
|---------|----------|
| Backend unreachable | `init()` fails, state becomes `Closed`, error returned |
| Invalid configuration | `init()` fails, state becomes `Closed`, error returned |
| Backend reports unhealthy | `init()` fails, state becomes `Closed`, error returned |
| Backend timeout | `init()` fails after timeout, state becomes `Closed` |

---

## 5. Save Lifecycle

### 5.1 Save Pipeline

```
[Graph Runtime requests save(snapshot)]
    |
[Guard: State == Ready]
    |  State: Ready -> Busy
    v
[Serialize]
    |  Snapshot to canonical JSON
    v
[Validate Serialized Data]
    |  Entity invariants (PE-001 through PE-008)
    |  Snapshot invariants (PS-001 through PS-010)
    v
[Backend Write]
    |  Backend.save(snapshot)
    v
[Backend Acknowledge]
    |  Write confirmed
    v
[Mark Complete]
    |  State: Busy -> Ready
    v
[Return SaveResult]
    |  {success: true, bytesWritten: N}
    v
```

### 5.2 Save Rules

- Save is **atomic** -- the entire snapshot is written as a single operation (if the backend declares `supportsAtomicWrite: true` per 8.4 section 5).
- Save does not return until the Backend acknowledges durability (for `immediate` mode).
- Save serializes the complete Graph state -- not incremental changes.
- Save overwrites the previous snapshot entirely (no append for snapshot mode).
- If save fails, the subsystem returns to `Ready` state and the error is propagated.

### 5.3 Save Failure Handling

| Failure | Response |
|---------|----------|
| Serialization error | Return `SERIALIZATION_FAILED`, state returns to `Ready` |
| Backend write error | Return `PERSIST_FAILED`, state returns to `Ready` |
| Backend timeout | Return `BACKEND_TIMEOUT`, state returns to `Ready` |
| Storage quota exceeded | Return `STORAGE_QUOTA_EXCEEDED`, state returns to `Ready` |
| Partial write detected | Return `PARTIAL_PERSIST`, state returns to `Ready` (fatal) |

---

## 6. Load Lifecycle

### 6.1 Load Pipeline

```
[Graph Runtime requests load()]
    |
[Guard: State == Ready]
    |  State: Ready -> Busy
    v
[Backend Read]
    |  Backend.load()
    v
[Check for Null]
    |  Backend returned null? -> No persisted state
    v
[Deserialize]
    |  JSON to Snapshot entities
    v
[Validate Deserialized Data]
    |  Entity invariants (PE-001 through PE-008)
    |  Snapshot invariants (PS-001 through PS-010)
    v
[Mark Complete]
    |  State: Busy -> Ready
    v
[Return LoadResult]
    |  {success: true, snapshot: {...}} or {success: true, snapshot: null}
    v
```

### 6.2 Load Rules

- Load returns the complete persisted snapshot or `null` (no persisted state).
- Load does not hydrate the Graph Runtime -- it returns data for the Runtime to hydrate.
- Load validates deserialized data before returning.
- Load is read-only -- it does not modify Backend state.
- If load fails, the subsystem returns to `Ready` and the error is propagated.

### 6.3 Load Failure Handling

| Failure | Response |
|---------|----------|
| Backend read error | Return `BACKEND_UNAVAILABLE`, state returns to `Ready` |
| Deserialization error | Return `DESERIALIZATION_FAILED`, state returns to `Ready` |
| Format mismatch | Return `FORMAT_MISMATCH`, state returns to `Ready` |
| Version conflict | Return `VERSION_CONFLICT`, state returns to `Ready` |
| Backend timeout | Return `BACKEND_TIMEOUT`, state returns to `Ready` |

---

## 7. Snapshot Lifecycle

### 7.1 Snapshot Trigger

Snapshots are triggered by the Graph Runtime:

| Trigger | Timing | Description |
|---------|--------|-------------|
| On Commit | After transaction commit | Automatic snapshot on every commit (immediate mode) |
| On Demand | Manual trigger | Explicit snapshot request |
| On Shutdown | Graceful shutdown | Final snapshot before closing |
| Periodic | Timer-based | Snapshot at defined intervals (deferred mode) |

### 7.2 Snapshot Pipeline

```
[Graph Runtime requests snapshot()]
    |
[Guard: State == Ready]
    |  State: Ready -> Busy
    v
[Capture Current State]
    |  Graph Runtime provides current snapshot
    v
[Save Snapshot]
    |  Same as Save Lifecycle (section 5)
    v
[Return SnapshotResult]
    |  {success: true, snapshotId: "uuid", timestamp: "ISO 8601"}
    v
```

### 7.3 Snapshot Rules

- Snapshots are idempotent -- capturing the same state twice produces identical snapshots.
- Snapshots are complete -- they contain the entire Graph state.
- Snapshots are immutable once created -- they represent a point-in-time view.
- Snapshot creation does not block Graph Runtime operations (except during `Busy` state).

### 7.4 Snapshot Failure Handling

| Failure | Response |
|---------|----------|
| Serialization error | Return `SERIALIZATION_FAILED`, state returns to `Ready` |
| Backend write error | Return `PERSIST_FAILED`, state returns to `Ready` |
| Backend timeout | Return `BACKEND_TIMEOUT`, state returns to `Ready` |
| State is Busy | Request queued or rejected |

---

## 7A. SaveEvent Lifecycle

### 7A.1 SaveEvent Pipeline

```
[Graph Runtime requests saveEvent(event)]
    |
[Guard: State == Ready]
    |  State: Ready -> Busy
    v
[Validate Event]
    |  Event contract: 7.6 section 3
    |  Event payload: 7.6 section 6
    v
[Serialize Event]
    |  Event to PersistedEvent (8.2 section 13)
    v
[Backend Append]
    |  Backend.appendEvent(event)
    v
[Backend Acknowledge]
    |  Append confirmed
    v
[Mark Complete]
    |  State: Busy -> Ready
    v
[Return SaveEventResult]
    |  {success: true, eventId: "uuid"}
    v
```

### 7A.2 SaveEvent Rules

- SaveEvent is **atomic** -- a single event is appended as one operation.
- SaveEvent is **idempotent** -- the same event appended twice is detected by `eventId` uniqueness.
- SaveEvent does not block other operations (except during `Busy` state).
- SaveEvent appends to the event log -- it does not overwrite.

### 7A.3 SaveEvent Failure Handling

| Failure | Response |
|---------|----------|
| Serialization error | Return `SERIALIZATION_FAILED`, state returns to `Ready` |
| Backend append error | Return `PERSIST_FAILED`, state returns to `Ready` |
| Backend timeout | Return `BACKEND_TIMEOUT`, state returns to `Ready` |
| Storage quota exceeded | Return `STORAGE_QUOTA_EXCEEDED`, state returns to `Ready` |

---

## 7B. Health Lifecycle

### 7B.1 Health Check Pipeline

```
[Graph Runtime requests health()]
    |
[Guard: State != Uninitialized]
    v
[Backend Health Check]
    |  Backend.health()
    v
[Return HealthResult]
    |  {status: "healthy|degraded|unhealthy", backend: "...", ...}
    v
```

### 7B.2 Health Check Rules

- Health check is **non-blocking** -- it does not transition to `Busy` state.
- Health check is **read-only** -- it does not modify Backend state.
- Health check is **idempotent** -- calling it multiple times produces the same result.

### 7B.3 Health Response Actions

| Health Status | Runtime Response |
|--------------|-----------------|
| `healthy` | Normal operation, no action needed |
| `degraded` | Continue operation, log warning, monitor closely |
| `unhealthy` | Report to Graph Runtime, consider fallback or shutdown |

---

## 8. Recovery Execution Flow

### 8.1 Recovery Trigger

Recovery is triggered when:

- The Graph Runtime calls `init()` followed by `load()`.
- The Backend reports stale or missing state.
- A crash recovery is requested.

### 8.2 Recovery Pipeline

```
[Recovery Requested]
    |
[Load Persisted State]
    |  Backend.load() -> snapshot + events
    v
[Deserialize]
    |  Parse all persisted data
    v
[Persistence Invariant Validation]
    |  8.2 section 17 rules: PS-001 through PS-015, PE-001 through PE-008
    v
[Event Replay] (if event log exists)
    |  Replay committed events to reconstruct latest state
    v
[Graph Structural Validation]
    |  7.7 section 5 rules: SV-001 through SV-014
    v
[Graph Entity Validation]
    |  7.7 section 6 rules: NV, EV, LV, PV
    v
[Referential Integrity Check]
    |  Edge sourceId/targetId reference existing Nodes
    |  Metadata createdBy/modifiedBy reference existing Participants
    v
[Recovery Result]
    |  Success: return recovered snapshot
    |  Failure: return error, halt recovery
    v
```

### 8.3 Recovery Rules

- Recovery must produce a structurally valid Graph.
- Recovery must preserve all UUIDs, metadata, and property values.
- Recovery must reconstruct denormalized counters from actual entity counts.
- Recovery must detect and report corruption (not silently fix).
- Recovery must be idempotent -- loading the same state twice produces identical results.
- Recovery does not emit events (reconstruction is not a mutation).

### 8.4 Recovery Failure Handling

| Failure | Response |
|---------|----------|
| Backend unavailable | Return `BACKEND_UNAVAILABLE`, halt recovery |
| Backend corrupted | Return `BACKEND_CORRUPTED`, halt recovery |
| Deserialization failure | Return `DESERIALIZATION_FAILED`, halt recovery |
| Structural validation failure | Return `INTEGRITY_VIOLATION`, halt recovery |
| Referential integrity failure | Return `REFERENCE_VIOLATION`, halt recovery |
| Event replay failure | Return `RECOVERY_FAILED`, halt recovery |
| Unexpected error | Return `PERSISTENCE_INTERNAL_ERROR`, halt recovery |

---

## 9. Transaction Durability

### 9.1 Durability Modes

| Mode | Behavior | Latency | Durability |
|------|----------|---------|------------|
| `immediate` | Write on every commit | Highest | Maximum (zero data loss) |
| `deferred` | Write asynchronously after commit | Lowest | Risk of data loss on crash |
| `snapshot` | Write at explicit points | Configurable | Configurable |

### 9.2 Immediate Mode

```
[Transaction Commits]
    |
[Apply mutations to in-memory state]
    |
[Serialize complete state]
    |
[Backend.write(snapshot)]
    |
[Backend.acknowledge()]
    |
[Commit considered durable]
```

### 9.3 Deferred Mode

```
[Transaction Commits]
    |
[Apply mutations to in-memory state]
    |
[Mark state as dirty]
    |
[Return to caller immediately]
    |
[Background: serialize + write]
    |
[Backend.acknowledge()]
    |
[Mark state as clean]
```

### 9.4 Snapshot Mode

```
[Transaction Commits]
    |
[Apply mutations to in-memory state]
    |
[Return to caller immediately]
    |
... (multiple commits accumulate) ...
    |
[Explicit snapshot requested]
    |
[Serialize complete state]
    |
[Backend.write(snapshot)]
    |
[Backend.acknowledge()]
    |
[Snapshot considered durable]
```

---

## 10. Flush Policies

### 10.1 Flush Types

| Type | Trigger | Description |
|------|---------|-------------|
| `immediate` | Every commit | Write to Backend on every transaction commit |
| `periodic` | Timer | Write to Backend at defined intervals |
| `threshold` | Dirty count | Write to Backend when N mutations accumulate |
| `on-demand` | Manual | Write to Backend when explicitly requested |
| `shutdown` | Shutdown | Write to Backend before closing |

### 10.2 Flush Rules

- Flush is idempotent -- flushing the same state twice produces identical Backend state.
- Flush overwrites the previous snapshot (snapshot mode).
- Flush may be asynchronous (deferred mode) -- the caller is not blocked.
- Flush failure does not corrupt in-memory state.
- Shutdown flush must complete before the Backend is closed.

---

## 11. Failure and Retry Semantics

### 11.1 Failure Categories

| Category | Examples | Retryable? |
|----------|----------|------------|
| Transient | Backend timeout, temporary unavailability | Yes |
| Persistent | Storage quota exceeded, corruption | No |
| Fatal | Backend permanently closed, config error | No |

### 11.2 Retry Strategy

| Retry | Delay | Max Retries | Backoff |
|-------|-------|-------------|---------|
| First | 0ms | - | None |
| Second | 100ms | - | Linear |
| Third | 300ms | - | Linear |
| Exhausted | - | 3 | Return error |

### 11.3 Retry Rules

- Only transient failures are retried.
- Persistent and fatal failures are returned immediately.
- Retry does not duplicate the operation -- the same operation is retried.
- After max retries, the error is propagated to the Graph Runtime.
- Retry count and delay are configurable.

### 11.4 Failure Propagation

```
[Operation Fails]
    |
[Is transient?]
    |  Yes -> [Retry]
    |  No  -> [Propagate Error]
    v
[Retry Succeeds?]
    |  Yes -> [Return Success]
    |  No  -> [Retry Again or Exhaust]
    v
[Max Retries Reached]
    |
[Propagate Error to Graph Runtime]
```

---

## 12. Backend Interaction Lifecycle

### 12.1 Interaction Sequence

```
[init]
    |  Backend is connected (connection established during init)
    v
[ready]
    |
    |--- [save] ---> Backend.save()
    |--- [load] ---> Backend.load()
    |--- [saveEvent] ---> Backend.appendEvent()
    |--- [loadEvents] ---> Backend.loadEvents()
    |--- [health] ---> Backend.health()
    |--- [clear] ---> Backend.clear() (reset, not used in normal flow)
    |
[close]
    |  Backend.close()
    v
[closed]
```

### 12.2 Backend Health Monitoring

- The Persistence subsystem periodically checks Backend health.
- Health checks are non-blocking.
- Health status is reported to the Graph Runtime on request.
- If Backend becomes unhealthy, the subsystem reports the condition but does not automatically close.

### 12.3 Backend Timeout

- All Backend operations have a configurable timeout.
- If a Backend operation exceeds the timeout, it is considered failed.
- Timeout failure is treated as transient (retriable).

---

## 13. Concurrency Model

### 13.1 Single-Threaded Execution

- The Persistence subsystem processes one operation at a time.
- Concurrent requests are queued (FIFO order).
- The subsystem does not execute operations in parallel.

### 13.2 Operation Queue

```
[Request 1] --> [Execute] --> [Complete]
[Request 2] --> [Queue]  --> [Wait] --> [Execute] --> [Complete]
[Request 3] --> [Queue]  --> [Wait]  --> [Wait] --> [Execute] --> [Complete]
```

### 13.3 Queue Rules

- Queue depth is bounded by a configurable threshold (default: 1000 operations).
- Queue order is FIFO.
- `close()` drains the queue before closing (graceful shutdown).
- If the queue exceeds the threshold, new requests are rejected with a `PERSISTENCE_INTERNAL_ERROR`.

---

## 14. Error Propagation

### 14.1 Error Flow

```
[Backend Error]
    |
[Persistence Runtime categorizes error]
    |
[Retry if transient]
    |
[Propagate to Graph Runtime]
    |
[Graph Runtime decides response]
```

### 14.2 Error Response Structure

```json
{
  "success": false,
  "error": {
    "code": "PERSIST_FAILED",
    "message": "Backend write failed after 3 retries",
    "retryable": false,
    "context": {
      "operation": "save",
      "attemptCount": 3,
      "lastAttempt": "2026-07-27T10:00:05.000Z"
    }
  }
}
```

### 14.3 Error Propagation Rules

- Errors are always propagated to the Graph Runtime.
- Errors never crash the Persistence subsystem.
- Errors never corrupt in-memory state.
- The Persistence subsystem remains in `Ready` state after recoverable errors.
- Only fatal errors cause the subsystem to transition to `Closed`.

---

## 15. Shutdown

### 15.1 Shutdown Pipeline

```
[close() called]
    |
[Guard: State == Ready or Busy]
    |  If Busy: wait for current operation to complete
    v
[Drain Operation Queue]
    |  Complete pending operations
    v
[Final Flush]
    |  Write any dirty state to Backend
    v
[Close Backend]
    |  Backend.close()
    v
[Mark Closed]
    |  State: Ready -> Closed
    v
[Return CloseResult]
    |  {success: true}
    v
```

### 15.2 Shutdown Rules

- Shutdown must complete all pending operations before closing.
- Shutdown must flush any dirty state to the Backend.
- Shutdown is idempotent -- calling `close()` on a closed subsystem is a no-op.
- Shutdown must not lose data.
- If shutdown fails to flush, the error is returned (code: `PERSIST_FAILED` or `PERSISTENCE_INTERNAL_ERROR`) but the subsystem still closes.

---

## 16. Future Extensibility

### 16.1 Async Operations

Future versions may support true asynchronous operations with callbacks or promises.

### 16.2 Connection Pooling

Future versions may support multiple Backend connections for parallel operations.

### 16.3 Operation Cancellation

Future versions may support cancelling in-progress operations.

### 16.4 Progress Reporting

Future versions may support progress callbacks for long-running operations.

### 16.5 Operation Priority

Future versions may support prioritizing certain operations over others.

### 16.6 Batch Operations

Future versions may support batching multiple save operations.

---

*End of Document 8.3 -- Persistence Runtime Specification*
