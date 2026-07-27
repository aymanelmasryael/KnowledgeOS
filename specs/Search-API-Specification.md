# Document 9.4 — Search API Specification

**Layer:** Search & Indexing  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** Search public API surface, operations, result contracts, error contracts, and invariants  
**Part of:** KnowledgeOS Architecture — Search & Indexing Layer  
**Depends On:** 9.1 (Search Architecture), 9.2 (Search Data Model), 9.3 (Search Runtime)

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [API Surface](#2-api-surface)
3. [API Naming Convention](#3-api-naming-convention)
4. [Initialization Operations](#4-initialization-operations)
5. [Search Operations](#5-search-operations)
6. [Index Management Operations](#6-index-management-operations)
7. [Health Operations](#7-health-operations)
8. [Result Contracts](#8-result-contracts)
9. [Error Contracts](#9-error-contracts)
10. [Pagination Model](#10-pagination-model)
11. [Sorting and Filtering](#11-sorting-and-filtering)
12. [Capability Discovery](#12-capability-discovery)
13. [Versioning Strategy](#13-versioning-strategy)
14. [API Invariants](#14-api-invariants)

---

## 1. Purpose

This document defines the public API surface of the Search subsystem. It specifies how other platform components interact with Search — independent of query algorithms, ranking implementations, and storage details.

---

## 2. API Surface

The Search API exposes **12 public operations** across 5 categories:

| Category | Operations |
|----------|------------|
| **Initialization** | `initialize(config)`, `shutdown()` |
| **Search** | `search(query)`, `suggest(prefix)`, `count(query)` |
| **Index Management** | `buildIndex(graphId)`, `rebuildIndex(indexId)`, `getStatus(indexId)` |
| **Health** | `health()`, `status()` |
| **Maintenance** | `clearIndex(indexId)`, `statistics()` |

---

## 3. API Naming Convention

- All operations use camelCase.
- All operations are async (return Promises).
- All operations return a Result object (section 8).
- All operations are idempotent where stated.

---

## 4. Initialization Operations

### 4.1 `initialize(config)`

**Purpose:** Initialize the Search subsystem and connect to the Knowledge Graph.

**Input:**
```json
{
  "graphId": "UUID",
  "indexName": "string (optional, default: 'default')",
  "tokenizer": "string (optional, default: 'standard')",
  "maxResults": "integer (optional, default: 100)",
  "consistencyMode": "string (optional, default: 'eventual')"
}
```

**Output:**
```json
{
  "success": true,
  "indexId": "UUID",
  "state": "ready"
}
```

**Errors:** `GRAPH_UNAVAILABLE`, `INVALID_CONFIGURATION`, `ALREADY_INITIALIZED`

**Idempotent:** Yes

### 4.2 `shutdown()`

**Purpose:** Shut down the Search subsystem gracefully.

**Input:** None

**Output:**
```json
{
  "success": true,
  "drainedUpdates": 0
}
```

**Errors:** `NOT_INITIALIZED`

**Idempotent:** Yes

---

## 5. Search Operations

### 5.1 `search(query)`

**Purpose:** Execute a search query and return ranked results.

**Input:**
```json
{
  "query": "string",
  "fields": ["string (optional, default: all fields)"],
  "filters": {
    "labels": ["string"],
    "properties": {
      "key": "any"
    },
    "entityType": "string ('Node' | 'Edge' | 'any', default: 'any')"
  },
  "options": {
    "fuzzy": "boolean (optional, default: false)",
    "fuzzyDistance": "integer (optional, default: 1)",
    "phrase": "boolean (optional, default: false)",
    "operator": "string ('and' | 'or', default: 'or')",
    "maxResults": "integer (optional)",
    "offset": "integer (optional, default: 0)",
    "orderBy": "string ('score' | 'relevance' | 'freshness', default: 'score')",
    "orderDirection": "string ('asc' | 'desc', default: 'desc')",
    "includeHighlights": "boolean (optional, default: true)",
    "highlightTag": "string (optional, default: '<em>')"
  }
}
```

**Output:**
```json
{
  "success": true,
  "results": [],
  "metadata": {
    "count": 10,
    "totalMatches": 50,
    "truncated": false,
    "queryTimeMs": 15,
    "indexState": "synchronized"
  }
}
```

**Errors:** `INVALID_QUERY`, `INDEX_UNAVAILABLE`, `NOT_INITIALIZED`, `QUERY_TIMEOUT`

**Idempotent:** Yes (deterministic)

### 5.2 `suggest(prefix)`

**Purpose:** Return autocomplete suggestions for a text prefix.

**Input:**
```json
{
  "prefix": "string",
  "fields": ["string (optional)"],
  "maxSuggestions": "integer (optional, default: 10)",
  "fuzzy": "boolean (optional, default: false)"
}
```

**Output:**
```json
{
  "success": true,
  "suggestions": [
    {
      "text": "linear algebra",
      "field": "title",
      "score": 0.95
    }
  ]
}
```

**Errors:** `INDEX_UNAVAILABLE`, `NOT_INITIALIZED`

**Idempotent:** Yes

### 5.3 `count(query)`

**Purpose:** Return the count of matching documents without retrieving results.

**Input:**
```json
{
  "query": "string",
  "filters": {
    "labels": ["string"],
    "properties": {
      "key": "any"
    },
    "entityType": "string ('Node' | 'Edge' | 'any', default: 'any')"
  }
}
```

**Output:**
```json
{
  "success": true,
  "count": 50
}
```

**Errors:** `INVALID_QUERY`, `INDEX_UNAVAILABLE`, `NOT_INITIALIZED`

**Idempotent:** Yes

---

## 6. Index Management Operations

### 6.1 `buildIndex(graphId)`

**Purpose:** Build a search index from the complete Graph state.

**Input:**
```json
{
  "graphId": "UUID",
  "indexName": "string (optional, default: 'default')"
}
```

**Output:**
```json
{
  "success": true,
  "indexId": "UUID",
  "state": "building"
}
```

**Errors:** `GRAPH_UNAVAILABLE`, `INDEX_ALREADY_EXISTS`, `NOT_INITIALIZED`

**Idempotent:** No (each call creates a new index)

### 6.2 `rebuildIndex(indexId)`

**Purpose:** Rebuild an existing search index from scratch.

**Input:**
```json
{
  "indexId": "UUID"
}
```

**Output:**
```json
{
  "success": true,
  "state": "rebuilding"
}
```

**Errors:** `INDEX_NOT_FOUND`, `INDEX_BUSY`, `NOT_INITIALIZED`

**Idempotent:** Yes (rebuilding an already-rebuilding index is a no-op)

### 6.3 `getStatus(indexId)`

**Purpose:** Get the current status of a search index.

**Input:**
```json
{
  "indexId": "UUID"
}
```

**Output:**
```json
{
  "success": true,
  "indexId": "UUID",
  "name": "knowledge-graph-main",
  "state": "ready",
  "consistencyState": "synchronized",
  "documentCount": 150,
  "lastUpdatedAt": "ISO 8601"
}
```

**Errors:** `INDEX_NOT_FOUND`, `NOT_INITIALIZED`

**Idempotent:** Yes

---

## 7. Health Operations

### 7.1 `health()`

**Purpose:** Get the operational health of the Search subsystem.

**Input:** None

**Output:**
```json
{
  "success": true,
  "status": "healthy",
  "initialized": true,
  "indexCount": 1,
  "consistencyState": "synchronized",
  "lastQueryTime": "ISO 8601 | null",
  "errors": []
}
```

**Errors:** None

**Idempotent:** Yes

### 7.2 `status()`

**Purpose:** Get the current operational status of the Search subsystem.

**Input:** None

**Output:**
```json
{
  "success": true,
  "initialized": true,
  "indexCount": 1,
  "queueDepth": 0,
  "uptime": 3600000
}
```

**Errors:** None

**Idempotent:** Yes

---

## 8. Maintenance Operations

### 8.1 `clearIndex(indexId)`

**Purpose:** Remove all data from a search index.

**Input:**
```json
{
  "indexId": "UUID"
}
```

**Output:**
```json
{
  "success": true,
  "clearedDocuments": 150
}
```

**Errors:** `INDEX_NOT_FOUND`, `INDEX_BUSY`, `CLEAR_FAILED`, `NOT_INITIALIZED`

**Idempotent:** Yes

### 8.2 `statistics()`

**Purpose:** Get cumulative search statistics for monitoring and diagnostics.

**Input:** None

**Output:**
```json
{
  "success": true,
  "totalQueries": 500,
  "totalResults": 5000,
  "averageQueryTimeMs": 15,
  "averageResultsPerQuery": 10,
  "indexCount": 1,
  "totalDocuments": 150,
  "totalTokens": 5000,
  "retrievedAt": "ISO 8601"
}
```

**Errors:** None

**Idempotent:** Yes

---

## 9. Result Contracts

### 9.1 Standard Result Structure

All operations return a Result object with a flat structure:

**Success:**
```json
{
  "success": true,
  "<operation-specific fields>"
}
```

**Error:**
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description",
    "retryable": false,
    "context": {}
  }
}
```

### 9.2 Result Fields

| Field | Type | Description |
|-------|------|-------------|
| `success` | Boolean | `true` for success, `false` for error |
| `error.code` | String | Error code from taxonomy (only on error) |
| `error.message` | String | Human-readable error description (only on error) |
| `error.retryable` | Boolean | Whether the operation may succeed on retry (only on error) |
| `error.context` | Object | Additional error context (only on error) |

---

## 10. Error Contracts

### 10.1 Error Taxonomy

| Error Code | Category | Retryable | Description |
|-----------|----------|-----------|-------------|
| `NOT_INITIALIZED` | Lifecycle | No | Search subsystem not initialized |
| `ALREADY_INITIALIZED` | Lifecycle | No | Search subsystem already initialized |
| `INVALID_CONFIGURATION` | Configuration | No | Invalid configuration |
| `GRAPH_UNAVAILABLE` | Graph | Yes | Knowledge Graph is not reachable |
| `INDEX_NOT_FOUND` | Index | No | Specified index does not exist |
| `INDEX_ALREADY_EXISTS` | Index | No | Index with the given name already exists |
| `INDEX_BUSY` | Index | No | Index is currently building or rebuilding |
| `INDEX_UNAVAILABLE` | Index | Yes | Index is not ready for queries |
| `INDEX_CORRUPTED` | Index | No | Index data is corrupted |
| `INVALID_QUERY` | Query | No | Query structure is invalid |
| `QUERY_TIMEOUT` | Query | Yes | Query exceeded time limit |
| `CLEAR_FAILED` | Maintenance | Yes | Clear operation failed |
| `SEARCH_INTERNAL_ERROR` | System | No | Unexpected error in Search subsystem |

### 10.2 Error Handling Rules

- Errors never crash the caller — all errors are returned in the Result object.
- Errors never corrupt in-memory state.
- `retryable: true` indicates the operation may succeed on retry.
- `retryable: false` indicates the operation will fail on retry.
- The caller must not retry non-retryable errors.

### 10.3 Per-Operation Error Sets

| Operation | Error Codes |
|-----------|-------------|
| `initialize(config)` | `GRAPH_UNAVAILABLE`, `INVALID_CONFIGURATION`, `ALREADY_INITIALIZED` |
| `shutdown()` | `NOT_INITIALIZED` |
| `search(query)` | `INVALID_QUERY`, `INDEX_UNAVAILABLE`, `NOT_INITIALIZED`, `QUERY_TIMEOUT` |
| `suggest(prefix)` | `INDEX_UNAVAILABLE`, `NOT_INITIALIZED` |
| `count(query)` | `INVALID_QUERY`, `INDEX_UNAVAILABLE`, `NOT_INITIALIZED` |
| `buildIndex(graphId)` | `GRAPH_UNAVAILABLE`, `INDEX_ALREADY_EXISTS`, `NOT_INITIALIZED` |
| `rebuildIndex(indexId)` | `INDEX_NOT_FOUND`, `INDEX_BUSY`, `NOT_INITIALIZED` |
| `getStatus(indexId)` | `INDEX_NOT_FOUND`, `NOT_INITIALIZED` |
| `health()` | None |
| `status()` | None |
| `clearIndex(indexId)` | `INDEX_NOT_FOUND`, `INDEX_BUSY`, `CLEAR_FAILED`, `NOT_INITIALIZED` |
| `statistics()` | None |

---

## 11. Pagination Model

### 11.1 Pagination Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `offset` | Integer | 0 | Number of results to skip |
| `maxResults` | Integer | 100 | Maximum number of results to return |

### 11.2 Pagination Rules

- `offset` must be a non-negative integer.
- `maxResults` must be a positive integer.
- `maxResults` must not exceed the system maximum (configurable, default: 1000).
- Pagination is cursor-less — results are ordered by score (descending) by default.
- The `truncated` flag in metadata indicates whether more results exist beyond the current page.

### 11.3 Pagination Result

```json
{
  "results": [...],
  "metadata": {
    "count": 10,
    "totalMatches": 50,
    "truncated": true,
    "offset": 0,
    "maxResults": 10
  }
}
```

---

## 12. Sorting and Filtering

### 12.1 Sort Options

| Sort Key | Description |
|----------|-------------|
| `score` | Relevance score (default) |
| `relevance` | Alias for `score` |
| `freshness` | Sort by document modification time (newest first) |
| `field.<name>` | Sort by a specific field value |

### 12.2 Sort Directions

| Direction | Description |
|-----------|-------------|
| `desc` | Descending (default for score and freshness) |
| `asc` | Ascending |

### 12.3 Filter Types

| Filter | Applies To | Operators |
|--------|-----------|-----------|
| `labels` | Node, Edge | Exact label match (inclusion) |
| `properties` | Node, Edge | Exact value match per property key |
| `entityType` | Node, Edge | Exact match (`"Node"`, `"Edge"`, `"any"`) |

### 12.4 Filter Rules

- Filters are combinable (AND logic).
- Empty filter set matches all entities.
- Label filters are exact-match (no partial matching).
- Property filters are exact-match (no range queries in API v1.0).
- Range queries are supported through the query language (9.5).

---

## 13. Capability Discovery

### 13.1 `capabilities()`

**Purpose:** Return the capabilities of the Search subsystem.

**Input:** None

**Output:**
```json
{
  "success": true,
  "capabilities": {
    "supportsFuzzySearch": true,
    "supportsPhraseSearch": true,
    "supportsBooleanSearch": true,
    "supportsHighlighting": true,
    "supportsSuggestions": true,
    "supportsPagination": true,
    "supportsSorting": true,
    "supportsFacets": false,
    "maxQueryLength": 10000,
    "maxResults": 1000,
    "maxIndexSize": 1000000,
    "supportedLanguages": ["en"],
    "tokenizer": "standard"
  }
}
```

**Errors:** None

**Idempotent:** Yes

---

## 14. Versioning Strategy

### 14.1 API Version

| Artifact | Version | Description |
|----------|---------|-------------|
| Search API | `1.0.0` | Public API surface |
| Search Data Model | `1.0.0` | Canonical data representation |

### 14.2 Versioning Rules

- API version follows semantic versioning (`MAJOR.MINOR.PATCH`).
- MAJOR: Breaking changes to the API surface.
- MINOR: New operations or new optional parameters.
- PATCH: Non-functional changes (documentation, error messages).

### 14.3 Backward Compatibility

- New API versions must be backward compatible with previous MINOR versions.
- Deprecated operations must be marked and supported for at least one MAJOR version before removal.

---

## 15. API Invariants

### 15.1 Behavioral Invariants

| ID | Invariant |
|----|-----------|
| SAI-001 | All operations are async and return Promises |
| SAI-002 | All operations return a Result object |
| SAI-003 | Errors never crash the caller |
| SAI-004 | Errors never corrupt in-memory state |
| SAI-005 | Idempotent operations produce identical results on repeated calls |
| SAI-006 | Non-idempotent operations produce unique results on each call |

### 15.2 State Invariants

| ID | Invariant |
|----|-----------|
| SAI-007 | Operations may not be called before `initialize()` |
| SAI-008 | Operations may not be called after `shutdown()` |
| SAI-009 | Search queries may execute during index updates |

### 15.3 Data Invariants

| ID | Invariant |
|----|-----------|
| SAI-010 | `search()` returns results ordered by score (descending) by default |
| SAI-011 | `suggest()` returns suggestions ordered by score (descending) |
| SAI-012 | `count()` returns an accurate count of matching documents |
| SAI-013 | `search()` with `includeHighlights: true` returns highlighted snippets |
| SAI-014 | Pagination metadata accurately reflects total matches and truncation |
