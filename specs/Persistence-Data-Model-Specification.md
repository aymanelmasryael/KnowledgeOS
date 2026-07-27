# Persistence Data Model Specification

**Document Status:** Ready for Architectural Review
**Version:** 1.0
**Date:** 2026-07-27
**Author:** Ayman Elmasry
**Scope:** Persistence Layer — Data Model Only
**Part of:** Phase 8 — Persistence Specification
**Depends On:** Document 7.2 (Graph Data Model), Document 8.1 (Persistence Architecture)

---

## Table of Contents

1. Purpose
2. Data Model Overview
3. Persistence Snapshot
4. Graph Entity
5. Node Entity
6. Edge Entity
7. Participant Entity
8. Runtime Counters
9. Metadata Model
10. Identity Model
11. Reference Model
12. Configuration Model
13. Persisted Event Model
14. Serialization Schema
15. Compatibility Rules
16. Schema Evolution
17. Persistence Invariants

---

## 1. Purpose

This document defines the **data model** for persisted Knowledge Graph state.

It answers:

> **"How is Knowledge Graph state represented in persistent storage, and what invariants govern that representation?"**

This document specifies:

- What entities are persisted and their exact fields
- How entities are serialized
- How identity, references, and metadata are preserved
- How versioning and compatibility are maintained

It does **not** specify:

- How data is stored on disk or in a database (Document 8.3)
- How transactions are managed (Document 8.4)
- How state is recovered (Document 8.5)
- API contracts for persistence (Document 8.6)

---

## 2. Data Model Overview

The Persistence data model mirrors the Graph data model (Document 7.2) with these adaptations:

| Adaptation | Reason |
|-----------|--------|
| Graph includes `configuration` | Configuration must survive restarts (8.1 section 7.1) |
| Participant includes `status` and `activatedAt` | Participant lifecycle must be reconstructable (7.3 section 5) |
| Runtime Counters are separate | `nodeCount`/`edgeCount` are denormalized, not Graph properties (8.1 section 7.1) |
| Snapshot envelope wraps all entities | Single atomic persistence unit (8.1 section 11) |
| Format version is top-level | Schema migration support (8.1 section 9.5) |

---

## 3. Persistence Snapshot

The top-level persistence unit is the **Snapshot** -- a single atomic representation of the entire Graph state.

### 3.1 Snapshot Structure

```json
{
  "formatVersion": "1.0.0",
  "graph": {},
  "nodes": [],
  "edges": [],
  "participants": [],
  "counters": {},
  "eventLog": []
}
```

### 3.2 Snapshot Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `formatVersion` | String | Yes | Semantic version of the persistence format (currently "1.0.0") |
| `graph` | GraphSnapshot | Yes | The Graph entity (singleton) |
| `nodes` | Array of NodeSnapshot | Yes | All Nodes in the Graph (may be empty) |
| `edges` | Array of EdgeSnapshot | Yes | All Edges in the Graph (may be empty) |
| `participants` | Array of ParticipantSnapshot | Yes | All registered Participants (may be empty) |
| `counters` | CountersSnapshot | Yes | Denormalized Runtime counters |
| `eventLog` | Array of PersistedEvent | No | Committed events (optional, for event-sourced recovery) |

### 3.3 Snapshot Invariants

- `formatVersion` must be a valid semantic version string.
- `graph` must contain exactly one Graph entity.
- `nodes` must contain only unique Node IDs.
- `edges` must contain only unique Edge IDs.
- `edges` must not reference non-existent Nodes (referential integrity).
- `counters.nodeCount` must equal `nodes.length`.
- `counters.edgeCount` must equal `edges.length`.
- `eventLog` events must be ordered by `timestamp` (if present).

---

## 4. Graph Entity

### 4.1 Graph Snapshot Structure

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "KnowledgeOS Graph",
  "description": "Primary knowledge graph",
  "version": "1.0.0",
  "properties": {},
  "configuration": {
    "allowSelfLoops": true
  },
  "metadata": {
    "createdAt": "2026-07-27T10:00:00.000Z",
    "createdBy": "550e8400-e29b-41d4-a716-446655440001",
    "modifiedAt": "2026-07-27T12:00:00.000Z",
    "modifiedBy": "550e8400-e29b-41d4-a716-446655440001",
    "version": 42,
    "revision": null
  }
}
```

### 4.2 Graph Fields

| Field | Type | Required | Mutability | Source |
|-------|------|----------|------------|--------|
| `id` | UUID | Yes | Immutable | 7.2 section 2.2 |
| `name` | String | Yes | Mutable | 7.2 section 2.2 |
| `description` | String | No | Mutable | 7.2 section 2.2 |
| `version` | String | Yes | Mutable | 7.2 section 2.2 (schema version) |
| `properties` | Map of String to Any | Yes | Mutable | 7.2 section 2.2 |
| `configuration` | ConfigurationSnapshot | Yes | Mutable | 8.1 section 7.1 |
| `metadata` | MetadataSnapshot | Yes | System-managed | 7.2 section 7 |

### 4.3 Graph Invariants

- `id` must be a valid UUID (RFC 4122, lowercase hyphenated).
- `name` must be a non-empty string.
- `version` must be a valid semantic version string.
- `properties` must be a JSON-serializable map (may be empty).
- `configuration` must conform to the Configuration Model (section 12).
- `metadata` must conform to the Metadata Model (section 9).

---

## 5. Node Entity

### 5.1 Node Snapshot Structure

```json
{
  "id": "660e8400-e29b-41d4-a716-446655440002",
  "objectId": "770e8400-e29b-41d4-a716-446655440003",
  "labels": ["algebra", "theorem"],
  "properties": {
    "domain": "mathematics",
    "difficulty": "advanced"
  },
  "metadata": {
    "createdAt": "2026-07-27T10:00:00.000Z",
    "createdBy": "550e8400-e29b-41d4-a716-446655440001",
    "modifiedAt": "2026-07-27T10:00:00.000Z",
    "modifiedBy": "550e8400-e29b-41d4-a716-446655440001",
    "version": 1,
    "revision": null
  }
}
```

### 5.2 Node Fields

| Field | Type | Required | Mutability | Source |
|-------|------|----------|------------|--------|
| `id` | UUID | Yes | Immutable | 7.2 section 3.2 |
| `objectId` | UUID | Yes | Immutable | 7.2 section 3.2 |
| `labels` | Array of Label | Yes | Mutable | 7.2 section 3.2 |
| `properties` | Map of String to Any | Yes | Mutable | 7.2 section 3.2 |
| `metadata` | MetadataSnapshot | Yes | System-managed | 7.2 section 7 |

### 5.3 Node Invariants

- `id` must be a valid UUID, unique within the Graph.
- `objectId` must be a valid UUID, distinct from `id`.
- `id` must not equal `objectId` (7.2 section 3.3).
- `labels` must be an array of non-empty strings (may be empty).
- `labels` must not contain duplicates.
- `properties` must be a JSON-serializable map (may be empty).
- `metadata` must conform to the Metadata Model (section 9).

---

## 6. Edge Entity

### 6.1 Edge Snapshot Structure

```json
{
  "id": "880e8400-e29b-41d4-a716-446655440004",
  "sourceId": "660e8400-e29b-41d4-a716-446655440002",
  "targetId": "660e8400-e29b-41d4-a716-446655440005",
  "type": "depends_on",
  "labels": ["strong"],
  "properties": {
    "weight": 0.95
  },
  "metadata": {
    "createdAt": "2026-07-27T10:00:00.000Z",
    "createdBy": "550e8400-e29b-41d4-a716-446655440001",
    "modifiedAt": "2026-07-27T10:00:00.000Z",
    "modifiedBy": "550e8400-e29b-41d4-a716-446655440001",
    "version": 1,
    "revision": null
  }
}
```

### 6.2 Edge Fields

| Field | Type | Required | Mutability | Source |
|-------|------|----------|------------|--------|
| `id` | UUID | Yes | Immutable | 7.2 section 4.2 |
| `sourceId` | UUID | Yes | Immutable | 7.2 section 4.2 |
| `targetId` | UUID | Yes | Immutable | 7.2 section 4.2 |
| `type` | Label | Yes | Immutable | 7.2 section 4.2 |
| `labels` | Array of Label | Yes | Mutable | 7.2 section 4.2 |
| `properties` | Map of String to Any | Yes | Mutable | 7.2 section 4.2 |
| `metadata` | MetadataSnapshot | Yes | System-managed | 7.2 section 7 |

### 6.3 Edge Invariants

- `id` must be a valid UUID, unique within the Graph.
- `sourceId` must be a valid UUID referencing an existing Node.
- `targetId` must be a valid UUID referencing an existing Node.
- `type` must be a non-empty string (immutable after creation).
- `labels` must be an array of non-empty strings (may be empty).
- `labels` must not contain duplicates.
- `properties` must be a JSON-serializable map (may be empty).
- `metadata` must conform to the Metadata Model (section 9).
- Multi-graph permitted: multiple Edges between the same sourceId/targetId pair are allowed (7.2 section 4.3).

---

## 7. Participant Entity

### 7.1 Participant Snapshot Structure

```json
{
  "id": "990e8400-e29b-41d4-a716-446655440006",
  "status": "Active",
  "registeredAt": "2026-07-27T10:00:00.000Z",
  "activatedAt": "2026-07-27T10:00:05.000Z",
  "metadata": {
    "engine": "mathematics"
  }
}
```

### 7.2 Participant Fields

| Field | Type | Required | Mutability | Source |
|-------|------|----------|------------|--------|
| `id` | UUID | Yes | Immutable | 7.3 section 5 |
| `status` | Enum | Yes | Mutable | 7.3 section 5.2 |
| `registeredAt` | ISO 8601 | Yes | Immutable | 7.3 section 5 |
| `activatedAt` | ISO 8601 | No | Immutable | 7.3 section 5 |
| `metadata` | Map of String to Any | No | Mutable | 7.3 section 5 |

### 7.3 Participant Status Values

| Status | Description |
|--------|-------------|
| `Registered` | Participant is registered but not yet active |
| `Active` | Participant is actively participating |
| `Deregistered` | Participant has been deregistered |

### 7.4 Participant Invariants

- `id` must be a valid UUID, unique across all Participants.
- `status` must be one of: `Registered`, `Active`, `Deregistered`.
- `registeredAt` must be a valid ISO 8601 timestamp.
- `activatedAt` (if present) must be a valid ISO 8601 timestamp.
- `metadata` (if present) must be a JSON-serializable map.

---

## 8. Runtime Counters

### 8.1 Counters Snapshot Structure

```json
{
  "nodeCount": 42,
  "edgeCount": 128
}
```

### 8.2 Counter Fields

| Field | Type | Required | Source |
|-------|------|----------|--------|
| `nodeCount` | Integer | Yes | Runtime-computed, persisted for recovery |
| `edgeCount` | Integer | Yes | Runtime-computed, persisted for recovery |

### 8.3 Counter Invariants

- `nodeCount` must be a non-negative integer.
- `edgeCount` must be a non-negative integer.
- `nodeCount` must equal the length of the `nodes` array in the Snapshot.
- `edgeCount` must equal the length of the `edges` array in the Snapshot.

---

## 9. Metadata Model

### 9.1 Metadata Snapshot Structure

```json
{
  "createdAt": "2026-07-27T10:00:00.000Z",
  "createdBy": "550e8400-e29b-41d4-a716-446655440001",
  "modifiedAt": "2026-07-27T12:00:00.000Z",
  "modifiedBy": "550e8400-e29b-41d4-a716-446655440001",
  "version": 42,
  "revision": null
}
```

### 9.2 Metadata Fields

| Field | Type | Required | Mutability | Source |
|-------|------|----------|------------|--------|
| `createdAt` | ISO 8601 | Yes | Immutable | 7.2 section 7 |
| `createdBy` | UUID | Yes | Immutable | 7.2 section 7 |
| `modifiedAt` | ISO 8601 | Yes | Auto-updated | 7.2 section 7 |
| `modifiedBy` | UUID | Yes | Auto-updated | 7.2 section 7 |
| `version` | Integer | Yes | Monotonically increasing | 7.2 section 7 |
| `revision` | String | No | Mutable | 7.2 section 7 |

### 9.3 Metadata Invariants

- `createdAt` must be a valid ISO 8601 timestamp.
- `createdBy` must be a valid UUID.
- `modifiedAt` must be a valid ISO 8601 timestamp, greater than or equal to `createdAt`.
- `modifiedBy` must be a valid UUID.
- `version` must be a positive integer, monotonically increasing.
- `revision` (if present) must be a non-empty string.
- Metadata is **system-managed** -- not editable via the Graph API.

---

## 10. Identity Model

### 10.1 UUID Format

All persistent identities use UUIDs (RFC 4122):

- Format: lowercase hyphenated string (`xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx`)
- Example: `550e8400-e29b-41d4-a716-446655440000`
- Generated at creation time using version 4 (random)
- Never change after creation
- Opaque (not derived from properties)

### 10.2 Identity Scope

| Entity | ID Field | Scope | Uniqueness |
|--------|----------|-------|------------|
| Graph | `id` | Global | One per KnowledgeOS instance |
| Node | `id` | Graph-scoped | Unique within Graph |
| Edge | `id` | Graph-scoped | Unique within Graph |
| Participant | `id` | Graph-scoped | Unique within Graph |
| Knowledge Object | `objectId` (referenced by Node) | Global | Unique across all Objects |

### 10.3 Identity Rules

- UUIDs are preserved exactly during serialization/deserialization (8.1 DC-P6).
- No reassignment, no regeneration, no reordering.
- Node `id` must always differ from its referenced `objectId` (7.2 section 3.3).
- All UUIDs are serialized as lowercase hyphenated strings.

---

## 11. Reference Model

### 11.1 Reference Types

| Reference | From | To | Type | Validated By |
|-----------|------|----|------|-------------|
| Node to Knowledge Object | Node `objectId` | Knowledge Object `id` | Inter-layer UUID reference | Runtime hydration (8.1 section 12.2) |
| Edge to Source Node | Edge `sourceId` | Node `id` | Intra-Snapshot UUID reference | Persistence load (8.1 section 12.2) |
| Edge to Target Node | Edge `targetId` | Node `id` | Intra-Snapshot UUID reference | Persistence load (8.1 section 12.2) |
| Metadata `createdBy` | Any entity | Participant `id` | Intra-Snapshot UUID reference | Persistence load (8.1 section 12.2) |
| Metadata `modifiedBy` | Any entity | Participant `id` | Intra-Snapshot UUID reference | Persistence load (8.1 section 12.2) |

### 11.2 Reference Invariants

- All **intra-Snapshot** references (Edge sourceId/targetId to Node id, Metadata createdBy/modifiedBy to Participant id) must point to existing entities within the same Snapshot.
- **Node to Knowledge Object** references (`objectId`) are **inter-layer** references -- Knowledge Objects are not part of the persistence Snapshot. Referential integrity for these references is validated during **Runtime hydration** (8.1 section 12.2), not during persistence-level validation.
- References are UUID-based (no foreign key objects, no join tables).
- Broken intra-Snapshot references constitute corruption (8.1 section 12.4).

---

## 12. Configuration Model

### 12.1 Configuration Snapshot Structure

```json
{
  "allowSelfLoops": true
}
```

### 12.2 Configuration Fields

| Field | Type | Required | Default | Source |
|-------|------|----------|---------|--------|
| `allowSelfLoops` | Boolean | Yes | `true` | 7.2 section 9.5 |

### 12.3 Configuration Invariants

- `allowSelfLoops` must be a boolean.
- Configuration is persisted to survive process restarts (8.1 section 7.1).
- Configuration changes are subject to the same mutation rules as other Graph properties.

---

## 13. Persisted Event Model

### 13.1 Persisted Event Structure

```json
{
  "eventId": "aa0e8400-e29b-41d4-a716-446655440007",
  "eventType": "NodeCreated",
  "timestamp": "2026-07-27T10:00:00.000Z",
  "graphId": "550e8400-e29b-41d4-a716-446655440000",
  "payload": {
    "nodeId": "660e8400-e29b-41d4-a716-446655440002",
    "objectId": "770e8400-e29b-41d4-a716-446655440003"
  },
  "metadata": {
    "causationId": "bb0e8400-e29b-41d4-a716-446655440008",
    "correlationId": "cc0e8400-e29b-41d4-a716-446655440009",
    "schemaVersion": "1.0.0",
    "emittedAt": "2026-07-27T10:00:00.000Z"
  }
}
```

### 13.2 Persisted Event Fields

| Field | Type | Required | Source |
|-------|------|----------|--------|
| `eventId` | UUID | Yes | 7.6 section 3 |
| `eventType` | String | Yes | 7.6 section 4 taxonomy |
| `timestamp` | ISO 8601 | Yes | 7.6 section 3 |
| `graphId` | UUID | Yes | 7.6 section 3 |
| `payload` | Object | Yes | Event-type-specific (7.6 section 6) |
| `metadata.causationId` | UUID | Yes | 7.6 section 3 |
| `metadata.correlationId` | UUID | Yes | 7.6 section 3 |
| `metadata.schemaVersion` | String | Yes | 7.6 section 3 |
| `metadata.emittedAt` | ISO 8601 | Yes | 7.6 section 3 |

### 13.3 Event Ordering

- Events within the `eventLog` array must be ordered by `timestamp` (ascending).
- Events with identical timestamps must preserve their emission order.
- Event payloads must conform to the contracts defined in Document 7.6 section 6.

---

## 14. Serialization Schema

### 14.1 Canonical Format

All persistence data uses **JSON** as the canonical serialization format.

### 14.2 Type Mapping

| In-Memory Type | JSON Type | Notes |
|----------------|-----------|-------|
| UUID | String | Lowercase hyphenated format |
| ISO 8601 Timestamp | String | UTC format with Z suffix |
| Integer | Number | No precision loss |
| Float | Number | IEEE 754 double precision |
| Boolean | Boolean | Direct mapping |
| Null | Null | Preserved, not omitted |
| Set of Label | Array of String | Unordered, unique elements |
| Map of String to Any | Object | Keys are strings, values are JSON-serializable |
| Enum | String | Literal string value |

### 14.3 Serialization Rules

- All fields defined in the data model must be present in the serialized form.
- No additional fields may be added by the Persistence layer.
- Null values must be preserved (not omitted or converted to empty values).
- Empty sets serialize as empty arrays `[]`.
- Empty maps serialize as empty objects `{}`.
- String encoding: UTF-8.
- Numeric precision: IEEE 754 double for floating point.

### 14.4 Deserialization Rules

- Deserialized state must be structurally identical to the original in-memory state.
- UUIDs must match exactly after deserialization.
- Metadata timestamps and versions must match exactly.
- Property values must survive JSON roundtrip without data loss.

---

## 15. Compatibility Rules

### 15.1 Forward Compatibility

- A newer reader **may** read data written by an older writer if the format version is the same.
- A newer reader **must not** read data with a higher format version than it understands.

### 15.2 Backward Compatibility

- An older reader **must not** read data written by a newer writer with a higher format version.
- An older reader **may** read data written by an older writer with the same format version.

### 15.3 Compatible Changes

Changes that preserve format version compatibility:

- Adding new optional fields to the `properties` map.
- Adding new event types to the `eventLog`.
- Adding new entries to the `configuration` object.

### 15.4 Incompatible Changes

Changes that require a new format version:

- Removing any required field.
- Renaming any field.
- Changing any field type.
- Changing the semantics of any field.
- Adding required fields.

---

## 16. Schema Evolution

### 16.1 Version Format

Format versions use semantic versioning (`MAJOR.MINOR.PATCH`):

| Component | Change | Meaning |
|-----------|--------|---------|
| MAJOR | Breaking change | Incompatible format change |
| MINOR | Non-breaking addition | New optional fields or event types |
| PATCH | Non-functional change | Documentation, internal restructuring |

### 16.2 Migration Strategy

- Schema migration is a **deliberate, versioned operation** (8.1 DC-P8).
- The Persistence layer detects `VERSION_CONFLICT` on load if the persisted version does not match.
- Migration logic is version-specific and registered per version pair.
- Migration is **not** an implicit side-effect of loading.

### 16.3 Current Version

| Artifact | Current Version |
|----------|----------------|
| Persistence format | `1.0.0` |
| Event schema | `1.0.0` |

---

## 17. Persistence Invariants

### 17.1 Snapshot Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| PS-001 | Exactly one Graph entity per Snapshot | Save time + Load time |
| PS-002 | All Node IDs are unique within the Snapshot | Save time + Load time |
| PS-003 | All Edge IDs are unique within the Snapshot | Save time + Load time |
| PS-004 | All Edge sourceId/targetId reference existing Nodes | Save time + Load time |
| PS-005 | nodeCount equals nodes.length | Save time + Load time |
| PS-006 | edgeCount equals edges.length | Save time + Load time |
| PS-007 | No duplicate Node-to-Object mappings | Save time + Load time |
| PS-008 | All metadata versions are monotonically increasing | Save time + Load time |
| PS-009 | formatVersion is a valid semantic version | Load time |
| PS-010 | eventLog events are ordered by timestamp | Save time + Load time |

### 17.2 Entity Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| PE-001 | All UUIDs are valid RFC 4122 format | Save time + Load time |
| PE-002 | Node id != Node objectId | Save time + Load time |
| PE-003 | Edge type is immutable (same on save and load) | Save time + Load time |
| PE-004 | All labels are non-empty strings | Save time + Load time |
| PE-005 | All property keys are non-empty strings | Save time + Load time |
| PE-006 | All property values are JSON-serializable | Save time |
| PE-007 | Participant status is one of: Registered, Active, Deregistered | Save time + Load time |
| PE-008 | Metadata timestamps are valid ISO 8601 | Save time + Load time |

### 17.3 Serialization Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| PS-011 | All required fields are present in serialized form | Save time |
| PS-012 | No additional fields are added by the Persistence layer | Save time |
| PS-013 | Null values are preserved (not omitted) | Save time + Load time |
| PS-014 | UUIDs are serialized as lowercase hyphenated strings | Save time + Load time |
| PS-015 | Timestamps are serialized as ISO 8601 UTC | Save time + Load time |

---

*End of Document 8.2 -- Persistence Data Model Specification*
