# Knowledge Graph Query Specification

**Document Status:** Approved — 2026-07-27  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** Ayman Elmasry  
**Scope:** Knowledge Graph Layer — Query Semantics Only  
**Part of:** Phase 7 — Knowledge Graph Specification  
**Depends On:** Document 7.1 (Architecture), Document 7.2 (Data Model), Document 7.3 (Runtime), Document 7.4 (API)

---

## Table of Contents

1. Purpose
2. Query Model
3. Query Principles
4. Traversal Model
5. Path Discovery
6. Neighborhood Expansion
7. Filtering Model
8. Pattern Matching
9. Query Contracts
10. Result Model
11. Query Constraints
12. Future Extensibility

---

## 1. Purpose

This document answers a single question:

> **How does a consumer describe what they want to retrieve from the Knowledge Graph?**

It defines the **semantics** of graph queries — the conceptual model for expressing retrieval intent — without defining execution algorithms, performance optimizations, query language grammar, or transport mechanisms.

This document is **algorithmically neutral**. It specifies what a query means, not how it is executed. The same query semantics may be implemented via DFS, BFS, index lookup, or any other strategy without changing the model.

This document does **not** define:

- Internal execution mechanics (Document 7.3)
- API invocation signatures (Document 7.4)
- Event payloads for query results (Document 7.6)
- Validation rules for query inputs (Document 7.7)
- Indexing or performance optimization (Phase 9)
- Query language grammar or DSL syntax

---

## 2. Query Model

A **query** is a declarative description of information to retrieve from the Knowledge Graph.

### 2.1 Query Definition

A query consists of:

- A **scope** — which part of the graph to search
- **Criteria** — conditions that results must satisfy
- **Projection** — which fields to return
- **Ordering** — how to sort results (optional)
- **Limits** — maximum number of results (optional)

### 2.2 Query Hierarchy

Queries are classified into five categories based on **intent**:

```
Query
├── Lookup Query         — Direct retrieval by identifier
├── Traversal Query      — Edge-following between Nodes
├── Neighborhood Query   — Gathering nearby Nodes
├── Path Query           — Discovering routes between Nodes
└── Pattern Query        — Structural matching within the Graph
```

Each category represents a distinct **retrieval intent**. The same category may be implemented by different execution strategies.

### 2.3 Query Composition

Queries may be **composed**:

- A traversal result may become the input of a neighborhood query.
- A pattern result may be filtered by property conditions.
- Multiple queries may be combined with logical operators (AND, OR, NOT).

Composition enables complex retrieval patterns without extending the base query model.

---

## 3. Query Principles

### QP-1: Semantics Over Algorithms

A query specifies **what** to retrieve, not **how** to retrieve it. The same query may be executed by different algorithms.

### QP-2: Declarative Intent

Queries express intent. The consumer describes the desired result structure; the engine determines the execution path.

### QP-3: Deterministic Results

For a given graph state and a given query, the result set is **deterministic**. The same query always returns the same results (ordering may vary unless explicitly specified).

### QP-4: Read-Only Semantics

Queries do not modify graph state. All queries are read-only operations.

### QP-5: Composability

Queries may be composed into larger queries. The output of one query may serve as input to another.

### QP-6: Bounded Execution

Every query must have a well-defined termination condition. Unbounded queries are not permitted.

### QP-7: Filter First

Filtering is applied before result composition. This ensures that only matching entities participate in the result set.

---

## 4. Traversal Model

A **traversal** follows Edges from Node to Node across the Graph.

### 4.1 Traversal Definition

A traversal starts at one or more **seed Nodes** and follows Edges according to specified criteria, collecting visited Nodes and Edges.

### 4.2 Traversal Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `seeds` | Set\<UUID\> | Starting Node IDs |
| `direction` | Enum | `outgoing`, `incoming`, `both` |
| `edgeFilter` | Criteria | Conditions on Edges to follow |
| `nodeFilter` | Criteria | Conditions on Nodes to visit |
| `maxDepth` | Integer | Maximum number of hops |
| `maxResults` | Integer | Maximum number of results |

### 4.3 Direction Semantics

| Direction | Meaning |
|-----------|---------|
| `outgoing` | Follow Edges where the seed Node is the `sourceId` |
| `incoming` | Follow Edges where the seed Node is the `targetId` |
| `both` | Follow Edges in both directions |

### 4.4 Depth Semantics

- **Depth 0** — the seed Nodes themselves (no Edge traversal)
- **Depth 1** — Nodes reachable by following one Edge from the seed
- **Depth N** — Nodes reachable by following N consecutive Edges
- Depth is measured in **hops**, not in Node count

### 4.5 Traversal Result

A traversal returns:

- All **visited Nodes** within the specified depth
- All **traversed Edges** connecting visited Nodes
- The **path** from each seed to each visited Node

---

## 5. Path Discovery

A **path query** discovers routes between two Nodes.

### 5.1 Path Definition

A path is a sequence of alternating Nodes and Edges connecting a **source Node** to a **target Node**.

### 5.2 Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `source` | UUID | Starting Node ID |
| `target` | UUID | Ending Node ID |
| `direction` | Enum | `outgoing`, `incoming`, `both` |
| `maxDepth` | Integer | Maximum path length |
| `edgeFilter` | Criteria | Conditions on Edges in the path |
| `nodeFilter` | Criteria | Conditions on intermediate Nodes |

### 5.3 Path Semantics

- A path must start at `source` and end at `target`.
- A path may traverse zero or more intermediate Nodes.
- A path of length 0 exists only if `source = target`.
- Paths are **acyclic by default** — a Node may not appear twice in the same path.
- Cyclic paths may be explicitly requested (see §5.5).

### 5.4 Path Discovery Modes

| Mode | Description |
|------|-------------|
| `shortest` | Return the path with the fewest hops |
| `all` | Return all paths within the depth limit |
| `first` | Return the first path found |
| `exists` | Return a boolean indicating whether any path exists |

### 5.5 Cyclic Path Policy

- By default, paths are **acyclic** — no Node may appear twice.
- A query may explicitly request **cyclic paths** (allowing repeated Nodes).
- Cyclic path queries must specify a `maxDepth` to ensure termination.

### 5.6 Path Result

A path query returns:

- The sequence of **Nodes** in the path
- The sequence of **Edges** in the path
- The **length** of the path (number of hops)

---

## 6. Neighborhood Expansion

A **neighborhood query** retrieves Nodes adjacent to a given Node.

### 6.1 Neighborhood Definition

The neighborhood of a Node consists of all Nodes connected to it by a single Edge hop.

### 6.2 Neighborhood Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `nodeId` | UUID | The target Node ID |
| `direction` | Enum | `outgoing`, `incoming`, `both` |
| `edgeFilter` | Criteria | Conditions on connecting Edges |
| `nodeFilter` | Criteria | Conditions on neighbor Nodes |
| `depth` | Integer | Expansion depth (default: 1) |

### 6.3 Neighborhood Semantics

- **Depth 1** — immediate neighbors only (default)
- **Depth 2** — neighbors of neighbors
- **Depth N** — N hops outward from the target Node
- The target Node itself is **not** included in its own neighborhood (unless depth > 1 and cycles exist)

### 6.4 Neighborhood Result

A neighborhood query returns:

- All **neighbor Nodes** within the specified depth
- All **connecting Edges** between the target and its neighbors
- The **distance** from the target to each neighbor (in hops)

---

## 7. Filtering Model

A **filter** narrows the set of entities that match a query.

### 7.1 Filter Definition

A filter is a boolean predicate applied to Nodes or Edges during query execution.

### 7.2 Filter Types

| Filter Type | Applies To | Description |
|-------------|-----------|-------------|
| `labelFilter` | Node, Edge | Match entities with specific Labels |
| `propertyFilter` | Node, Edge | Match entities where a property satisfies a condition |
| `metadataFilter` | Node, Edge | Match entities where metadata satisfies a condition |
| `structuralFilter` | Node | Match entities based on graph position (degree, centrality) |
| `compositeFilter` | Any | Combine multiple filters with logical operators |

### 7.3 Label Filter

| Operator | Description |
|----------|-------------|
| `hasLabel(label)` | Entity has the specified Label |
| `hasAnyLabel(labels)` | Entity has at least one of the specified Labels |
| `hasAllLabels(labels)` | Entity has all of the specified Labels |
| `hasNoLabel(label)` | Entity does not have the specified Label |

### 7.4 Property Filter

| Operator | Description |
|----------|-------------|
| `equals(key, value)` | Property value equals the specified value |
| `notEquals(key, value)` | Property value does not equal the specified value |
| `greaterThan(key, value)` | Property value is greater than the specified value |
| `lessThan(key, value)` | Property value is less than the specified value |
| `between(key, low, high)` | Property value is between low and high (inclusive) |
| `contains(key, substring)` | Property value contains the specified substring |
| `matches(key, pattern)` | Property value matches a regular expression pattern |
| `exists(key)` | Property key exists on the entity |
| `notExists(key)` | Property key does not exist on the entity |

### 7.5 Metadata Filter

| Operator | Description |
|----------|-------------|
| `createdAfter(timestamp)` | Entity was created after the specified timestamp |
| `createdBefore(timestamp)` | Entity was created before the specified timestamp |
| `modifiedAfter(timestamp)` | Entity was modified after the specified timestamp |
| `modifiedBefore(timestamp)` | Entity was modified before the specified timestamp |
| `versionEquals(version)` | Entity version equals the specified value |
| `versionGreaterThan(version)` | Entity version is greater than the specified value |

### 7.6 Structural Filter

| Operator | Description |
|----------|-------------|
| `minDegree(min)` | Node has at least `min` total Edges |
| `maxDegree(max)` | Node has at most `max` total Edges |
| `hasOutgoing(label)` | Node has at least one outgoing Edge with the specified Label |
| `hasIncoming(label)` | Node has at least one incoming Edge with the specified Label |
| `isIsolated()` | Node has no Edges |

### 7.7 Composite Filter

| Operator | Description |
|----------|-------------|
| `and(filters)` | All filters must match |
| `or(filters)` | At least one filter must match |
| `not(filter)` | The filter must not match |

### 7.8 Filter Semantics

- Filters are **independent** — the result of one filter does not affect another.
- Filters are **commutative** — `and(A, B)` is equivalent to `and(B, A)`.
- Filters are **associative** — `and(and(A, B), C)` is equivalent to `and(A, and(B, C))`.
- An empty filter set matches **all** entities.

---

## 8. Pattern Matching

A **pattern query** matches structural patterns within the Graph.

### 8.1 Pattern Definition

A pattern is a template structure that describes a subgraph to find within the Graph.

### 8.2 Pattern Elements

| Element | Description |
|---------|-------------|
| **Node Pattern** | A template for matching Nodes (Labels, properties, position) |
| **Edge Pattern** | A template for matching Edges (type, Labels, properties) |
| **Path Pattern** | A sequence of Node and Edge patterns |
| **Variable Binding** | Named references to matched entities |

### 8.3 Pattern Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `pattern` | Pattern | The structural pattern to match |
| `variables` | Map\<String, Element\> | Named bindings for matched elements |
| `filters` | Set\<Filter\> | Conditions on matched elements |
| `maxResults` | Integer | Maximum number of matches |

### 8.4 Pattern Semantics

- A pattern matches a subgraph if the subgraph **isomorphically** matches the pattern structure.
- Node patterns match Nodes with the specified Labels and properties.
- Edge patterns match Edges with the specified type, Labels, and properties.
- Variable bindings capture matched elements for use in filters or projections.
- Pattern matching is **exhaustive** — all matches within the Graph are found (up to maxResults).

### 8.5 Pattern Types

| Type | Description | Example |
|------|-------------|---------|
| **Linear** | A chain of Nodes and Edges | A → B → C |
| **Branching** | A Node with multiple Edges | A → {B, C} |
| **Cyclic** | A closed loop | A → B → C → A |
| **Star** | A central Node with multiple neighbors | {B, C, D} → A → {E, F} |
| **Custom** | Any combination of the above | Complex structural patterns |

### 8.6 Pattern Result

A pattern query returns:

- All **matched subgraphs**
- The **variable bindings** for each match
- The **matched Nodes** and **Edges** in each subgraph

---

## 9. Query Contracts

### 9.1 Query Structure

Every query follows a standard contract:

```json
{
  "type": "lookup | traversal | neighborhood | path | pattern",
  "parameters": {},
  "filters": [],
  "projection": [],
  "orderBy": [],
  "limit": null
}
```

### 9.2 Lookup Query Contract

```json
{
  "type": "lookup",
  "parameters": {
    "id": "UUID"
  },
  "projection": ["id", "objectId", "labels", "properties", "metadata"]
}
```

### 9.3 Traversal Query Contract

```json
{
  "type": "traversal",
  "parameters": {
    "seeds": ["UUID"],
    "direction": "outgoing | incoming | both",
    "maxDepth": 3,
    "maxResults": 100
  },
  "filters": [],
  "projection": ["nodes", "edges", "paths"]
}
```

### 9.4 Neighborhood Query Contract

```json
{
  "type": "neighborhood",
  "parameters": {
    "nodeId": "UUID",
    "direction": "outgoing | incoming | both",
    "depth": 1,
    "maxResults": 50
  },
  "filters": [],
  "projection": ["nodes", "edges", "distances"]
}
```

### 9.5 Path Query Contract

```json
{
  "type": "path",
  "parameters": {
    "source": "UUID",
    "target": "UUID",
    "direction": "outgoing | incoming | both",
    "maxDepth": 10,
    "mode": "shortest | all | first | exists"
  },
  "filters": [],
  "projection": ["paths", "lengths"]
}
```

### 9.6 Pattern Query Contract

```json
{
  "type": "pattern",
  "parameters": {
    "pattern": {
      "nodes": [],
      "edges": []
    },
    "variables": {},
    "maxResults": 100
  },
  "filters": [],
  "projection": ["matches", "bindings"]
}
```

---

## 10. Result Model

### 10.1 Result Structure

Every query returns a result object:

```json
{
  "queryType": "String",
  "results": [],
  "metadata": {
    "count": 10,
    "truncated": false,
    "executionTime": "ISO 8601 duration"
  }
}
```

### 10.2 Result Types by Query Category

| Query Type | Result Contains |
|------------|----------------|
| Lookup | Single Node or null |
| Traversal | Array of Nodes, Array of Edges, Array of Paths |
| Neighborhood | Array of Nodes with distances, Array of Edges |
| Path | Array of Paths with lengths |
| Pattern | Array of matched subgraphs with variable bindings |

### 10.3 Result Ordering

- Results are **unordered by default**.
- Results may be ordered by specifying `orderBy` with a field and direction.
- Ordering is applied **after** filtering and **before** limit.

### 10.4 Result Pagination

- Results may be paginated using `offset` and `limit` parameters.
- Pagination is applied **after** ordering.
- The total count is always included in the result metadata.

---

## 11. Query Constraints

### QC-1: Bounded Depth

Every traversal, path, and neighborhood query must specify a `maxDepth` or `depth` parameter. Unbounded depth is not permitted.

### QC-2: Bounded Results

Every query must specify a `maxResults` parameter or use a system-defined default maximum.

### QC-3: Acyclic Paths by Default

Path queries return acyclic paths by default. Cyclic paths require explicit opt-in.

### QC-4: Read-Only

Queries never modify graph state. All queries are read-only.

### QC-5: Deterministic

For a given graph state, the same query always returns the same result set (order may vary).

### QC-6: Filter Independence

Filters are applied independently. The result of one filter does not affect another.

### QC-7: Pattern Isomorphism

Pattern matching requires structural isomorphism. Partial matches are not returned.

### QC-8: Depth Limit

The maximum allowed depth for any query is system-configurable but must not exceed a defined upper bound.

### QC-9: Result Limit

The maximum allowed result count for any query is system-configurable but must not exceed a defined upper bound.

---

## 12. Future Extensibility

### 12.1 Aggregation Queries

Future versions may support aggregation operations (count, sum, avg, min, max) over query results.

### 12.2 Recursive Queries

Future versions may support recursive query patterns (e.g., transitive closure, recursive CTEs).

### 12.3 Subgraph Extraction

Future versions may support extracting entire subgraphs matching complex criteria.

### 12.4 Temporal Queries

Future versions may support queries over graph state at a specific point in time (time-travel queries).

### 12.5 Cross-Graph Queries

Future versions may support queries spanning multiple Graph instances.

### 12.6 Full-Text Search Integration

Future versions may integrate full-text search capabilities into property filters.

---

## Appendix A: Query Category Summary

| Category | Intent | Parameters | Returns |
|----------|--------|------------|---------|
| Lookup | Find entity by ID | id | Entity or null |
| Traversal | Follow Edges from seeds | seeds, direction, depth | Nodes, Edges, Paths |
| Neighborhood | Gather adjacent Nodes | nodeId, direction, depth | Nodes with distances |
| Path | Discover routes | source, target, mode | Paths with lengths |
| Pattern | Match structural templates | pattern, variables | Matched subgraphs |

---

## Appendix B: Filter Summary

| Filter Type | Example Operators |
|-------------|-------------------|
| Label | `hasLabel`, `hasAnyLabel`, `hasAllLabels`, `hasNoLabel` |
| Property | `equals`, `notEquals`, `greaterThan`, `lessThan`, `between`, `contains`, `matches`, `exists`, `notExists` |
| Metadata | `createdAfter`, `createdBefore`, `modifiedAfter`, `modifiedBefore`, `versionEquals` |
| Structural | `minDegree`, `maxDegree`, `hasOutgoing`, `hasIncoming`, `isIsolated` |
| Composite | `and`, `or`, `not` |

---

---

## Revision Notes

**Approved:** 2026-07-27

**Minor Recommendations (Non-blocking):**

1. **Query Identity:** Introduce an optional immutable Query Descriptor with `queryId` for caching, tracing, replay, and diagnostics.
2. **Query Context:** Define a `QueryContext` with snapshot identifier, consistency level, timeout, and execution hints.
3. **Projection Semantics:** Formally distinguish entity, property, metadata, and structural projections.
4. **Result Stability:** Explicitly define snapshot consistency — every query observes a single immutable graph snapshot.

---

*End of Document 7.5 — Knowledge Graph Query Specification*
