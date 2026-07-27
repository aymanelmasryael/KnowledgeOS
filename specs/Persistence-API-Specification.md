# Persistence API Specification

**Document Status:** Ready for Architectural Review
**Version:** 1.0
**Date:** 2026-07-27
**Author:** Ayman Elmasry
**Scope:** Persistence Layer — Public API Only
**Part of:** Phase 8 — Persistence Specification
**Depends On:** Document 8.1 (Persistence Architecture), Document 8.2 (Persistence Data Model), Document 8.3 (Persistence Runtime)

---

## Table of Contents

1. Purpose
2. API Position
3. API Surface
4. Initialization Operations
5. Save Operations
6. Load Operations
7. Snapshot Operations
8. Event Log Operations
9. Health Operations
10. Maintenance Operations
11. Result Contracts
12. Error Contracts
13. Versioning Strategy
14. API Invariants
15. Future Extensibility

---

## 1. Purpose

This document defines the **public API** of the Persistence subsystem — the contracts exposed to other platform components.

It answers:

> **"How do other components interact with the Persistence subsystem?"**

This document specifies:

- Every public operation with its input, output, and errors
- Result and error contract structures
- Versioning strategy for the API surface
- Invariants that the API must satisfy

It does **not** specify:

- How the Persistence Runtime executes operations (Document 8.3)
- How the Backend implements storage (Document 8.4)
- The data model (Document 8.2)
- Recovery semantics (Document 8.6)

---

## 2. API Position

The Persistence API sits between the Knowledge Graph Runtime and the Persistence Runtime:

```
Knowledge Graph Runtime (7.3)
        |
  [Calls Persistence API]
        |
Persistence API  <-- This document
        |
  [Delegates to Persistence Runtime]
        |
Persistence Runtime (8.3)
        |
  [Delegates to Backend]
        |
Storage Backend (8.4)
```

### 2.1 Consumers

The primary consumers of the Persistence API are:

| Consumer | Usage |
|----------|-------|
| Knowledge Graph Runtime | Save/load state on commit/init |
| Graph Runtime (7.3) | Create snapshots, check health |
| Future: Public API Layer (Phase 11) | Health and status queries |

### 2.2 Dependency Direction

- Consumers depend on the Persistence API.
- The Persistence API depends on the Persistence Runtime.
- The Persistence API does **not** depend on any Backend, Domain, or Engine.

---

## 3. API Surface

### 3.1 Operation Summary

| Category | Operation | Method |
|----------|-----------|--------|
| Initialization | Initialize persistence subsystem | `initialize()` |
| Initialization | Shutdown persistence subsystem | `shutdown()` |
| Save | Persist complete snapshot | `save(snapshot)` |
| Load | Retrieve persisted snapshot | `load()` |
| Snapshot | Create explicit snapshot | `createSnapshot()` |
| Event Log | Append event | `saveEvent(event)` |
| Event Log | Retrieve all events | `loadEvents()` |
| Health | Check backend health | `health()` |
| Health | Check persistence status | `status()` |
| Maintenance | Clear all persisted data | `clear()` |
| Maintenance | Get persistence statistics | `statistics()` |

### 3.2 API Naming Convention

- All operations use camelCase.
- All operations are async (return Promises).
- All operations are idempotent where stated.
- All operations return a Result object (section 11).

### 3.3 Naming Alignment

Some API names differ intentionally from internal names for public API clarity:

| API Name (8.5) | Runtime Name (8.3) | Backend Name (8.4) | Notes |
|----------------|--------------------|--------------------|-------|
| `initialize()` | `init()` | `init()` | Public API uses full word |
| `shutdown()` | `close()` | `close()` | Public API uses descriptive name |
| `saveEvent()` | `saveEvent()` | `appendEvent()` | Backend uses `append` to clarify append-only semantics |
| `createSnapshot()` | `snapshot()` / `createSnapshot()` | N/A | Aligned with 8.3 section 7 |

---

## 4. Initialization Operations

### 4.1 `initialize(config)`

**Purpose:** Initialize the Persistence subsystem with a backend configuration.

**Input:**
```json
{
  "backend": "memory | indexeddb | file | null",
  "backendConfig": {},
  "durabilityMode": "immediate | deferred | snapshot",
  "snapshotOnCommit": true
}
```

**Output:**
```json
{
  "success": true,
  "backend": "indexeddb",
  "initializedAt": "ISO 8601",
  "persistenceId": "uuid"
}
```

**Errors:** `BACKEND_UNAVAILABLE`, `INVALID_CONFIGURATION`, `ALREADY_INITIALIZED`

**Idempotent:** Yes -- calling `initialize()` twice returns success with the existing `persistenceId`.

### 4.2 `shutdown()`

**Purpose:** Gracefully shut down the Persistence subsystem.

**Input:** None

**Output:**
```json
{
  "success": true,
  "closedAt": "ISO 8601",
  "finalSnapshot": true,
  "pendingOperations": 0
}
```

**Errors:** `PERSIST_FAILED` (if final flush fails), `BACKEND_NOT_INITIALIZED`

**Idempotent:** Yes -- calling `shutdown()` on an already-shut-down subsystem returns success.

---

## 5. Save Operations

### 5.1 `save(snapshot)`

**Purpose:** Persist a complete Graph state snapshot.

**Input:** `PersistenceSnapshot` (8.2 section 3)

**Output:**
```json
{
  "success": true,
  "persistedAt": "ISO 8601",
  "bytesWritten": 4096,
  "snapshotVersion": 42
}
```

**Errors:** `SERIALIZATION_FAILED`, `PERSIST_FAILED`, `PARTIAL_PERSIST`, `BACKEND_TIMEOUT`, `STORAGE_QUOTA_EXCEEDED`, `BACKEND_NOT_INITIALIZED`

**Idempotent:** Yes -- saving the same snapshot twice overwrites with identical data.

---

## 6. Load Operations

### 6.1 `load()`

**Purpose:** Retrieve the persisted Graph state snapshot.

**Input:** None

**Output:**
```json
{
  "success": true,
  "snapshot": {},
  "loadedAt": "ISO 8601",
  "bytesRead": 4096,
  "snapshotVersion": 42
}
```

Or if no persisted state exists:
```json
{
  "success": true,
  "snapshot": null,
  "loadedAt": "ISO 8601",
  "bytesRead": 0,
  "snapshotVersion": null
}
```

**Errors:** `DESERIALIZATION_FAILED`, `FORMAT_MISMATCH`, `VERSION_CONFLICT`, `BACKEND_UNAVAILABLE`, `BACKEND_NOT_INITIALIZED`

**Idempotent:** Yes -- loading twice returns identical data.

---

## 7. Snapshot Operations

### 7.1 `createSnapshot()`

**Purpose:** Create an explicit point-in-time snapshot of the current Graph state.

**Input:** None

**Output:**
```json
{
  "success": true,
  "snapshotId": "uuid",
  "createdAt": "ISO 8601",
  "bytesWritten": 4096,
  "nodeCount": 42,
  "edgeCount": 128
}
```

**Errors:** `SERIALIZATION_FAILED`, `PERSIST_FAILED`, `BACKEND_TIMEOUT`, `BACKEND_NOT_INITIALIZED`

**Idempotent:** No -- each call creates a new snapshot with a unique `snapshotId`.

---

## 8. Event Log Operations

### 8.1 `saveEvent(event)`

**Purpose:** Append a single event to the persistent event log.

**Input:** `PersistedEvent` (8.2 section 13)

**Output:**
```json
{
  "success": true,
  "eventId": "uuid",
  "appendedAt": "ISO 8601",
  "eventLogSize": 150
}
```

**Errors:** `PERSIST_FAILED`, `BACKEND_TIMEOUT`, `STORAGE_QUOTA_EXCEEDED`, `BACKEND_NOT_INITIALIZED`

**Idempotent:** No -- each call appends a new event (deduplication by `eventId` is the caller's responsibility).

### 8.2 `loadEvents()`

**Purpose:** Retrieve all persisted events in insertion order.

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

**Errors:** `DESERIALIZATION_FAILED`, `BACKEND_UNAVAILABLE`, `BACKEND_TIMEOUT`, `BACKEND_NOT_INITIALIZED`

**Idempotent:** Yes -- loading events twice returns identical data.

---

## 9. Health Operations

### 9.1 `health()`

**Purpose:** Check the health status of the persistence backend.

**Input:** None

**Output:**
```json
{
  "success": true,
  "status": "healthy | degraded | unhealthy",
  "backend": "indexeddb",
  "lastWrite": "ISO 8601 | null",
  "lastRead": "ISO 8601 | null",
  "error": null,
  "checkedAt": "ISO 8601"
}
```

**Errors:** None (health check itself does not fail)

**Idempotent:** Yes

### 9.2 `status()`

**Purpose:** Get the current operational status of the Persistence subsystem (lifecycle state, configuration, queue depth).

**Input:** None

**Output:**
```json
{
  "success": true,
  "initialized": true,
  "backend": "indexeddb",
  "durabilityMode": "immediate",
  "queueDepth": 0,
  "uptime": 3600000
}
```

**Errors:** None

**Idempotent:** Yes

---

## 10. Maintenance Operations

### 10.1 `clear()`

**Purpose:** Remove all persisted data (snapshot and event log).

**Input:** None

**Output:**
```json
{
  "success": true,
  "clearedAt": "ISO 8601"
}
```

**Errors:** `BACKEND_UNAVAILABLE`, `BACKEND_TIMEOUT`, `CLEAR_FAILED`, `BACKEND_NOT_INITIALIZED`

**Idempotent:** Yes

**Warning:** This operation is destructive. It removes all persisted Graph state and events.

### 10.2 `statistics()`

**Purpose:** Get cumulative persistence statistics for monitoring and diagnostics ( counters, sizes, timestamps ).

**Input:** None

**Output:**
```json
{
  "success": true,
  "snapshotExists": true,
  "snapshotSize": 4096,
  "snapshotVersion": 42,
  "eventLogSize": 150,
  "eventLogBytes": 2048,
  "totalSaves": 100,
  "totalLoads": 50,
  "totalSnapshots": 10,
  "totalEvents": 150,
  "retrievedAt": "ISO 8601"
}
```

**Errors:** None

**Idempotent:** Yes

---

## 11. Result Contracts

### 11.1 Standard Result Structure

All API operations return a Result object. The result shape is flat (no `data`/`metadata` wrapper):

```json
{
  "success": true,
  "persistedAt": "ISO 8601",
  "bytesWritten": 4096
}
```

Or on error:
```json
{
  "success": false,
  "error": {
    "code": "PERSIST_FAILED",
    "message": "Backend write failed",
    "retryable": true,
    "context": {}
  }
}
```

Each operation defines its own specific output fields (sections 4--10). The `success` field is always present.

### 11.2 Success and Error Results

| Field | Type | Description |
|-------|------|-------------|
| `success` | Boolean | `true` for success, `false` for error |
| `error.code` | String | Error code from taxonomy (only on error) |
| `error.message` | String | Human-readable error description (only on error) |
| `error.retryable` | Boolean | Whether the operation may succeed on retry (only on error) |
| `error.context` | Object | Additional error context (only on error) |

---

## 12. Error Contracts

### 12.1 Error Code Summary

| Error Code | Category | Retryable | Description |
|-----------|----------|-----------|-------------|
| `BACKEND_NOT_INITIALIZED` | Lifecycle | No | Persistence subsystem not initialized (maps to 8.1/8.4 `BACKEND_NOT_INITIALIZED`) |
| `ALREADY_INITIALIZED` | Lifecycle | No | Persistence subsystem already initialized |
| `INVALID_CONFIGURATION` | Configuration | No | Invalid backend configuration |
| `BACKEND_UNAVAILABLE` | Backend | Yes | Backend is not reachable |
| `BACKEND_CORRUPTED` | Backend | No | Backend reports internal corruption |
| `BACKEND_TIMEOUT` | Backend | Yes | Backend operation timed out |
| `STORAGE_QUOTA_EXCEEDED` | Backend | No | Storage limit reached |
| `SERIALIZATION_FAILED` | Serialization | No | Data cannot be serialized |
| `DESERIALIZATION_FAILED` | Serialization | No | Persisted data cannot be deserialized |
| `FORMAT_MISMATCH` | Serialization | No | Persisted format does not match expected schema |
| `VERSION_CONFLICT` | Serialization | No | Persisted version does not match expected version |
| `PERSIST_FAILED` | Transaction | Context-dependent | Write operation failed (retryable on first attempt, non-retryable after max retries) |
| `PARTIAL_PERSIST` | Transaction | No | Only part of the data was written (fatal) |
| `CLEAR_FAILED` | Maintenance | Yes | Clear operation failed |
| `PERSISTENCE_INTERNAL_ERROR` | System | No | Unexpected persistence error |

### 12.2 Error Response Structure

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

### 12.3 Recovery Error Mapping

Recovery-specific errors (`RECOVERY_FAILED`, `INTEGRITY_VIOLATION`, `REFERENCE_VIOLATION` from 8.1 section 14) are not directly exposed through the public API. They are mapped to API-level errors during the recovery pipeline:

| Recovery Error | API Error |
|---------------|-----------|
| `RECOVERY_FAILED` | `PERSISTENCE_INTERNAL_ERROR` |
| `INTEGRITY_VIOLATION` | `PERSISTENCE_INTERNAL_ERROR` |
| `REFERENCE_VIOLATION` | `PERSISTENCE_INTERNAL_ERROR` |

Recovery errors are logged at the Persistence Runtime level but surfaced to callers as generic persistence errors.

### 12.4 Error Handling Rules

- Errors never crash the caller -- all errors are returned in the Result object.
- Errors never corrupt in-memory state.
- `retryable: true` indicates the operation may succeed on retry.
- `retryable: false` indicates the operation will fail on retry.
- The caller must not retry non-retryable errors.

---

## 13. Versioning Strategy

### 13.1 API Version

The Persistence API version is independent of the persistence format version:

| Artifact | Version | Description |
|----------|---------|-------------|
| Persistence API | `1.0.0` | Public API surface |
| Persistence Format | `1.0.0` | Canonical serialization format |
| Backend Interface | `1.0.0` | Backend contract |

### 13.2 Versioning Rules

- API version follows semantic versioning (`MAJOR.MINOR.PATCH`).
- MAJOR: Breaking changes to the API surface.
- MINOR: New operations or new optional parameters.
- PATCH: Non-functional changes (documentation, error messages).

### 13.3 Backward Compatibility

- New API versions must be backward compatible with previous MINOR versions.
- Breaking changes require a MAJOR version bump.
- Deprecated operations remain available for at least one MAJOR version.

---

## 14. API Invariants

### 14.1 Behavioral Invariants

| ID | Invariant |
|----|-----------|
| PAI-001 | All operations are async and return Promises |
| PAI-002 | All operations return a Result object |
| PAI-003 | Errors never crash the caller |
| PAI-004 | Errors never corrupt in-memory state |
| PAI-005 | Idempotent operations produce identical results on repeated calls |
| PAI-006 | Non-idempotent operations produce unique results on each call |

### 14.2 State Invariants

| ID | Invariant |
|----|-----------|
| PAI-007 | Operations may not be called before `initialize()` |
| PAI-008 | Operations may not be called after `shutdown()` |
| PAI-009 | All operations are serialized -- only one operation executes at a time (consistent with 8.3 section 13) |

### 14.3 Data Invariants

| ID | Invariant |
|----|-----------|
| PAI-010 | `save()` persists the complete snapshot or fails entirely |
| PAI-011 | `load()` returns the complete snapshot or `null` |
| PAI-012 | `saveEvent()` appends a single event or fails |
| PAI-013 | `loadEvents()` returns all events in insertion order |
| PAI-014 | `clear()` removes all data or fails entirely |

---

## 15. Future Extensibility

### 15.1 Batch Operations

Future versions may support batching multiple save operations into a single API call.

### 15.2 Streaming Operations

Future versions may support streaming large snapshots to avoid memory pressure.

### 15.3 Filtered Event Loading

Future versions may support loading events filtered by type, time range, or other criteria.

### 15.4 Snapshot Comparison

Future versions may support comparing two snapshots to detect changes.

### 15.5 Export/Import

Future versions may support exporting and importing complete persistence state across backends.

### 15.6 Migration API

Future versions may expose a public API for schema migration.

---

*End of Document 8.5 -- Persistence API Specification*
