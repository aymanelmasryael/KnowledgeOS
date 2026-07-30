# Persistence

The Persistence subsystem (Layer 1) provides data storage abstraction. It manages graph state persistence, event logging, and recovery.

## Architecture

```
PersistenceAPI → PersistenceRuntime → PersistenceBackend (interface)
                                         ↓
                                   MemoryBackend
                                   NullBackend
```

## Implemented Backends

| Backend | Description |
|---------|-------------|
| **MemoryBackend** | In-memory storage — volatile, lost on process restart. For development and testing. |
| **NullBackend** | No-op — all writes succeed without persisting, all reads return empty. For disabling persistence. |

The `PersistenceBackend` interface defines the contract for any storage backend. Additional backends (SQLite, PostgreSQL) can be implemented against this interface.

## Validation

62 validation rules across 5 layers:

| Layer | Rules | Purpose |
|-------|-------|---------|
| Format Validation (FV) | 12 | Validates data format and structure |
| Snapshot Validation (SaV) | 14 | Validates graph snapshot integrity |
| Serialization Validation (SeV) | 13 | Validates serialization/deserialization |
| Recovery Validation (RV) | 11 | Validates recovery process |
| Pipeline Validation (PlV) | 12 | Validates operation pipeline |

## API

The `PersistenceAPI` class provides the public surface:

- `initialize(backend, config?)` — Initialize with a backend
- `save(snapshot)` — Persist a graph snapshot
- `load()` — Load the persisted snapshot
- `saveEvent(event)` — Append to event log
- `loadEvents()` — Retrieve all events
- `health()` — Backend health check
- `status()` — Runtime status
- `clear()` — Remove all data
- `shutdown()` — Graceful shutdown

## Tests

92 tests.

## Specifications

- [Persistence Architecture](../specs/Persistence-Architecture-Specification.md)
- [Persistence Data Model](../specs/Persistence-Data-Model-Specification.md)
- [Persistence Backend Interface](../specs/Persistence-Backend-Interface-Specification.md)
- [Persistence Runtime](../specs/Persistence-Runtime-Specification.md)
- [Persistence API](../specs/Persistence-API-Specification.md)
- [Persistence Validation](../specs/Persistence-Validation-Specification.md)
