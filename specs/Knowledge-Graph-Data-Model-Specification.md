# Knowledge Graph Data Model Specification

**Document Status:** Approved — 2026-07-27  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** Ayman Elmasry  
**Scope:** Knowledge Graph Layer — Data Model Only  
**Part of:** Phase 7 — Knowledge Graph Specification  
**Depends On:** Document 7.1 — Knowledge Graph Architecture Specification

---

## Table of Contents

1. Purpose
2. Graph Model
3. Node Model
4. Edge Model
5. Label Model
6. Property Model
7. Metadata Model
8. Identity Model
9. Structural Rules
10. Serialization Model
11. Design Constraints
12. Future Extensibility

---

## 1. Purpose

This document answers a single question:

> **What is the Knowledge Graph made of?**

It defines the structural primitives that compose the Knowledge Graph: the entities, their properties, their relationships, and the rules that govern their structure.

This document is **purely descriptive**. It defines what exists, not how it behaves. Behavior — lifecycle, mutation, transaction, query, event — belongs to Documents 7.3 through 7.7.

---

## 2. Graph Model

A **Graph** is the top-level container for all knowledge relationships within KnowledgeOS.

### 2.1 Graph Definition

A Graph is a directed, attributed, multi-graph structure consisting of:

- A finite set of **Nodes**
- A finite set of **Edges**
- A set of **Graph-level Properties**
- A set of **Graph-level Metadata**

### 2.2 Graph Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | UUID | Yes | Unique identifier for this Graph instance |
| `name` | String | Yes | Human-readable name for this Graph |
| `description` | String | No | Optional description of the Graph's purpose |
| `version` | String | Yes | Semantic version of the Graph schema |
| `createdAt` | ISO 8601 | Yes | Timestamp of Graph creation |
| `modifiedAt` | ISO 8601 | Yes | Timestamp of last modification |

### 2.3 Graph Invariants

- A Graph always has exactly one instance per KnowledgeOS Kernel.
- A Graph may contain zero or more Nodes.
- A Graph may contain zero or more Edges.
- A Graph cannot exist without at least being initialized (empty Graph is valid).

---

## 3. Node Model

A **Node** is a graph-level reference to a single Knowledge Object, carrying graph-specific properties.

### 3.1 Node Definition

A Node is a labeled, attributed vertex in the Graph consisting of:

- A unique **identity**
- A reference to exactly one **Knowledge Object**
- Zero or more **Labels**
- Zero or more **Properties**
- A set of **Metadata**

### 3.2 Node Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | UUID | Yes | Unique identifier for this Node (distinct from Knowledge Object ID) |
| `objectId` | UUID | Yes | Reference to the backing Knowledge Object |
| `labels` | Set\<Label\> | Yes | Classification labels (may be empty set) |
| `properties` | Map\<String, Any\> | Yes | Key-value properties (may be empty map) |
| `metadata` | Metadata | Yes | System-level metadata |

### 3.3 Node Identity

- A Node has its own unique `id` (UUID).
- A Node references a Knowledge Object via `objectId` (UUID).
- The Node `id` is **not** the same as the Knowledge Object `objectId`.
- A Node exists solely within the context of the Graph.

### 3.4 Node-Knowledge Object Mapping

- Every Node references **exactly one** Knowledge Object.
- Every Knowledge Object may have **at most one** Node in the Graph.
- This is a **1:1 mapping** (see Section 9.2).
- A Knowledge Object without a Node is not represented in the Graph.

---

## 4. Edge Model

An **Edge** is a first-class, directed, typed relationship between two Nodes.

### 4.1 Edge Definition

An Edge is a labeled, attributed, directed connection consisting of:

- A unique **identity**
- A reference to a **source Node**
- A reference to a **target Node**
- A **type** (represented as a Label)
- Zero or more **Labels**
- Zero or more **Properties**
- A set of **Metadata**

### 4.2 Edge Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | UUID | Yes | Unique identifier for this Edge |
| `sourceId` | UUID | Yes | Reference to the source Node |
| `targetId` | UUID | Yes | Reference to the target Node |
| `type` | Label | Yes | The primary relationship type |
| `labels` | Set\<Label\> | Yes | Classification labels (may be empty set) |
| `properties` | Map\<String, Any\> | Yes | Key-value properties (may be empty map) |
| `metadata` | Metadata | Yes | System-level metadata |

### 4.3 Edge Direction

- Edges are **directed**: from `sourceId` to `targetId`.
- The direction is explicit and immutable after creation.
- Bidirectional relationships are represented as **two separate Edges** (one in each direction).
- Self-loops (sourceId = targetId) are permitted only when explicitly allowed by the Graph configuration (see Section 9.5).

### 4.4 Edge Type

- Every Edge has exactly one `type` (a Label).
- The `type` is the primary classification of the relationship.
- The `type` is assigned at creation and is immutable.
- Additional labels may be added to `labels` without changing the `type`.

### 4.5 Edge Independence

- Edges are **not** derived from Node properties.
- Edges exist independently of their source and target Nodes.
- An Edge can be created, queried, and deleted independently.
- Deleting a Node removes all Edges referencing that Node (see Section 9.4).

---

## 5. Label Model

A **Label** is a string-based classification tag applied to Nodes or Edges.

### 5.1 Label Definition

A Label is an immutable, case-sensitive string token used for:

- Classifying Node types (e.g., "Theorem", "Definition", "Person")
- Classifying Edge types (e.g., "DEPENDS_ON", "PROVED_BY", "AUTHORED_BY")
- Categorizing graph entities for filtering and traversal

### 5.2 Label Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `value` | String | Yes | The label text (case-sensitive, non-empty) |

### 5.3 Label Rules

- Labels are **strings**, not enums. New labels can be introduced without schema changes.
- Labels are **case-sensitive**: "theorem" and "Theorem" are distinct labels.
- Labels are **immutable** once created. A Label's value does not change.
- Labels are **shared** across the Graph. The same Label can be applied to multiple Nodes and Edges.
- Labels have **no inherent hierarchy**. Parent-child relationships between labels are not modeled in the Label itself.

### 5.4 Label Sets

- A Node or Edge may have **zero or more** Labels.
- A Label set is **unordered** and **unique** (no duplicate Labels).
- An empty Label set is valid.

---

## 6. Property Model

A **Property** is a key-value pair attached to a Node or Edge.

### 6.1 Property Definition

A Property is a named attribute stored as a key-value pair, where:

- The **key** is a non-empty string.
- The **value** is any JSON-serializable data type.

### 6.2 Property Key Rules

- Keys are **strings**.
- Keys are **case-sensitive**.
- Keys must be **non-empty**.
- Keys must be **unique** within a single Node or Edge (no duplicate keys).
- Keys follow a **dot-notation convention** for nested namespacing (e.g., `"domain.algebra.field"`).

### 6.3 Property Value Types

The following value types are permitted:

| Type | Description | Example |
|------|-------------|---------|
| `String` | UTF-8 text | `"hello"` |
| `Number` | Integer or floating-point | `42`, `3.14` |
| `Boolean` | True or false | `true` |
| `Null` | Absence of value | `null` |
| `Array` | Ordered list of values | `[1, 2, 3]` |
| `Object` | Nested key-value map | `{"key": "value"}` |

### 6.4 Property Constraints

- A Node or Edge may have **zero or more** Properties.
- Property values are **mutable** (can be updated after creation).
- Property keys are **immutable** after creation (cannot be renamed; remove and re-add).
- Property values must be **JSON-serializable**.
- Circular references in Property values are **not permitted**.

---

## 7. Metadata Model

**Metadata** is system-level information attached to every graph entity.

### 7.1 Metadata Definition

Metadata carries non-domain, system-managed information about graph entities. It is not user-editable through the Graph API.

### 7.2 Metadata Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `createdAt` | ISO 8601 | Yes | Timestamp of entity creation |
| `createdBy` | UUID | Yes | ID of the creator (Runtime, Domain, or Engine) |
| `modifiedAt` | ISO 8601 | Yes | Timestamp of last modification |
| `modifiedBy` | UUID | Yes | ID of the last modifier |
| `version` | Integer | Yes | Monotonic version counter (increments on each modification) |
| `revision` | String | No | Optional semantic revision tag |

### 7.3 Metadata Rules

- Metadata is **system-managed**. Users do not set Metadata directly.
- Metadata is **immutable** for structural fields (`createdAt`, `createdBy`).
- Metadata is **updated automatically** on each mutation (`modifiedAt`, `modifiedBy`, `version`).
- The `version` counter is **monotonically increasing**. It never decreases.
- Metadata is **present on all entities**: Nodes, Edges, and the Graph itself.

---

## 8. Identity Model

Every graph entity has a unique identity.

### 8.1 Identity Definition

Identity is the mechanism by which graph entities are uniquely distinguished.

### 8.2 Identity Types

| Entity | Identity Field | Type | Scope |
|--------|---------------|------|-------|
| Graph | `id` | UUID | Global (one per KnowledgeOS instance) |
| Node | `id` | UUID | Graph-scoped |
| Edge | `id` | UUID | Graph-scoped |

### 8.3 Identity Rules

- All IDs are **UUIDs** (RFC 4122 compliant).
- IDs are **generated at creation time** and never change.
- IDs are **unique** within their scope.
- IDs are **not** derived from entity properties. They are opaque identifiers.
- The Node `id` is **distinct** from the Knowledge Object `objectId` it references.

### 8.4 Reference Model

| Reference | From | To | Cardinality |
|-----------|------|-----|-------------|
| Node → Knowledge Object | Node | Knowledge Object | 1:1 |
| Edge → Source Node | Edge | Node | N:1 |
| Edge → Target Node | Edge | Node | N:1 |

---

## 9. Structural Rules

These rules govern the structural integrity of the Graph.

### 9.1 Node Uniqueness

- Each Node has a unique `id` within the Graph.
- No two Nodes may share the same `id`.

### 9.2 Node-Object Correspondence (1:1)

- Every Node references exactly one Knowledge Object.
- Every Knowledge Object may have at most one Node in the Graph.
- This is a strict 1:1 mapping.
- A Knowledge Object may exist in the Runtime without a Node in the Graph.
- A Node may not exist without a backing Knowledge Object.

### 9.3 Edge Uniqueness

- Each Edge has a unique `id` within the Graph.
- No two Edges may share the same `id`.
- Multiple Edges between the same source and target Nodes are permitted (multi-graph).
- Multiple Edges of the same type between the same source and target are permitted.

### 9.4 Referential Integrity

- An Edge's `sourceId` must reference an existing Node in the Graph.
- An Edge's `targetId` must reference an existing Node in the Graph.
- When a Node is deleted, all Edges referencing that Node (as source or target) are removed.
- When a Knowledge Object is deleted, its corresponding Node (if any) and all associated Edges are removed.

### 9.5 Self-Loop Policy

- Self-loops (Edges where `sourceId = targetId`) are **permitted by default**.
- The Graph may be configured to **disallow** self-loops.
- Self-loop policy is a Graph-level configuration, not a per-Node setting.

### 9.6 Cycle Policy

- Cycles in the Graph are **permitted**. The Graph is not restricted to acyclic structures.
- Cycle detection is a **query concern** (Document 7.5), not a structural constraint.
- The Graph may optionally enforce cycle restrictions per Label or per Edge type (see Document 7.7).

### 9.7 Component Policy

- The Graph may consist of multiple **disconnected components**.
- A disconnected component is a set of Nodes and Edges not reachable from other components.
- Disconnected components are valid and permitted.

---

## 10. Serialization Model

This section defines the canonical serialization format for graph entities.

### 10.1 Serialization Format

The canonical serialization format is **JSON**. All graph entities are representable as JSON objects.

### 10.2 Graph Serialization

```json
{
  "id": "uuid",
  "name": "string",
  "description": "string | null",
  "version": "string",
  "nodes": [],
  "edges": [],
  "properties": {},
  "metadata": {
    "createdAt": "ISO 8601",
    "createdBy": "uuid",
    "modifiedAt": "ISO 8601",
    "modifiedBy": "uuid",
    "version": 1
  }
}
```

### 10.3 Node Serialization

```json
{
  "id": "uuid",
  "objectId": "uuid",
  "labels": ["string"],
  "properties": {},
  "metadata": {
    "createdAt": "ISO 8601",
    "createdBy": "uuid",
    "modifiedAt": "ISO 8601",
    "modifiedBy": "uuid",
    "version": 1
  }
}
```

### 10.4 Edge Serialization

```json
{
  "id": "uuid",
  "sourceId": "uuid",
  "targetId": "uuid",
  "type": "string",
  "labels": ["string"],
  "properties": {},
  "metadata": {
    "createdAt": "ISO 8601",
    "createdBy": "uuid",
    "modifiedAt": "ISO 8601",
    "modifiedBy": "uuid",
    "version": 1
  }
}
```

### 10.5 Serialization Rules

- All UUIDs are serialized as lowercase hyphenated strings (e.g., `"550e8400-e29b-41d4-a716-446655440000"`).
- All timestamps are ISO 8601 UTC strings.
- Empty Label sets serialize as `[]`.
- Empty Property maps serialize as `{}`.
- `null` values are permitted in Property maps.
- Nested Objects in Properties must not contain circular references.

---

## 11. Design Constraints

These constraints apply specifically to the Data Model layer.

### DMC-1: Model is Static

The Data Model defines structure only. It contains no behavior, no algorithms, no execution logic.

### DMC-2: Node-Object 1:1

Every Node references exactly one Knowledge Object. Every Knowledge Object may have at most one Node. This mapping is invariant.

### DMC-3: Edge is First-Class

Edges are not implicit. Every Edge has its own identity, properties, and metadata. Edges are not derived from Node data.

### DMC-4: Label is String

Labels are strings, not enums. The set of valid Labels is open-ended and extensible.

### DMC-5: Property Values are JSON-Serializable

All Property values must be representable in JSON. No functions, no binary data, no circular references.

### DMC-6: Metadata is System-Managed

Metadata fields are not user-editable through the Graph API. They are maintained by the Runtime.

### DMC-7: Identity is UUID

All entity IDs are UUIDs. No sequential IDs, no string-based natural keys as primary identifiers.

### DMC-8: Directed Edges

All Edges are directed. Bidirectional relationships require two Edges.

### DMC-9: Multi-Graph Permitted

Multiple Edges between the same pair of Nodes are permitted. The Graph is not restricted to simple graphs.

### DMC-10: Cycles Permitted

Cycles are structurally permitted. Cycle restrictions are a Validation concern (Document 7.7), not a Model constraint.

---

## 12. Future Extensibility

The Data Model is designed to accommodate future growth.

### 12.1 New Label Types

New Labels can be introduced by Domains without modifying the Graph schema. Labels are open-ended strings.

### 12.2 New Property Types

New Property value types may be added (e.g., Date, GeoJSON) by extending the permitted type set. Existing types remain unchanged.

### 12.3 Edge Type Extension

New Edge types (as Labels) can be introduced by Domains. The Edge model does not need to be aware of new types.

### 12.4 Node Type Extension

New Node types (as Labels) can be introduced by Domains. The Node model does not need to be aware of new types.

### 12.5 Schema Versioning

The Graph `version` field enables schema evolution. Future versions may add optional fields without breaking existing structures.

### 12.6 Conditional Properties

Future extensions may support conditional or computed properties without altering the base Property model.

---

## Appendix A: Data Model Summary

| Entity | Identity | Key Properties | Has Labels | Has Properties | Has Metadata |
|--------|----------|---------------|------------|---------------|-------------|
| Graph | `id` (UUID) | name, version | No | Yes | Yes |
| Node | `id` (UUID) | objectId | Yes | Yes | Yes |
| Edge | `id` (UUID) | sourceId, targetId, type | Yes | Yes | Yes |
| Label | `value` (String) | — | — | — | — |
| Property | `key` (String) | value | — | — | — |
| Metadata | (embedded) | createdAt, version | — | — | — |

---

## Appendix B: Relationship to Other Phase 7 Documents

| Document | Relationship to Data Model |
|----------|---------------------------|
| 7.1 Architecture | Defines the placement and boundaries of the Graph layer |
| 7.2 Data Model | **This document** — defines the structural primitives |
| 7.3 Runtime | Defines behavior: lifecycle, mutation, transactions over this model |
| 7.4 API | Defines interfaces: how consumers interact with this model |
| 7.5 Query | Defines traversal and pattern matching over this model |
| 7.6 Events | Defines change notifications for mutations to this model |
| 7.7 Validation | Defines integrity rules enforced over this model |

---

---

## Revision Notes

**Approved:** 2026-07-27

**Minor Recommendations (Non-blocking):**

1. **GraphConfiguration Entity:** Consider introducing a dedicated `GraphConfiguration` entity in a future specification rather than treating configuration as implicit (e.g., self-loop policy).
2. **Label Namespace Convention:** Consider defining a recommended namespace convention (e.g., `domain:type` or `system:type`) to reduce label collisions in large installations.
3. **Serialization Versioning:** Consider distinguishing explicitly between graph instance version, schema version, and serialization format version in future revisions.

---

*End of Document 7.2 — Knowledge Graph Data Model Specification*
