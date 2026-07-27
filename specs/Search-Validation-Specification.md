# Document 9.5 — Search Validation Specification

**Layer:** Search & Indexing  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** Search validation rules, validation lifecycle, and validation result model  
**Part of:** KnowledgeOS Architecture — Search & Indexing Layer  
**Depends On:** 7.7 (Graph Validation), 8.6 (Persistence Validation), 9.1 (Search Architecture), 9.2 (Search Data Model), 9.3 (Search Runtime), 9.4 (Search API)

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [Validation Model](#2-validation-model)
3. [Validation Principles](#3-validation-principles)
4. [Validation Taxonomy](#4-validation-taxonomy)
5. [Query Validation](#5-query-validation)
6. [Index Validation](#6-index-validation)
7. [Document Validation](#7-document-validation)
8. [Result Validation](#8-result-validation)
9. [Runtime Validation](#9-runtime-validation)
10. [Validation Lifecycle](#10-validation-lifecycle)
11. [Validation Result Model](#11-validation-result-model)
12. [Validation Constraints](#12-validation-constraints)
13. [Future Extensibility](#13-future-extensibility)

---

## 1. Purpose

This document defines the validation rules, lifecycle, and result model for the Search subsystem. It specifies what constitutes a valid search operation, valid index state, and valid search result.

This document does **not** duplicate validation rules defined in 7.7 (Graph Validation) or 8.6 (Persistence Validation). Where validation in the Search subsystem depends on Graph or Persistence integrity, it references those specifications rather than re-specifying them.

---

## 2. Validation Model

### 2.1 Validation Definition

Search validation is the process of verifying that queries, index state, documents, and results conform to the contracts defined in the Search specification suite.

### 2.2 Validation Nature

Search validation is:

- **Declarative** — specifies what must be true, not how to check it.
- **Layered** — organized into five independent validation layers.
- **Cumulative** — a valid search operation must pass all applicable layers.
- **Fail-fast** — validation halts at the first Error-severity violation.

### 2.3 Validation Scope

Search validation applies to:

- Search queries (structure, parameters, constraints).
- Index state (structure, consistency, metadata).
- Search documents (fields, tokens, references).
- Search results (scores, highlights, pagination).
- Runtime behavior (state transitions, concurrency).

---

## 3. Validation Principles

| ID | Principle | Description |
|----|-----------|-------------|
| SVP-1 | Validation is layer-scoped | Each validation layer has a distinct responsibility and rule set. |
| SVP-2 | Validation is cumulative | A valid state must pass all applicable layers. |
| SVP-3 | Validation is fail-fast | The first Error-severity violation halts validation. |
| SVP-4 | Validation never mutates data | Validation is read-only — it does not modify the data being validated. |
| SVP-5 | Validation is idempotent | Validating the same data multiple times produces the same result. |
| SVP-6 | Validation references Graph rules | Graph-level validation (7.7) is referenced, not re-specified. |
| SVP-7 | Validation is backend-agnostic | Validation rules apply regardless of index storage implementation. |
| SVP-8 | Validation produces structured results | All validation results conform to the result model (section 11). |

---

## 4. Validation Taxonomy

### 4.1 Layer Responsibilities

| # | Layer | ID Prefix | Subject | Validates |
|---|-------|-----------|---------|-----------|
| 1 | **Query** | `SqV-` | Search query | Query structure, parameters, constraints |
| 2 | **Index** | `SiV-` | Search index | Index structure, state, metadata |
| 3 | **Document** | `SdV-` | Search document | Document fields, tokens, references |
| 4 | **Result** | `SrV-` | Search result | Result scores, highlights, pagination |
| 5 | **Runtime** | `SrV-` (shared) | Runtime state | State transitions, concurrency, lifecycle |

### 4.2 Layer Interaction

```text
Query Validation (broadest — query structure)
    ↓
Index Validation (index availability and state)
    ↓
Document Validation (document integrity)
    ↓
Result Validation (result correctness)
    ↓
Runtime Validation (operational behavior)
```

Layers are evaluated in order. A failure in an earlier layer prevents evaluation of later layers.

---

## 5. Query Validation

Query Validation verifies that search queries are structurally correct and satisfy all constraints.

### 5.1 Query Rules

| Rule ID | Rule | Severity |
|---------|------|----------|
| `SqV-001` | Query string must be a non-empty string | Error |
| `SqV-002` | Query string must not exceed maximum length (configurable) | Error |
| `SqV-003` | `fields` array must contain only unique, non-empty strings | Error |
| `SqV-004` | `filters.labels` must contain only unique, non-empty strings | Error |
| `SqV-005` | `filters.entityType` must be one of: `"Node"`, `"Edge"`, `"any"` | Error |
| `SqV-006` | `options.maxResults` must be a positive integer | Error |
| `SqV-007` | `options.maxResults` must not exceed system maximum | Error |
| `SqV-008` | `options.offset` must be a non-negative integer | Error |
| `SqV-009` | `options.orderBy` must be a valid sort key | Error |
| `SqV-010` | `options.orderDirection` must be one of: `"asc"`, `"desc"` | Error |
| `SqV-011` | `options.fuzzyDistance` must be a positive integer if specified | Error |
| `SqV-012` | `options.fuzzyDistance` must not exceed system maximum | Error |
| `SqV-013` | `suggest.prefix` must be a non-empty string | Error |
| `SqV-014` | `suggest.maxSuggestions` must be a positive integer if specified | Warning |
| `SqV-015` | Boolean query operators must be valid (`AND`, `OR`, `NOT`) | Error |
| `SqV-016` | Phrase queries must have matching open/close quotes | Error |
| `SqV-017` | Filter property keys must be non-empty strings | Error |

### 5.2 Query Rule Descriptions

**SqV-001–SqV-002:** The query string is the primary input. It must be non-empty and bounded in length to prevent abuse.

**SqV-003–SqV-005:** Filter parameters must be well-formed. Invalid filter structures produce incorrect results.

**SqV-006–SqV-008:** Pagination parameters must be valid integers within acceptable ranges.

**SqV-009–SqV-010:** Sort parameters must reference valid sort keys and directions.

**SqV-011–SqV-012:** Fuzzy search distance must be bounded to prevent excessive computation.

**SqV-013–SqV-014:** Suggestion parameters must be well-formed. This is a Warning because an excessively high `maxSuggestions` is not an error, just suboptimal.

**SqV-015–SqV-016:** Boolean and phrase query syntax must be syntactically correct.

**SqV-017:** Property filter keys must be non-empty to avoid ambiguous filters.

---

## 6. Index Validation

Index Validation verifies that search indexes are structurally correct and in a valid state.

### 6.1 Index Rules

| Rule ID | Rule | Severity | References |
|---------|------|----------|------------|
| `SiV-001` | Index must be in `"ready"` or `"updating"` state to accept queries | Error | 9.3 section 3 |
| `SiV-002` | Index `id` must be a valid UUID | Error | 9.2 section 6 |
| `SiV-003` | Index `name` must be a non-empty string | Error | 9.2 section 6 |
| `SiV-004` | Index `graphId` must reference an existing Graph | Error | 9.2 section 6 |
| `SiV-005` | Index `documentCount` must equal the actual number of documents | Error | 9.2 section 6 |
| `SiV-006` | Index `state` must be a valid enum value | Error | 9.2 section 6.4 |
| `SiV-007` | Index `schemaVersion` must be a valid semantic version | Error | 9.2 section 16 |
| `SiV-008` | Index `createdAt` must be a valid ISO 8601 timestamp | Error | 9.2 section 6 |
| `SiV-009` | Index `lastUpdatedAt` must be greater than or equal to `createdAt` | Error | 9.2 section 6 |
| `SiV-010` | Inverted index entries must have unique `tokenText` within the index | Error | 9.2 section 7 |
| `SiV-011` | Field index entries must have unique (`fieldName`, `fieldValue`) within the index | Error | 9.2 section 8 |
| `SiV-012` | All index document references must point to existing SearchDocuments | Error | 9.2 section 13 |

### 6.2 Index Rule Descriptions

**SiV-001:** Queries against an index that is not in a ready state produce incorrect or incomplete results.

**SiV-002–SiV-009:** Index metadata must conform to the data model (9.2 section 6).

**SiV-010–SiV-011:** Index entries must be unique to ensure correct search results.

**SiV-012:** Broken references between index entries and documents indicate corruption.

---

## 7. Document Validation

Document Validation verifies that SearchDocuments are structurally correct and contain valid data.

### 7.1 Document Rules

| Rule ID | Rule | Severity | References |
|---------|------|----------|------------|
| `SdV-001` | Document `id` must be a valid UUID | Error | 9.2 section 3 |
| `SdV-002` | Document `entityId` must be a valid UUID | Error | 9.2 section 3 |
| `SdV-003` | Document `entityType` must be one of: `"Node"`, `"Edge"` | Error | 9.2 section 3 |
| `SdV-004` | Document `graphId` must be a valid UUID | Error | 9.2 section 3 |
| `SdV-005` | Document `version` must be a positive integer | Error | 9.2 section 3 |
| `SdV-006` | Document `labels` must contain only unique, non-empty strings | Error | 9.2 section 3 |
| `SdV-007` | Field `name` must be a non-empty string | Error | 9.2 section 4 |
| `SdV-008` | Field `type` must be one of: `"text"`, `"keyword"`, `"number"`, `"boolean"`, `"date"` | Error | 9.2 section 4.4 |
| `SdV-009` | Text fields must have non-empty token arrays | Error | 9.2 section 4.5 |
| `SdV-010` | Non-text fields must have empty token arrays | Error | 9.2 section 4.5 |
| `SdV-011` | Token `text` must be lowercase and normalized | Error | 9.2 section 5 |
| `SdV-012` | Tokens must be ordered by `position` within a field | Error | 9.2 section 5.4 |
| `SdV-013` | Token `endOffset` must be greater than `startOffset` | Error | 9.2 section 5.4 |
| `SdV-014` | Field `boost` must be a non-negative number | Error | 9.2 section 4 |

### 7.2 Document Rule Descriptions

**SdV-001–SdV-006:** Document metadata must conform to the data model (9.2 section 3).

**SdV-007–SdV-010:** Field structure must conform to the type system (9.2 section 4.4).

**SdV-011–SdV-013:** Token structure must conform to the token model (9.2 section 5).

**SdV-014:** Boost values must be non-negative to avoid score inversion.

---

## 8. Result Validation

Result Validation verifies that search results are correct and well-formed.

### 8.1 Result Rules

| Rule ID | Rule | Severity | References |
|---------|------|----------|------------|
| `SrV-001` | Result `score` must be between 0.0 and 1.0 | Error | 9.2 section 9 |
| `SrV-002` | Results must be ordered by `score` (descending) by default | Error | 9.2 section 9.4 |
| `SrV-003` | `matchedFields` must be a subset of indexed field names | Warning | 9.2 section 9 |
| `SrV-004` | `highlights` keys must be a subset of `matchedFields` | Error | 9.2 section 9 |
| `SrV-005` | Pagination `count` must equal the number of results returned | Error | 9.4 section 10 |
| `SrV-006` | Pagination `totalMatches` must be greater than or equal to `count` | Error | 9.4 section 10 |
| `SrV-007` | `truncated` must be `true` if more results exist beyond the current page | Error | 9.4 section 10 |
| `SrV-008` | `truncated` must be `false` if all results are returned | Error | 9.4 section 10 |
| `SrV-009` | Result `documentId` must reference an existing SearchDocument | Error | 9.2 section 9 |
| `SrV-010` | Suggestion `score` must be between 0.0 and 1.0 | Error | 9.4 section 5.2 |
| `SrV-011` | Suggestions must be ordered by `score` (descending) | Error | 9.4 section 5.2 |
| `SrV-012` | `count()` result must be a non-negative integer | Error | 9.4 section 5.3 |

### 8.2 Result Rule Descriptions

**SrV-001–SrV-002:** Score normalization and ordering ensure consistent, predictable results.

**SrV-003–SrV-004:** Highlight and match metadata must reference valid fields.

**SrV-005–SrV-008:** Pagination metadata must accurately reflect the result set.

**SrV-009:** Results must reference valid documents.

**SrV-010–SrV-011:** Suggestions follow the same scoring and ordering rules as search results.

**SrV-012:** Count results must be valid non-negative integers.

---

## 9. Runtime Validation

Runtime Validation verifies that the Search subsystem operates within its defined behavioral constraints.

### 9.1 Runtime Rules

| Rule ID | Rule | Severity | References |
|---------|------|----------|------------|
| `SRT-001` | No operations may be called before `initialize()` | Error | 9.3 section 3.3 |
| `SRT-002` | No operations may be called after `close()` | Error | 9.3 section 3.3 |
| `SRT-003` | Only one index build/rebuild may execute at a time | Error | 9.3 section 11 |
| `SRT-004` | Index updates must be serialized (one at a time) | Error | 9.3 section 11 |
| `SRT-005` | Queries must not block on index updates | Error | 9.3 section 11 |
| `SRT-006` | Index updates must not block on queries | Error | 9.3 section 11 |
| `SRT-007` | Duplicate Graph events must be detected and skipped | Error | 9.3 section 8.2 |
| `SRT-008` | The event queue must not exceed maximum depth | Error | 9.3 section 8.4 |
| `SRT-009` | `close()` must drain the update queue before closing | Error | 9.3 section 13 |
| `SRT-010` | The consistency state must accurately reflect index freshness | Error | 9.3 section 10 |

### 9.2 Runtime Rule Descriptions

**SRT-001–SRT-002:** Lifecycle guards prevent operations against a non-operational subsystem.

**SRT-003–SRT-006:** Concurrency rules ensure deterministic index evolution and non-blocking queries.

**SRT-007–SRT-008:** Event processing rules prevent duplication and queue overflow.

**SRT-009–SRT-010:** Shutdown and consistency rules ensure data integrity.

---

## 10. Validation Lifecycle

### 10.1 When Validation Occurs

| Phase | Validation Layers | Trigger | Reference |
|-------|-------------------|---------|-----------|
| **Search Query** | SqV (query) | Before index lookup | 9.3 section 7 |
| **Suggest Query** | SqV (query) | Before index lookup | 9.3 section 7 |
| **Count Query** | SqV (query) | Before index lookup | 9.3 section 7 |
| **Index Build** | SiV (index), SdV (document) | During index construction | 9.3 section 5 |
| **Index Update** | SiV (index), SdV (document) | During event processing | 9.3 section 6 |
| **Result Return** | SrV (result) | After scoring and ranking | 9.3 section 7 |
| **Runtime Operation** | SRT (runtime) | During state transitions | 9.3 section 3 |

### 10.2 Validation Pipeline

```text
SEARCH QUERY:
  Query Received
    → [SqV] Validate query structure
    → [SiV] Validate index availability
    → Execute index lookup
    → Score results
    → [SrV] Validate result structure
    → Return results

INDEX BUILD:
  Build Requested
    → [SiV] Validate index state
    → Read Graph state
    → For each entity:
      → [SdV] Validate document structure
      → Add to index
    → [SiV] Validate final index state
    → Index ready
```

### 10.3 Validation Timing Rules

- Query validation occurs before index lookup.
- Document validation occurs during index construction.
- Result validation occurs after scoring and ranking.
- Runtime validation is implicit in state transition guards.
- Validation does not modify the data being validated.

---

## 11. Validation Result Model

### 11.1 Result Structure

```json
{
  "status": "Valid | Invalid",
  "violations": [],
  "summary": {
    "totalRules": 59,
    "passed": 57,
    "failed": 2,
    "warnings": 1
  }
}
```

### 11.2 Violation Structure

```json
{
  "ruleId": "SqV-007",
  "severity": "Error",
  "message": "maxResults exceeds system maximum of 1000",
  "context": {
    "maxResults": 5000,
    "systemMaximum": 1000
  }
}
```

### 11.3 Severity Levels

| Severity | Description | Impact |
|----------|-------------|--------|
| **`Error`** | Violates a Search invariant | **Blocks** the operation |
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

---

## 12. Validation Constraints

| ID | Constraint |
|----|------------|
| SVC-1 | Validation must not mutate the data being validated |
| SVC-2 | Validation must not modify index state |
| SVC-3 | Validation must not modify Runtime state |
| SVC-4 | Validation must be backend-agnostic |
| SVC-5 | Validation must be deterministic |
| SVC-6 | Validation must be complete — all applicable rules must be evaluated |
| SVC-7 | Validation must be ordered — earlier layers must pass before later layers |
| SVC-8 | Validation errors must include the violated rule ID |
| SVC-9 | Validation errors must include a human-readable message |
| SVC-10 | Validation must not silently ignore corruption |

---

## 13. Future Extensibility

### 13.1 Validation Profiles

Future versions may define optional validation profiles (strict, standard, diagnostic) to tune validation behavior.

### 13.2 Cross-Subsystem Validation

Future versions may define validation rules that verify consistency between Search indexes and Graph state.

### 13.3 Custom Validation Rules

Future versions may support custom validation rules registered by Domain modules.

### 13.4 Validation Metrics

Future versions may define validation metrics (duration, rule counts) for monitoring.

---

## Appendix A: Validation Rule Count

| Layer | ID Prefix | Rule Count |
|-------|-----------|------------|
| Query | `SqV-` | 17 |
| Index | `SiV-` | 12 |
| Document | `SdV-` | 14 |
| Result | `SrV-` | 12 |
| Runtime | `SRT-` | 10 |
| **Total** | | **65** |

---

## Appendix B: Validation Rule Summary by Severity

| Severity | Count | Percentage |
|----------|-------|------------|
| **Error** | 64 | 98.5% |
| **Warning** | 2 | 1.5% |
| **Total** | **65** | 100% |

The 2 Warning-severity rules are:

1. `SqV-014` — `suggest.maxSuggestions` should not be excessively high
2. `SrV-003` — `matchedFields` should reference valid indexed fields
