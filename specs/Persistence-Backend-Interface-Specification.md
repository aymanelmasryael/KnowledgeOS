# Persistence Backend Interface Specification

**Document Status:** Ready for Architectural Review
**Version:** 1.0
**Date:** 2026-07-27
**Author:** Ayman Elmasry
**Scope:** Persistence Layer — Backend Interface Only
**Part of:** Phase 8 — Persistence Specification
**Depends On:** Document 8.1 (Persistence Architecture), Document 8.2 (Persistence Data Model), Document 8.3 (Persistence Runtime)

---

## Table of Contents

1. Purpose
2. Interface Position
3. Backend Interface
4. Operation Contracts
5. Capability Model
6. Health Model
7. Lifecycle Model
8. Error Contracts
9. Transaction Semantics
10. Compatibility Requirements
11. Backend Invariants
12. Backend Implementations
13. Extensibility Model
14. Future Extensibility

---

## 1. Purpose

This document defines the **abstract backend contract** that every persistence backend must implement.

It answers:

> **"What must every storage backend guarantee, without prescribing how it implements those guarantees?"**

This document specifies:

- The complete backend interface with all methods
- What each method must do, what it may do, and what it must not do
- The capability model for describing backend features
- Health, lifecycle, and error contracts
- Compatibility and invariants

It does **not** specify:

- How any specific backend (IndexedDB, File, Memory) implements the interface
- The data model (Document 8.2)
- The runtime behavior (Document 8.3)
- API contracts (Document 8.6)

---

## 2. Interface Position

The Backend Interface sits between the Persistence Runtime and backend implementations:

```
Persistence Runtime (8.3)
        |
  [Calls backend methods]
        |
Backend Interface  <-- This document
        |
  [Implemented by]
        |
Backend Implementations
  ├── MemoryBackend
  ├── IndexedDBBackend
  ├── FileBackend
  └── NullBackend
```

### 2.1 Dependency Direction

- The Persistence Runtime depends on the Backend Interface (above).
- Backend Implementations depend on the Backend Interface (below).
- The Backend Interface does **not** depend on any specific implementation.
- Implementations do **not** depend on each other.

---

## 3. Backend Interface

Every persistence backend must implement the following interface:

```
PersistenceBackend
  ├── init(config): Promise<void>
  ├── save(snapshot): Promise<SaveResult>
  ├── load(): Promise<LoadResult>
  ├── appendEvent(event): Promise<AppendEventResult>
  ├── loadEvents(): Promise<LoadEventsResult>
  ├── clear(): Promise<ClearResult>
  ├── health(): Promise<HealthResult>
  └── close(): Promise<CloseResult>
```

### 3.1 Method Summary

| Method | Purpose | Mutating | Blocking |
|--------|---------|----------|----------|
| `init(config)` | Connect to backend, validate configuration | No | Yes (must complete before use) |
| `save(snapshot)` | Persist a complete snapshot | Yes | Yes (acknowledges durability) |
| `load()` | Retrieve the persisted snapshot | No | Yes (returns data) |
| `appendEvent(event)` | Append a single event to the event log | Yes | Yes (acknowledges append) |
| `loadEvents()` | Retrieve all persisted events | No | Yes (returns data) |
| `clear()` | Remove all persisted data | Yes | Yes (acknowledges deletion) |
| `health()` | Report backend health status | No | No (non-blocking) |
| `close()` | Disconnect from backend | No | Yes (must complete before release) |

---

## 4. Operation Contracts

### 4.1 `init(config)`

**Purpose:** Establish connection to the storage backend and validate configuration.

**Input:**
```json
{
  "backend": "memory | indexeddb | file | null",
  "backendConfig": {}
}
```

**Output:**
```json
{
  "success": true,
  "backend": "indexeddb",
  "initializedAt": "ISO 8601"
}
```

**Contract:**
- Must complete before any other method is called.
- Must validate the configuration before connecting.
- Must not succeed if the backend is unreachable.
- Must not modify any persisted data.
- Must be idempotent -- calling `init()` twice on the same instance is a no-op (returns success).

**Errors:** `BACKEND_UNAVAILABLE`, `BACKEND_NOT_INITIALIZED`

### 4.2 `save(snapshot)`

**Purpose:** Persist a complete Graph state snapshot.

**Input:** `PersistenceSnapshot` (8.2 section 3)

**Output:**
```json
{
  "success": true,
  "bytesWritten": 4096,
  "persistedAt": "ISO 8601"
}
```

**Contract:**
- Must write the **entire** snapshot atomically.
- Must not write partial snapshots.
- Must overwrite any previous snapshot entirely.
- Must acknowledge durability before returning (for `immediate` mode).
- Must not modify the input snapshot.
- Must preserve all fields exactly as provided (no transformation, no addition, no omission).

**Errors:** `SERIALIZATION_FAILED`, `PERSIST_FAILED`, `PARTIAL_PERSIST`, `BACKEND_TIMEOUT`, `STORAGE_QUOTA_EXCEEDED`

### 4.3 `load()`

**Purpose:** Retrieve the persisted Graph state snapshot.

**Input:** None

**Output:**
```json
{
  "success": true,
  "snapshot": {},
  "loadedAt": "ISO 8601",
  "bytesRead": 4096
}
```

Or if no persisted state exists:
```json
{
  "success": true,
  "snapshot": null,
  "loadedAt": "ISO 8601",
  "bytesRead": 0
}
```

**Contract:**
- Must return the complete snapshot or `null` (no persisted state).
- Must not modify persisted data.
- Must return data that is structurally identical to what was saved.
- Must not cache or transform the data.

**Errors:** `DESERIALIZATION_FAILED`, `FORMAT_MISMATCH`, `VERSION_CONFLICT`, `BACKEND_UNAVAILABLE`, `BACKEND_TIMEOUT`

### 4.4 `appendEvent(event)`

**Purpose:** Append a single event to the persistent event log.

**Input:** `PersistedEvent` (8.2 section 13)

**Output:**
```json
{
  "success": true,
  "eventId": "uuid",
  "appendedAt": "ISO 8601"
}
```

**Contract:**
- Must append the event to the end of the event log.
- Must preserve the event exactly as provided.
- Must acknowledge the append before returning.
- Must not modify existing events.
- Must not deduplicate events (deduplication is the caller's responsibility).

**Errors:** `PERSIST_FAILED`, `BACKEND_TIMEOUT`, `STORAGE_QUOTA_EXCEEDED`

### 4.5 `loadEvents()`

**Purpose:** Retrieve all persisted events in order.

**Input:** None

**Output:**
```json
{
  "success": true,
  "events": [],
  "loadedAt": "ISO 8601",
  "eventCount": 0
}
```

**Contract:**
- Must return all persisted events in insertion order (by timestamp).
- Must return an empty array if no events exist.
- Must not modify the event log.
- Must return events that are structurally identical to what was appended.

**Errors:** `DESERIALIZATION_FAILED`, `BACKEND_UNAVAILABLE`, `BACKEND_TIMEOUT`

### 4.6 `clear()`

**Purpose:** Remove all persisted data (snapshot and events).

**Input:** None

**Output:**
```json
{
  "success": true,
  "clearedAt": "ISO 8601"
}
```

**Contract:**
- Must remove all persisted data (snapshot + event log).
- Must be idempotent -- clearing an empty backend returns success.
- Must not affect in-memory state.
- Must acknowledge the deletion before returning.

**Errors:** `BACKEND_UNAVAILABLE`, `CLEAR_FAILED`, `BACKEND_TIMEOUT`

### 4.7 `health()`

**Purpose:** Report backend health status.

**Input:** None

**Output:**
```json
{
  "status": "healthy | degraded | unhealthy",
  "backend": "indexeddb | file | memory | null",
  "lastWrite": "ISO 8601 | null",
  "lastRead": "ISO 8601 | null",
  "error": null
}
```

**Contract:**
- Must be non-blocking.
- Must not modify any data.
- Must return the current health status.
- Must report the last successful write and read timestamps.
- Must report any active errors.

**Errors:** None (health check itself does not fail; it reports failure status)

### 4.8 `close()`

**Purpose:** Disconnect from the storage backend and release resources.

**Input:** None

**Output:**
```json
{
  "success": true,
  "closedAt": "ISO 8601"
}
```

**Contract:**
- Must release all backend resources.
- Must flush any pending writes before closing.
- Must be idempotent -- closing an already-closed backend returns success.
- Must not affect persisted data.
- After `close()`, no other methods may be called.

**Errors:** `PERSIST_FAILED` (if flush fails), `PERSISTENCE_INTERNAL_ERROR`

---

## 5. Capability Model

### 5.1 Capability Descriptor

Each backend may declare its capabilities:

```json
{
  "backend": "indexeddb",
  "capabilities": {
    "supportsTransactions": true,
    "supportsSnapshots": true,
    "supportsEvents": true,
    "supportsAtomicWrite": true,
    "supportsCompression": false,
    "supportsEncryption": false,
    "supportsStreaming": false,
    "maxSnapshotSize": null,
    "maxEventLogSize": null,
    "persistentStorage": true
  }
}
```

### 5.2 Capability Definitions

| Capability | Type | Description |
|-----------|------|-------------|
| `supportsTransactions` | Boolean | Backend supports transactional writes |
| `supportsSnapshots` | Boolean | Backend supports full snapshot writes |
| `supportsEvents` | Boolean | Backend supports event log append |
| `supportsAtomicWrite` | Boolean | Backend can write an entire snapshot atomically |
| `supportsCompression` | Boolean | Backend transparently compresses data |
| `supportsEncryption` | Boolean | Backend transparently encrypts data |
| `supportsStreaming` | Boolean | Backend supports streaming large datasets |
| `maxSnapshotSize` | Number or null | Maximum snapshot size in bytes (null = unlimited) |
| `maxEventLogSize` | Number or null | Maximum event log size (null = unlimited) |
| `persistentStorage` | Boolean | Data survives process restart |

### 5.3 Capability Rules

- Capabilities are declared at initialization time and do not change.
- The Persistence Runtime may adapt behavior based on capabilities (e.g., skip event log if `supportsEvents` is false).
- Capabilities do not change the Backend Interface contract -- all methods must still be implemented.

---

## 6. Health Model

### 6.1 Health Status Values

| Status | Meaning |
|--------|---------|
| `healthy` | Backend is fully operational |
| `degraded` | Backend is operational but with reduced performance or reliability |
| `unhealthy` | Backend is not operational |

### 6.2 Health Determinants

| Factor | Healthy | Degraded | Unhealthy |
|--------|---------|----------|-----------|
| Connectivity | Connected | Intermittent | Disconnected |
| Latency | Below threshold | Above threshold | Timeout |
| Error Rate | Zero | Low | High |
| Storage Availability | Available | Near capacity | Full or unavailable |

### 6.3 Health Reporting Rules

- Health must be reported on every `health()` call.
- Health must reflect the most recent backend state.
- Health transitions must be logged.
- `unhealthy` status must include an error description.

---

## 7. Lifecycle Model

### 7.1 Backend Lifecycle States

```
Created
    |
[init()]
    |
Connected
    |
[Operational]
    |
[close()]
    |
Disconnected
```

### 7.2 Lifecycle Rules

| State | Permitted Methods |
|-------|------------------|
| Created | `init()` only |
| Connected | `save()`, `load()`, `appendEvent()`, `loadEvents()`, `clear()`, `health()`, `close()` |
| Disconnected | None (all methods return error) |

### 7.3 Lifecycle Transitions

| From | To | Trigger |
|------|----|---------|
| Created | Connected | `init()` succeeds |
| Created | Disconnected | `init()` fails |
| Connected | Disconnected | `close()` or fatal error |

---

## 8. Error Contracts

### 8.1 Error Response Structure

Every backend method must return errors in a consistent structure:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description",
    "retryable": true,
    "context": {}
  }
}
```

### 8.2 Error Code Definitions

| Error Code | Retryable | Description |
|-----------|-----------|-------------|
| `BACKEND_UNAVAILABLE` | Yes | Backend is not reachable |
| `BACKEND_NOT_INITIALIZED` | No | `init()` was not called or failed |
| `BACKEND_CORRUPTED` | No | Backend reports internal corruption |
| `BACKEND_TIMEOUT` | Yes | Backend operation timed out |
| `STORAGE_QUOTA_EXCEEDED` | No | Storage limit reached |
| `SERIALIZATION_FAILED` | No | Data cannot be serialized |
| `DESERIALIZATION_FAILED` | No | Persisted data cannot be deserialized |
| `FORMAT_MISMATCH` | No | Persisted format does not match expected schema |
| `VERSION_CONFLICT` | No | Persisted version does not match expected version |
| `PERSIST_FAILED` | Yes | Write operation failed |
| `PARTIAL_PERSIST` | No | Only part of the data was written (fatal) |
| `CLEAR_FAILED` | Yes | Clear operation failed |
| `PERSISTENCE_INTERNAL_ERROR` | No | Unexpected backend error |

### 8.3 Error Contract Rules

- Every error must include a `code`, `message`, and `retryable` flag.
- `retryable: true` indicates the operation may succeed on retry.
- `retryable: false` indicates the operation will fail on retry (persistent/fatal error).
- Errors must not crash the backend -- the backend must remain in a valid state.
- Errors must not corrupt persisted data.

---

## 9. Transaction Semantics

### 9.1 Backend Transaction Support

Backends that declare `supportsTransactions: true` must implement transactional semantics:

- A transaction groups multiple operations into a single atomic unit.
- Either all operations in the transaction succeed, or all are rolled back.
- Partial transaction completion is not permitted.

### 9.2 Transaction Interface (Optional)

```
PersistenceBackend (extended)
  ├── beginTransaction(): Promise<Transaction>
  ├── commitTransaction(transaction): Promise<void>
  └── rollbackTransaction(transaction): Promise<void>
```

### 9.3 Transaction Rules

- Transactions are optional -- backends that do not support transactions implement only the base interface.
- A backend may have at most one active transaction at a time.
- `commitTransaction()` must be atomic -- all writes are applied or none are.
- `rollbackTransaction()` must revert all writes made within the transaction.
- Transactions must have a configurable timeout.

---

## 10. Compatibility Requirements

### 10.1 Format Version Compatibility

- Backends must persist the `formatVersion` field from the snapshot (8.2 section 3).
- Backends must return the `formatVersion` on `load()`.
- The Persistence Runtime checks `formatVersion` compatibility (8.3 section 6).

### 10.2 Data Format Compatibility

- Backends must preserve the exact JSON structure provided by the Persistence Runtime.
- Backends must not transform, reformat, or restructure the data.
- Backends may apply transparent compression or encryption if declared in capabilities.

### 10.3 Cross-Backend Compatibility

- Snapshots written by one backend implementation may be read by another (if the format is identical).
- The Backend Interface does not guarantee cross-backend portability, but the canonical JSON format (8.2 section 14) enables it.

---

## 11. Backend Invariants

### 11.1 Structural Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| BI-001 | `save()` writes the entire snapshot or nothing | Backend implementation |
| BI-002 | `load()` returns the complete snapshot or `null` | Backend implementation |
| BI-003 | `appendEvent()` appends a single event or fails | Backend implementation |
| BI-004 | `loadEvents()` returns all events in insertion order | Backend implementation |
| BI-005 | `clear()` removes all data or fails | Backend implementation |
| BI-006 | `close()` releases all resources | Backend implementation |

### 11.2 State Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| BI-007 | No methods may be called before `init()` | Backend implementation |
| BI-008 | No methods may be called after `close()` | Backend implementation |
| BI-009 | Only one write operation may be in progress at a time | Backend implementation |
| BI-010 | Only one read operation may be in progress at a time | Backend implementation |

### 11.3 Data Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| BI-011 | Persisted data is identical to saved data | Backend implementation |
| BI-012 | Loaded data is identical to persisted data | Backend implementation |
| BI-013 | Events are stored in insertion order | Backend implementation |
| BI-014 | `clear()` removes all data without affecting non-persisted state | Backend implementation |
| BI-015 | `health()` does not modify any data | Backend implementation |

---

## 12. Backend Implementations

### 12.1 MemoryBackend

| Property | Value |
|----------|-------|
| Environment | Any |
| Durability | Volatile (lost on process restart) |
| Persistence | `persistentStorage: false` |
| Use Case | Testing, development, in-memory operation |

**Behavior:**
- Stores snapshot and events in memory (JavaScript objects).
- `save()` overwrites the in-memory snapshot.
- `load()` returns the in-memory snapshot.
- `appendEvent()` appends to an in-memory array.
- `loadEvents()` returns the in-memory event array.
- `clear()` empties the in-memory stores.
- `close()` releases references.

### 12.2 IndexedDBBackend

| Property | Value |
|----------|-------|
| Environment | Browser |
| Durability | Durable (survives page refresh) |
| Persistence | `persistentStorage: true` |
| Use Case | Client-side knowledge graph persistence |

**Behavior:**
- Stores snapshot as a single IndexedDB record.
- Stores events as individual IndexedDB records in an object store.
- `save()` writes the entire snapshot as one IndexedDB transaction.
- `load()` reads the snapshot record.
- `appendEvent()` writes a single event record.
- `loadEvents()` reads all event records in key order.
- `clear()` deletes all records from both stores.

### 12.3 FileBackend

| Property | Value |
|----------|-------|
| Environment | Node.js |
| Durability | Durable (survives process restart) |
| Persistence | `persistentStorage: true` |
| Use Case | Server-side knowledge graph persistence |

**Behavior:**
- Stores snapshot as a JSON file.
- Stores events as a JSON file or individual JSON files.
- `save()` writes the snapshot file atomically (write-to-temp, rename).
- `load()` reads the snapshot file.
- `appendEvent()` appends to the event file.
- `loadEvents()` reads and parses the event file.
- `clear()` deletes the snapshot and event files.

### 12.4 NullBackend

| Property | Value |
|----------|-------|
| Environment | Any |
| Durability | None |
| Persistence | `persistentStorage: false` |
| Use Case | Disabling persistence |

**Behavior:**
- All write operations return success without persisting anything.
- All read operations return `null` or empty results.
- `health()` returns `healthy`.
- `close()` returns success.

---

## 13. Extensibility Model

### 13.1 Adding New Methods

- New methods may be added to the interface in future versions.
- Existing methods must not be removed or have their signatures changed.
- New methods must be optional -- existing backends need not implement them.

### 13.2 Adding New Capabilities

- New capability fields may be added to the capability descriptor.
- Existing capability fields must not be removed or have their semantics changed.
- New capabilities must have a default value of `false`.

### 13.3 Adding New Error Codes

- New error codes may be added to the error taxonomy.
- Existing error codes must not be removed or have their retry semantics changed.
- New error codes must include a `retryable` flag.

### 13.4 Adding New Backends

- New backends may implement the Backend Interface.
- New backends must implement all required methods.
- New backends may declare additional capabilities.

---

## 14. Future Extensibility

### 14.1 Streaming Interface

Future versions may support streaming large snapshots to avoid memory pressure.

### 14.2 Batch Operations

Future versions may support batching multiple writes into a single backend operation.

### 14.3 Connection Pooling

Future versions may support multiple concurrent connections to the backend.

### 14.4 Pluggable Serialization

Future versions may support different serialization formats (e.g., MessagePack, Protocol Buffers).

### 14.5 Replication

Future versions may support replicating data across multiple backends.

### 14.6 Versioned Writes

Future versions may support optimistic concurrency control through version stamps on writes.

---

*End of Document 8.4 -- Persistence Backend Interface Specification*
