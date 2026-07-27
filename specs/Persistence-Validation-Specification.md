# Document 8.6 — Persistence Validation Specification

**Layer:** Persistence  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** Persistence validation rules, validation lifecycle, and validation result model  
**Part of:** KnowledgeOS Architecture — Persistence Layer  
**Depends On:** 7.7 (Graph Validation), 8.1 (Persistence Architecture), 8.2 (Persistence Data Model), 8.3 (Persistence Runtime), 8.4 (Backend Interface), 8.5 (Persistence API)

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [Validation Model](#2-validation-model)
3. [Validation Principles](#3-validation-principles)
4. [Validation Taxonomy](#4-validation-taxonomy)
5. [Format Validation](#5-format-validation)
6. [Snapshot Validation](#6-snapshot-validation)
7. [Serialization Validation](#7-serialization-validation)
8. [Recovery Validation](#8-recovery-validation)
9. [Pipeline Validation](#9-pipeline-validation)
10. [Validation Lifecycle](#10-validation-lifecycle)
11. [Validation Result Model](#11-validation-result-model)
12. [Validation Constraints](#12-validation-constraints)
13. [Future Extensibility](#13-future-extensibility)

---

## 1. Purpose

This document defines the validation rules, lifecycle, and result model for the Persistence subsystem. It specifies what constitutes a valid persisted state and a valid persistence operation.

This document does **not** duplicate Graph validation rules defined in 7.7. Graph-level validation (structural, entity, transaction, query, event) is referenced where applicable during recovery validation (section 8) but is not re-specified here.

**Scope inclusions:**
- Format version compatibility
- Snapshot structural integrity
- Serialization correctness
- Recovery integrity
- Pipeline ordering guards

**Scope exclusions:**
- Graph structural validation (7.7 section 5)
- Graph entity validation (7.7 section 6)
- Graph transaction validation (7.7 section 7)
- Graph query validation (7.7 section 8)
- Graph event validation (7.7 section 9)
- Backend implementation validation (8.4 section 11)
- API input validation (8.5 section 12)

---

## 2. Validation Model

### 2.1 Validation Definition

Persistence validation is the process of verifying that data entering or leaving the Persistence subsystem conforms to the contracts defined in the Persistence specification suite.

### 2.2 Validation Nature

Persistence validation is:

- **Declarative** — specifies what must be true, not how to check it.
- **Layered** — organized into five independent validation layers.
- **Cumulative** — a valid persisted state must pass all applicable layers.
- **Fail-fast** — validation halts at the first Error-severity violation.

### 2.3 Validation Scope

Persistence validation applies to:

- Data written to the Backend (save, snapshot, saveEvent).
- Data read from the Backend (load, loadEvents).
- Data recovered from the Backend (recovery pipeline).
- Data transmitted through the API (request validation).

---

## 3. Validation Principles

| ID | Principle | Description |
|----|-----------|-------------|
| PVP-1 | Validation is layer-scoped | Each validation layer has a distinct responsibility and rule set. |
| PVP-2 | Validation is cumulative | A valid state must pass all applicable layers. |
| PVP-3 | Validation is fail-fast | The first Error-severity violation halts validation. |
| PVP-4 | Validation never mutates data | Validation is read-only — it does not modify the data being validated. |
| PVP-5 | Validation is idempotent | Validating the same data multiple times produces the same result. |
| PVP-6 | Validation references Graph rules | Graph-level validation (7.7) is applied during recovery, not re-specified. |
| PVP-7 | Validation is backend-agnostic | Validation rules apply regardless of which Storage Backend is active. |
| PVP-8 | Validation produces structured results | All validation results conform to the result model (section 11). |

---

## 4. Validation Taxonomy

### 4.1 Layer Responsibilities

| # | Layer | ID Prefix | Subject | Validates |
|---|-------|-----------|---------|-----------|
| 1 | **Format** | `FV-` | Persisted format | Format version, compatibility, structure |
| 2 | **Snapshot** | `SaV-` | Snapshot entity | Snapshot-level structural integrity |
| 3 | **Serialization** | `SeV-` | Serialized data | Serialization correctness, type preservation |
| 4 | **Recovery** | `RV-` | Recovered state | Recovery integrity, idempotency |
| 5 | **Pipeline** | `PlV-` | Persistence pipeline | Pipeline stage ordering, atomicity |

### 4.2 Layer Interaction

```text
Format Validation (broadest — format compatibility)
    ↓
Snapshot Validation (snapshot-level structure)
    ↓
Serialization Validation (serialized data correctness)
    ↓
Recovery Validation (reconstructed state integrity)
    ↓
Pipeline Validation (pipeline stage ordering)
```

Layers are evaluated in order. A failure in an earlier layer prevents evaluation of later layers.

---

## 5. Format Validation

Format Validation verifies that persisted data uses a compatible format version and conforms to the expected structural schema.

### 5.1 Format Rules

| Rule ID | Rule | Severity |
|---------|------|----------|
| `FV-001` | Persisted data must contain a `formatVersion` field | Error |
| `FV-002` | `formatVersion` must be a valid semantic version string (`MAJOR.MINOR.PATCH`) | Error |
| `FV-003` | `formatVersion` MAJOR must match the Runtime's expected MAJOR version | Error |
| `FV-004` | `formatVersion` MINOR must not exceed the Runtime's supported MINOR version | Error |
| `FV-005` | Persisted data must contain a `graph` field | Error |
| `FV-006` | Persisted data must contain a `nodes` field (array) | Error |
| `FV-007` | Persisted data must contain an `edges` field (array) | Error |
| `FV-008` | Persisted data must contain a `counters` field (object) | Error |
| `FV-009` | Persisted data must contain a `participants` field (array) | Error |
| `FV-010` | Persisted data must not contain unrecognized top-level fields | Warning |
| `FV-011` | Persisted data must be valid JSON (parseable without error) | Error |
| `FV-012` | Persisted data must not be truncated (complete JSON structure) | Error |

### 5.2 Format Rule Descriptions

**FV-001:** Every persisted snapshot must declare its format version. This enables version detection and compatibility checking.

**FV-002:** The version must follow the format `MAJOR.MINOR.PATCH` where each component is a non-negative integer. Leading zeros are not permitted.

**FV-003:** A MAJOR version mismatch indicates an incompatible format change. The Runtime must not attempt to load data with a different MAJOR version.

**FV-004:** A higher MINOR version indicates new optional fields that the Runtime may not understand. The Runtime may choose to load but must ignore unrecognized fields.

**FV-005–FV-009:** The five required top-level fields define the minimum snapshot structure. Their presence is verified before any entity-level validation.

**FV-010:** Unrecognized top-level fields may indicate a newer format version or corruption. This is a Warning because forward-compatible readers may encounter unknown fields.

**FV-011:** The entire persisted payload must be valid JSON. Malformed JSON is an Error.

**FV-012:** A truncated payload (incomplete JSON) is an Error. This detects storage corruption or incomplete writes.

---

## 6. Snapshot Validation

Snapshot Validation verifies the structural integrity of the Snapshot entity as a whole, beyond individual entity validation.

### 6.1 Snapshot Rules

| Rule ID | Rule | Severity | References |
|---------|------|----------|------------|
| `SaV-001` | Snapshot must contain exactly one Graph entity | Error | 8.2 PS-001 |
| `SaV-002` | All Node IDs must be unique within the Snapshot | Error | 8.2 PS-002 |
| `SaV-003` | All Edge IDs must be unique within the Snapshot | Error | 8.2 PS-003 |
| `SaV-004` | All Edge sourceId/targetId must reference existing Nodes | Error | 8.2 PS-004 |
| `SaV-005` | `counters.nodeCount` must equal `nodes.length` | Error | 8.2 PS-005 |
| `SaV-006` | `counters.edgeCount` must equal `edges.length` | Error | 8.2 PS-006 |
| `SaV-007` | No duplicate Node-to-Object mappings may exist | Error | 8.2 PS-007 |
| `SaV-008` | Graph `metadata.version` must be monotonically increasing | Error | 8.2 PS-008 |
| `SaV-009` | Event log events must be ordered by timestamp | Error | 8.2 PS-010 |
| `SaV-010` | `participants` must contain only valid Participant entities | Error | 8.2 section 7 |
| `SaV-011` | Participant IDs must be unique across all Participants | Error | 8.2 section 7 |
| `SaV-012` | `counters.nodeCount` must be a non-negative integer | Error | 8.2 section 8 |
| `SaV-013` | `counters.edgeCount` must be a non-negative integer | Error | 8.2 section 8 |
| `SaV-014` | `graph.configuration` must conform to the Configuration Model | Error | 8.2 section 12 |

### 6.2 Snapshot Rule Descriptions

**SaV-001:** A Snapshot with zero or multiple Graph entities is structurally invalid. The Graph entity is the root of the Snapshot hierarchy.

**SaV-002–SaV-003:** ID uniqueness prevents identity conflicts. Duplicate IDs indicate corruption or a serialization error.

**SaV-004:** Edge referential integrity ensures that every Edge connects two existing Nodes. Orphaned Edges (referencing non-existent Nodes) indicate corruption.

**SaV-005–SaV-006:** Denormalized counters must match the actual entity counts. A mismatch indicates corruption or a failed partial write.

**SaV-007:** Each Knowledge Object may be mapped to at most one Node (7.2 section 3.3). Duplicate mappings indicate corruption.

**SaV-008:** Metadata version must increase monotonically across saves. A non-monotonic version indicates a corrupted or out-of-order load.

**SaV-009:** Events must be ordered by timestamp to enable correct replay. Out-of-order events indicate a corruption or append error.

**SaV-010–SaV-011:** Participant entities must be valid and have unique IDs. Invalid Participants indicate corruption.

**SaV-012–SaV-013:** Counter values must be non-negative integers. Negative or non-integer values indicate corruption.

**SaV-014:** Configuration must conform to the model defined in 8.2 section 12. Invalid configuration indicates corruption or a schema change.

---

## 7. Serialization Validation

Serialization Validation verifies that data is correctly serialized and deserialized without loss or transformation.

### 7.1 Serialization Rules

| Rule ID | Rule | Severity | References |
|---------|------|----------|------------|
| `SeV-001` | All required fields must be present in the serialized form | Error | 8.1 DC-P5 |
| `SeV-002` | No additional fields may be added by the Persistence layer | Error | 8.1 section 9.2 |
| `SeV-003` | Null values must be preserved (not omitted) | Error | 8.2 section 14.3 |
| `SeV-004` | UUIDs must be serialized as lowercase hyphenated strings | Error | 8.1 DC-P6 |
| `SeV-005` | Timestamps must be serialized as ISO 8601 UTC | Error | 8.2 section 14.3 |
| `SeV-006` | Empty arrays must serialize as `[]` (not `null` or omitted) | Error | 8.2 section 14.3 |
| `SeV-007` | Empty objects must serialize as `{}` (not `null` or omitted) | Error | 8.2 section 14.3 |
| `SeV-008` | String encoding must be UTF-8 | Error | 8.2 section 14.3 |
| `SeV-009` | Deserialized state must be structurally identical to the original | Error | 8.1 section 9.3 |
| `SeV-010` | UUIDs must match exactly after deserialization | Error | 8.1 DC-P6 |
| `SeV-011` | Metadata timestamps and versions must match exactly after deserialization | Error | 8.1 DC-P7 |
| `SeV-012` | Property values must survive JSON roundtrip without data loss | Error | 8.2 section 14.4 |

### 7.2 Serialization Rule Descriptions

**SeV-001:** Every field defined in the data model (8.2) must be present in the serialized output. Missing fields indicate an incomplete serialization.

**SeV-002:** The Persistence layer must not inject additional fields into the serialized data. Extra fields indicate a layering violation.

**SeV-003:** `null` values are semantically distinct from absent values. Omitting `null` fields changes the data structure.

**SeV-004:** UUIDs must use the canonical lowercase hyphenated format (e.g., `550e8400-e29b-41d4-a716-446655440000`). No other format is permitted.

**SeV-005:** Timestamps must use ISO 8601 format in UTC (e.g., `2026-07-27T10:00:00.000Z`). Local time or epoch formats are not permitted.

**SeV-006–SeV-007:** Empty collections must be explicitly represented as empty arrays or objects. Omitting them changes the data structure.

**SeV-008:** All string data must be encoded as UTF-8. No other encoding is permitted.

**SeV-009:** The serialization roundtrip (serialize → deserialize) must produce a structurally identical result. Any difference indicates a serialization bug.

**SeV-010:** UUIDs must be byte-identical after deserialization. No reassignment or generation is permitted.

**SeV-011:** Metadata timestamps and version numbers must be bit-identical after deserialization. Any drift indicates a serialization bug.

**SeV-012:** All JSON-serializable values (strings, numbers, booleans, arrays, objects, null) must survive the roundtrip without type coercion or data loss.

---

## 8. Recovery Validation

Recovery Validation verifies the integrity of state reconstructed from persisted data. This layer applies during the recovery pipeline (8.1 section 12) and references Graph validation rules from 7.7.

### 8.1 Recovery Rules

| Rule ID | Rule | Severity | References |
|---------|------|----------|------------|
| `RV-001` | Recovered Snapshot must pass all Format Validation rules | Error | FV-001–FV-012 |
| `RV-002` | Recovered Snapshot must pass all Snapshot Validation rules | Error | SaV-001–SaV-014 |
| `RV-003` | Recovered Snapshot must pass all Serialization Validation rules | Error | SeV-001–SeV-012 |
| `RV-004` | Recovered Graph must pass all Graph Structural Validation rules | Error | 7.7 SV-001–SV-014 |
| `RV-005` | Recovered Graph must pass all Graph Entity Validation rules | Error | 7.7 NV, EV, LV, PV |
| `RV-006` | All UUIDs in recovered state must match original persisted UUIDs | Error | 8.1 section 12 |
| `RV-007` | All metadata in recovered state must match original persisted metadata | Error | 8.1 DC-P7 |
| `RV-008` | Denormalized counters must be reconstructed from actual entity counts | Error | 8.1 section 12 |
| `RV-009` | Event log must be replayable in timestamp order without error | Error | 8.2 section 13 |
| `RV-010` | Recovery must be idempotent — loading the same state twice produces identical results | Error | 8.1 PP-5 |
| `RV-011` | Recovery must not emit events | Error | 8.1 section 12 |
| `RV-012` | Referential integrity must hold after recovery (Edges reference existing Nodes) | Error | 8.2 PS-004 |
| `RV-013` | Node-to-Object 1:1 mapping must hold after recovery | Error | 8.2 PS-007 |
| `RV-014` | Participant status transitions must be valid after recovery | Error | 8.2 section 7 |

### 8.2 Recovery Rule Descriptions

**RV-001–RV-003:** The recovered state must pass all Persistence-level validation before any Graph-level validation is attempted. This ensures the format, structure, and serialization are valid before entity-level checks.

**RV-004–RV-005:** After Persistence-level validation passes, Graph-level validation (7.7) is applied to the reconstructed Graph. This ensures the recovered Graph satisfies all structural and entity invariants.

**RV-006–RV-007:** Recovery must preserve all UUIDs and metadata exactly. Any discrepancy indicates corruption or a serialization bug.

**RV-008:** Counters are denormalized (stored alongside the data but also computable from the data). During recovery, counters are recomputed from actual entity counts to detect or repair mismatches.

**RV-009:** The event log must be replayable in order. If any event cannot be replayed, recovery fails.

**RV-010:** Loading the same persisted state multiple times must produce identical in-memory state. This ensures deterministic recovery.

**RV-011:** Recovery is a reconstruction operation, not a mutation. It must not emit events to the EventBus.

**RV-012–RV-013:** Referential integrity and the Node-to-Object 1:1 mapping must hold after recovery. Violations indicate corruption.

**RV-014:** Participant status must be consistent after recovery. Invalid status transitions indicate corruption.

---

## 9. Pipeline Validation

Pipeline Validation verifies that the Persistence pipeline executes in the correct order with the correct guards.

### 9.1 Pipeline Rules

| Rule ID | Rule | Severity | References |
|---------|------|----------|------------|
| `PlV-001` | Serialization must complete before Backend write begins | Error | 8.1 section 9 |
| `PlV-002` | Deserialization must complete before Runtime hydration begins | Error | 8.1 section 9 |
| `PlV-003` | Validation must pass at every pipeline stage | Error | 8.1 section 10 |
| `PlV-004` | Errors at any stage must halt the pipeline | Error | 8.1 section 10 |
| `PlV-005` | Save pipeline must be atomic — entire snapshot written or nothing | Error | 8.1 PP-4 |
| `PlV-006` | Load pipeline must not modify persisted data | Error | 8.3 section 6 |
| `PlV-007` | Recovery pipeline must produce a structurally valid Graph | Error | 8.1 section 12 |
| `PlV-008` | Pipeline must be idempotent where stated (save overwrites, load returns) | Error | 8.1 PP-5 |
| `PlV-009` | Backend write must complete before acknowledgment is returned | Error | 8.3 section 9 |
| `PlV-010` | Shutdown flush must complete before Backend is closed | Error | 8.3 section 15 |

### 9.2 Pipeline Rule Descriptions

**PlV-001–PlV-002:** Pipeline stages must execute in order. Serialization/deserialization must be complete before the next stage begins. Partial serialization before a write is a violation.

**PlV-003:** Every pipeline stage that includes validation must pass before proceeding. A validation failure at any stage halts the pipeline.

**PlV-004:** Errors must not be silently ignored. Any error at any pipeline stage must halt execution and propagate the error to the caller.

**PlV-005:** Save operations must be atomic. The Backend must either write the entire snapshot or nothing. Partial writes are not permitted.

**PlV-006:** Load operations must be read-only. They must not modify persisted data.

**PlV-007:** The recovery pipeline must produce a Graph that passes all validation rules. A recovered Graph that fails validation indicates corruption.

**PlV-008:** Save is idempotent (overwrites with identical data). Load is idempotent (returns identical data). These guarantees must hold.

**PlV-009:** Backend writes must be acknowledged before the caller is notified. This ensures durability guarantees.

**PlV-010:** During shutdown, any pending writes must complete before the Backend is closed. Data must not be lost during shutdown.

---

## 10. Validation Lifecycle

### 10.1 When Validation Occurs

| Phase | Validation Layers | Trigger | Reference |
|-------|-------------------|---------|-----------|
| **Save** | SeV (outbound) | Before Backend write | 8.3 section 5 |
| **Load** | FV, SaV, SeV (inbound) | After Backend read, before return | 8.3 section 6 |
| **Snapshot** | SeV (outbound) | Before Backend write | 8.3 section 7 |
| **SaveEvent** | SeV (event) | Before Backend append | 8.3 section 7A |
| **LoadEvents** | SeV (event) | After Backend read, before return | 8.3 section 7A |
| **Recovery** | FV, SaV, SeV, RV | During recovery pipeline | 8.1 section 12 |
| **API Request** | PlV (guards) | Before operation execution | 8.5 section 12 |

### 10.2 Validation Pipeline

```text
SAVE:
  Graph State
    → [SeV] Serialize entities
    → [PlV-001] Serialization complete?
    → Backend Write
    → Acknowledgment

LOAD:
  Backend Read
    → [FV] Format version check
    → [SaV] Snapshot structure check
    → [SeV] Deserialization check
    → [PlV-002] Deserialization complete?
    → Return to caller

RECOVERY:
  Backend Read
    → [FV] Format version check
    → [SaV] Snapshot structure check
    → [SeV] Deserialization check
    → [RV-004] Graph Structural Validation (7.7 SV)
    → [RV-005] Graph Entity Validation (7.7 NV/EV/LV/PV)
    → [RV] Recovery integrity checks
    → Graph Runtime Hydration
```

### 10.3 Validation Timing Rules

- Validation occurs synchronously within the pipeline stage.
- Validation must complete before the next stage begins.
- Validation failure halts the pipeline immediately (fail-fast).
- Validation does not modify the data being validated.
- Validation is idempotent — validating the same data produces the same result.

---

## 11. Validation Result Model

### 11.1 Result Structure

```json
{
  "status": "Valid | Invalid",
  "violations": [],
  "summary": {
    "totalRules": 50,
    "passed": 48,
    "failed": 2,
    "warnings": 0
  }
}
```

### 11.2 Violation Structure

```json
{
  "ruleId": "SaV-004",
  "severity": "Error",
  "message": "Edge 'e3' references non-existent Node 'n99'",
  "entityId": "e3",
  "entityType": "Edge",
  "context": {
    "sourceId": "n1",
    "targetId": "n99"
  }
}
```

### 11.3 Severity Levels

| Severity | Description | Impact |
|----------|-------------|--------|
| **`Error`** | Violates a Persistence invariant | **Blocks** the operation |
| **`Warning`** | Violates a best practice or recommended constraint | Does **not** block; logged for review |

### 11.4 Status Semantics

| Status | Meaning |
|--------|---------|
| **`Valid`** | All Error-level rules passed. Warnings may exist. |
| **`Invalid`** | At least one Error-level rule failed. |

### 11.5 Result Composition

- Composite result = union of all individual layer results.
- If any individual result is `Invalid`, the composite is `Invalid`.
- Warnings do **not** affect the `Valid` status.
- Validation halts at the first Error in a layer (fail-fast within layer).
- Cross-layer validation continues after a layer completes (all rules in a layer are evaluated before moving to the next).

---

## 12. Validation Constraints

| ID | Constraint |
|----|------------|
| PVC-1 | Validation must not mutate the data being validated |
| PVC-2 | Validation must not mutate Backend state |
| PVC-3 | Validation must not modify in-memory Runtime state |
| PVC-4 | Validation must be backend-agnostic — rules apply regardless of Backend implementation |
| PVC-5 | Validation must be deterministic — the same data always produces the same result |
| PVC-6 | Validation must be complete — all applicable rules must be evaluated |
| PVC-7 | Validation must be ordered — earlier layers must pass before later layers are evaluated |
| PVC-8 | Validation errors must include the violated rule ID |
| PVC-9 | Validation errors must include a human-readable message |
| PVC-10 | Validation must not silently ignore corruption — all corruption must be reported |

---

## 13. Future Extensibility

### 13.1 Schema Migration Validation

Future versions may define validation rules for schema migration operations (e.g., migrating from format version `1.0.0` to `2.0.0`).

### 13.2 Cross-Backend Validation

Future versions may define validation rules for cross-backend operations (e.g., migrating data from one Backend to another).

### 13.3 Checksum Validation

Future versions may add checksum-based validation to detect silent corruption (e.g., CRC32 or SHA-256 checksums stored alongside the data).

### 13.4 Partial Snapshot Validation

Future versions may define validation rules for partial snapshots (e.g., incremental saves that only persist changed entities).

### 13.5 Validation Metrics

Future versions may define validation metrics (e.g., validation duration, rule evaluation counts) for monitoring and diagnostics.

### 13.6 Custom Validation Rules

Future versions may support custom validation rules that can be registered by Domain modules to validate domain-specific constraints during persistence.

---

## Appendix A: Validation Rule Count

| Layer | ID Prefix | Rule Count |
|-------|-----------|------------|
| Format | `FV-` | 12 |
| Snapshot | `SaV-` | 14 |
| Serialization | `SeV-` | 12 |
| Recovery | `RV-` | 14 |
| Pipeline | `PlV-` | 10 |
| **Total** | | **62** |

---

## Appendix B: Validation Rule Summary by Severity

| Severity | Count | Percentage |
|----------|-------|------------|
| **Error** | 60 | 96.8% |
| **Warning** | 2 | 3.2% |
| **Total** | **62** | 100% |

The 2 Warning-severity rules are:

1. `FV-010` — Persisted data must not contain unrecognized top-level fields
2. (Reserved for future extensibility)

---

## Appendix C: Cross-Document Validation References

| This Document | References | Context |
|---------------|------------|---------|
| SaV-001–SaV-014 | 8.2 PS-001–PS-010 | Snapshot invariants |
| SeV-001–SeV-012 | 8.1 DC-P5–DC-P8, section 9 | Serialization integrity |
| RV-004–RV-005 | 7.7 SV, NV, EV, LV, PV | Graph validation during recovery |
| RV-006–RV-007 | 8.1 DC-P6–DC-P7 | UUID and metadata preservation |
| RV-008 | 8.1 section 12 | Counter reconstruction |
| RV-010 | 8.1 PP-5 | Idempotency |
| PlV-001–PlV-002 | 8.1 section 9 | Serialization ordering |
| PlV-005 | 8.1 PP-4, 8.4 BI-001 | Atomicity |
| PlV-009 | 8.3 section 9 | Write acknowledgment |
| PlV-010 | 8.3 section 15 | Shutdown flush |
