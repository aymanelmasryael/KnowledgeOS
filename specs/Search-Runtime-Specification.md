# Document 9.3 — Search Runtime Specification

**Layer:** Search & Indexing  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** Search runtime behavior, index lifecycle, query execution, event-driven indexing, consistency, concurrency, and failure handling  
**Part of:** KnowledgeOS Architecture — Search & Indexing Layer  
**Depends On:** 7.3 (Graph Runtime), 7.6 (Graph Events), 9.1 (Search Architecture), 9.2 (Search Data Model)

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [Runtime Model](#2-runtime-model)
3. [State Machine](#3-state-machine)
4. [Initialization Lifecycle](#4-initialization-lifecycle)
5. [Index Build Lifecycle](#5-index-build-lifecycle)
6. [Index Update Lifecycle](#6-index-update-lifecycle)
7. [Search Execution Lifecycle](#7-search-execution-lifecycle)
8. [Event-Driven Indexing Flow](#8-event-driven-indexing-flow)
9. [Rebuild and Synchronization](#9-rebuild-and-synchronization)
10. [Consistency Transitions](#10-consistency-transitions)
11. [Concurrency Model](#11-concurrency-model)
12. [Failure and Retry](#12-failure-and-retry)
13. [Shutdown Lifecycle](#13-shutdown-lifecycle)
14. [Runtime Invariants](#14-runtime-invariants)

---

## 1. Purpose

This document defines the operational behavior of the Search subsystem during execution. It specifies how indexes are built, maintained, queried, and rebuilt — independent of indexing algorithms, storage implementations, and query ranking techniques.

---

## 2. Runtime Model

### 2.1 Runtime Components

| Component | Responsibility |
|-----------|---------------|
| **Index Manager** | Coordinates index lifecycle: creation, update, rebuild, invalidation |
| **Event Listener** | Subscribes to Graph events and queues index updates |
| **Update Queue** | Buffers index updates for asynchronous processing |
| **Query Executor** | Executes search queries against indexes |
| **Consistency Monitor** | Tracks index freshness and triggers synchronization |

### 2.2 Runtime Principles

| ID | Principle | Description |
|----|-----------|-------------|
| RP-1 | Asynchronous Indexing | Index updates are processed asynchronously; they do not block Graph mutations. |
| RP-2 | Single-Threaded Indexing | Index updates are processed one at a time (sequential queue). |
| RP-3 | Concurrent Queries | Multiple search queries may execute concurrently against the index. |
| RP-4 | Event-Driven Updates | Index updates are triggered by Graph events, not by polling. |
| RP-5 | Eventually Consistent | Indexes may lag behind Graph state by a small margin. |
| RP-6 | Idempotent Updates | Processing the same Graph event multiple times produces the same index state. |
| RP-7 | Graceful Degradation | The Search subsystem remains operational during index updates. |

---

## 3. State Machine

### 3.1 Runtime States

| State | Description |
|-------|-------------|
| `Uninitialized` | Runtime has not been initialized |
| `Initializing` | Runtime is connecting to the Graph and building initial indexes |
| `Ready` | Runtime is operational and accepting queries |
| `Updating` | Runtime is processing index updates from Graph events |
| `Rebuilding` | Runtime is rebuilding indexes from scratch |
| `Suspended` | Runtime is temporarily suspended (not accepting queries) |
| `Closed` | Runtime has been shut down (terminal state) |

### 3.2 State Transitions

| From | To | Trigger | Guard |
|------|----|---------|-------|
| `Uninitialized` | `Initializing` | `init()` called | No operation in progress |
| `Initializing` | `Ready` | Initial index build complete | All indexes built |
| `Initializing` | `Closed` | `init()` fails | Fatal error |
| `Ready` | `Updating` | Graph event received | Index update available |
| `Updating` | `Ready` | Update processing complete | No more pending updates |
| `Ready` | `Rebuilding` | `rebuild()` called | No operation in progress |
| `Rebuilding` | `Ready` | Rebuild complete | All indexes rebuilt |
| `Ready` | `Suspended` | `suspend()` called | No pending operations |
| `Suspended` | `Ready` | `resume()` called | No operation in progress |
| `Ready` | `Closed` | `close()` called | No pending operations |
| `Updating` | `Closed` | `close()` called during update | Graceful shutdown (drain queue) |
| `Closed` | — | — | Terminal state |

### 3.3 State Rules

- No search queries may be executed in `Uninitialized` or `Initializing` state.
- No search queries may be executed in `Suspended` state.
- Search queries may execute in `Ready` and `Updating` state.
- Index updates may not begin in `Suspended` or `Rebuilding` state.
- `close()` drains the update queue before closing (graceful shutdown).
- `Closed` is a terminal state — the Runtime cannot be re-initialized.

---

## 4. Initialization Lifecycle

### 4.1 Init Sequence

```text
init()
  ↓
Connect to Graph Runtime
  ↓
Subscribe to Graph events
  ↓
Check for existing index
  ↓
  ├── Index exists → Load index, validate, transition to Ready
  │
  └── No index → Build initial index from Graph state
        ↓
      Full index build
        ↓
      Transition to Ready
```

### 4.2 Init Rules

- `init()` must be called exactly once before any other operation.
- `init()` validates the Graph connection before subscribing to events.
- If `init()` fails, the Runtime transitions to `Closed`.
- `init()` does not process Graph events until the initial index build is complete.
- The initial index build reads the complete Graph state through the Graph Query interface (7.4).

### 4.3 Init Failure Handling

| Failure | Response |
|---------|----------|
| Graph unavailable | `init()` fails, state becomes `Closed` |
| Graph event subscription fails | `init()` fails, state becomes `Closed` |
| Initial index build fails | `init()` fails, state becomes `Closed` |

---

## 5. Index Build Lifecycle

### 5.1 Full Build Sequence

```text
Build Requested
  ↓
Set state → "building" (index) / "Rebuilding" (runtime)
  ↓
Read complete Graph state
  ↓
For each Node:
  ↓
  Create SearchDocument
  ↓
  Extract labels → Populate label fields
  ↓
  Extract properties → Tokenize text fields → Create tokens
  ↓
  Create SearchFields
  ↓
  Add to index
  ↓
For each Edge:
  ↓
  Create SearchDocument
  ↓
  Extract type, labels, properties → Create tokens
  ↓
  Add to index
  ↓
Build Inverted Index from all tokens
  ↓
Build Field Index from all field values
  ↓
Set state → "ready" (index) / "Ready" (runtime)
```

### 5.2 Build Rules

- A full build reads the complete Graph state — no incremental updates during build.
- The build must process all Nodes and Edges — no partial builds.
- The build must be atomic — the index is either fully built or not available.
- During build, the Search subsystem does not accept queries.
- The build must complete within a configurable timeout.

### 5.3 Build Failure Handling

| Failure | Response |
|---------|----------|
| Graph read fails | Abort build, set state → `Closed` |
| Tokenization fails | Skip affected document, log warning, continue build |
| Index write fails | Abort build, set state → `Closed` |
| Timeout exceeded | Abort build, set state → `Closed` |

---

## 6. Index Update Lifecycle

### 6.1 Incremental Update Sequence

```text
Graph Event Received
  ↓
Validate event
  ↓
Determine affected SearchDocument(s)
  ↓
  ├── NodeCreated → Create new SearchDocument, add to index
  ├── NodeUpdated → Re-index affected fields, update index
  ├── NodeDeleted → Remove SearchDocument from all indexes
  ├── EdgeCreated → Create new SearchDocument, add to index
  ├── EdgeUpdated → Re-index affected fields, update index
  ├── EdgeDeleted → Remove SearchDocument from all indexes
  ├── LabelAdded → Update label field, update Field Index
  └── LabelRemoved → Update label field, update Field Index
  ↓
Update Inverted Index
  ↓
Update Field Index
  ↓
Update index metadata (documentCount, lastUpdatedAt)
  ↓
Event processed
```

### 6.2 Update Rules

- Updates are processed one at a time (single-threaded queue).
- Updates are idempotent — processing the same event twice produces the same index state.
- Updates do not block search queries.
- Updates are asynchronous — the Graph Runtime does not wait for index updates.
- Failed updates are retried according to the retry policy (section 12).

### 6.3 Update Failure Handling

| Failure | Response |
|---------|----------|
| Graph entity not found | Skip update, log warning |
| Tokenization fails | Skip affected field, log warning, continue update |
| Index write fails | Retry according to retry policy |
| Max retries exceeded | Log error, skip event, continue processing queue |

---

## 7. Search Execution Lifecycle

### 7.1 Query Sequence

```text
Search Query Received
  ↓
Validate query
  ↓
Check Runtime state (must be Ready or Updating)
  ↓
Parse query into structured form
  ↓
Plan index lookups (determine which indexes to use)
  ↓
Execute index lookups (may be parallel across indexes)
  ↓
Merge results from multiple indexes
  ↓
Score results (relevance scoring)
  ↓
Rank results (sort by score)
  ↓
Apply limit and offset
  ↓
Format results (highlights, snippets)
  ↓
Return SearchResults
```

### 7.2 Query Rules

- Queries are read-only — they never modify index state.
- Queries are deterministic — the same query against the same index state produces the same results.
- Queries are bounded — every query must specify a maximum result count.
- Queries may execute concurrently with index updates.
- Queries do not block on index updates.
- Queries against a stale index return results based on the current index state (not the latest Graph state).

### 7.3 Query Failure Handling

| Failure | Response |
|---------|----------|
| Invalid query | Return error immediately |
| Runtime not ready | Return error immediately |
| Index unavailable | Return error for the affected index |
| Scoring fails | Return results without scores, log warning |
| Timeout exceeded | Return partial results, log warning |

---

## 8. Event-Driven Indexing Flow

### 8.1 Event Subscription

The Search Runtime subscribes to the following Graph events (defined in 7.6):

| Event | Handler |
|-------|---------|
| `NodeCreated` | Create SearchDocument from Node |
| `NodeUpdated` | Re-index changed fields of Node's SearchDocument |
| `NodeDeleted` | Remove Node's SearchDocument from all indexes |
| `EdgeCreated` | Create SearchDocument from Edge |
| `EdgeUpdated` | Re-index changed fields of Edge's SearchDocument |
| `EdgeDeleted` | Remove Edge's SearchDocument from all indexes |
| `LabelAdded` | Update label field in affected SearchDocument |
| `LabelRemoved` | Update label field in affected SearchDocument |

### 8.2 Event Processing Rules

- Events are processed in the order received (FIFO).
- Events are processed asynchronously — the Graph Runtime does not wait for index updates.
- Duplicate events are detected by event ID and skipped.
- Events referencing non-existent entities are logged and skipped.
- The event listener does not block the Graph Runtime.

### 8.3 Event Queue

```text
Graph Event
  ↓
Event Listener receives event
  ↓
Validate event structure
  ↓
Check for duplicate (by eventId)
  ↓
  ├── Duplicate → Skip, log debug
  └── Unique → Add to Update Queue
        ↓
      Update Queue processes events sequentially
        ↓
      Index Manager applies updates
        ↓
      Index updated
```

### 8.4 Event Queue Rules

- The queue is FIFO — events are processed in order.
- The queue has a configurable maximum depth (default: 1000).
- If the queue exceeds the maximum depth, new events are rejected with a warning.
- The queue is drained during graceful shutdown.

---

## 9. Rebuild and Synchronization

### 9.1 Rebuild Trigger

A full rebuild is triggered when:

- The index is corrupted.
- The index schema version is incompatible.
- A manual rebuild is requested.
- The consistency state is `"stale"` and incremental updates are insufficient.

### 9.2 Rebuild Sequence

```text
Rebuild Requested
  ↓
Set runtime state → "Rebuilding"
  ↓
Set all index states → "rebuilding"
  ↓
Discard existing indexes
  ↓
Read complete Graph state
  ↓
Build new indexes from scratch (section 5)
  ↓
Validate rebuilt indexes
  ↓
  ├── Valid → Set index states → "ready", set runtime state → "Ready"
  └── Invalid → Set index states → "error", set runtime state → "Closed"
```

### 9.3 Rebuild Rules

- Rebuilds are exclusive — only one rebuild may execute at a time.
- During rebuild, the Search subsystem does not accept queries.
- Rebuilds discard existing indexes before building new ones.
- Rebuilds read the complete Graph state — no incremental updates during rebuild.
- Rebuilds must complete within a configurable timeout.

### 9.4 Synchronization

Synchronization ensures the index is consistent with the Graph state:

| Sync Type | Trigger | Behavior |
|-----------|---------|----------|
| **Incremental** | Graph events | Process pending events from the queue |
| **Full Rebuild** | Manual or corruption | Discard and rebuild from scratch |
| **Validation** | Startup or manual | Verify index integrity against Graph state |

### 9.5 Synchronization Rules

- Incremental sync is preferred over full rebuild.
- Full rebuild is a last resort when incremental sync is insufficient.
- Validation does not modify the index — it only checks consistency.
- Validation failures trigger a full rebuild.

---

## 10. Consistency Transitions

### 10.1 Consistency State Machine

```text
synchronized
  ↓ (Graph event received)
updating
  ↓ (all events processed)
synchronized

synchronized
  ↓ (rebuild requested)
rebuilding
  ↓ (rebuild complete)
synchronized

updating
  ↓ (events exceed threshold)
stale
  ↓ (rebuild triggered)
rebuilding
  ↓ (rebuild complete)
synchronized
```

### 10.2 Consistency State Rules

| State | Queryable | Indexable | Description |
|-------|-----------|-----------|-------------|
| `synchronized` | Yes | Yes | Index is fully in sync with Graph |
| `updating` | Yes | Yes | Index is processing updates |
| `rebuilding` | No | No | Index is being rebuilt |
| `stale` | Yes | Yes | Index is out of sync (pending updates) |

### 10.3 Consistency Transition Rules

- Transitions are triggered by operational events, not by time.
- `synchronized` → `updating` is triggered by a Graph event.
- `updating` → `synchronized` is triggered when all pending events are processed.
- `updating` → `stale` is triggered when the pending event count exceeds a threshold.
- `stale` → `rebuilding` is triggered when a rebuild is requested.
- `rebuilding` → `synchronized` is triggered when the rebuild completes successfully.

---

## 11. Concurrency Model

### 11.1 Indexing Concurrency

- Index updates are **single-threaded** — one update at a time.
- Concurrent Graph events are queued (FIFO order).
- Index updates do not block search queries.

### 11.2 Query Concurrency

- Multiple search queries may execute **concurrently**.
- Queries read from the index without locking.
- Queries may execute during index updates (read-write separation).

### 11.3 Concurrency Rules

| Rule | Description |
|------|-------------|
| CQ-1 | Index updates are serialized (one at a time) |
| CQ-2 | Search queries are concurrent (multiple at a time) |
| CQ-3 | Queries do not block on index updates |
| CQ-4 | Index updates do not block on queries |
| CQ-5 | Rebuilds are exclusive (no queries, no updates) |
| CQ-6 | The update queue has a maximum depth |

---

## 12. Failure and Retry

### 12.1 Failure Categories

| Category | Examples | Retryable? |
|----------|----------|------------|
| **Transient** | Graph temporarily unavailable, tokenization timeout | Yes |
| **Persistent** | Index corruption, schema incompatibility | No |
| **Fatal** | Graph permanently unavailable, out of memory | No |

### 12.2 Retry Strategy

| Retry | Delay | Max Retries | Backoff |
|-------|-------|-------------|---------|
| First | 0ms | — | None |
| Second | 100ms | — | Linear |
| Third | 300ms | — | Linear |
| Exhausted | — | 3 | Return error |

### 12.3 Retry Rules

- Only transient failures are retried.
- Persistent and fatal failures are returned immediately.
- Retry does not duplicate the operation — the same operation is retried.
- After max retries, the error is logged and the event is skipped.

### 12.4 Failure Impact on Queries

| Failure Type | Impact on Queries |
|--------------|-------------------|
| Index update fails | Queries continue against current index state |
| Index build fails | Queries are unavailable (Runtime not Ready) |
| Index corruption detected | Queries are unavailable (triggers rebuild) |
| Graph event listener fails | No new index updates (queries continue) |

---

## 13. Shutdown Lifecycle

### 13.1 Shutdown Sequence

```text
close() called
  ↓
Set state → "Closed"
  ↓
Unsubscribe from Graph events
  ↓
Drain update queue (process pending events)
  ↓
Persist index state (if applicable)
  ↓
Release resources
  ↓
Shutdown complete
```

### 13.2 Shutdown Rules

- `close()` drains the update queue before closing (graceful shutdown).
- `close()` is idempotent — calling `close()` on a closed Runtime is a no-op.
- `close()` must not lose pending index updates.
- If shutdown fails to drain the queue, the error is logged but the Runtime still closes.

---

## 14. Runtime Invariants

### 14.1 State Invariants

| ID | Invariant |
|----|-----------|
| SRI-001 | No operations may be called before `init()` |
| SRI-002 | No operations may be called after `close()` |
| SRI-003 | Only one index build/rebuild may execute at a time |
| SRI-004 | `close()` is only permitted from `Ready`, `Updating`, or `Suspended` state |
| SRI-005 | `Closed` is a terminal state |

### 14.2 Indexing Invariants

| ID | Invariant |
|----|-----------|
| SRI-006 | Index updates are serialized (one at a time) |
| SRI-007 | Index updates are idempotent |
| SRI-008 | Index updates are asynchronous (do not block Graph mutations) |
| SRI-009 | Full builds read the complete Graph state |
| SRI-010 | Full builds are atomic (index either fully built or not available) |

### 14.3 Query Invariants

| ID | Invariant |
|----|-----------|
| SRI-011 | Queries are read-only |
| SRI-012 | Queries are deterministic |
| SRI-013 | Queries are bounded (maximum result count required) |
| SRI-014 | Queries may execute concurrently with index updates |
| SRI-015 | Queries do not block on index updates |

### 14.4 Event Invariants

| ID | Invariant |
|----|-----------|
| SRI-016 | Events are processed in FIFO order |
| SRI-017 | Duplicate events are detected and skipped |
| SRI-018 | Events referencing non-existent entities are logged and skipped |
| SRI-019 | The event listener does not block the Graph Runtime |
| SRI-020 | The event queue has a maximum depth |

### 14.5 Consistency Invariants

| ID | Invariant |
|----|-----------|
| SRI-021 | The consistency state accurately reflects index freshness |
| SRI-022 | `synchronized` state implies no pending updates |
| SRI-023 | `rebuilding` state implies no queries are accepted |
| SRI-024 | `stale` state triggers a rebuild when the threshold is exceeded |
