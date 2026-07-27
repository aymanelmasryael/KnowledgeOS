# Document 9.2 — Search Data Model Specification

**Layer:** Search & Indexing  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** Search data model, index structures, token model, result model, and invariants  
**Part of:** KnowledgeOS Architecture — Search & Indexing Layer  
**Depends On:** 7.2 (Graph Data Model), 7.6 (Graph Events), 9.1 (Search Architecture)

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [Data Model Overview](#2-data-model-overview)
3. [Search Document](#3-search-document)
4. [Search Field](#4-search-field)
5. [Search Token](#5-search-token)
6. [Search Index](#6-search-index)
7. [Inverted Index Entry](#7-inverted-index-entry)
8. [Field Index Entry](#8-field-index-entry)
9. [Search Result](#9-search-result)
10. [Search Relevance Metadata](#10-search-relevance-metadata)
11. [Search Index Metadata](#11-search-index-metadata)
12. [Identity Model](#12-identity-model)
13. [Reference Model](#13-reference-model)
14. [Serialization Schema](#14-serialization-schema)
15. [Compatibility Rules](#15-compatibility-rules)
16. [Schema Evolution](#16-schema-evolution)
17. [Search Invariants](#17-search-invariants)

---

## 1. Purpose

This document defines the data model for the Search & Indexing subsystem. It specifies how searchable information is represented within the Search subsystem, independent of indexing algorithms and storage implementations.

---

## 2. Data Model Overview

The Search data model consists of seven core entities:

| Entity | Purpose |
|--------|---------|
| **SearchDocument** | A searchable unit derived from a Graph entity |
| **SearchField** | A single searchable field within a SearchDocument |
| **SearchToken** | A single token derived from tokenizing a field value |
| **SearchIndex** | A named collection of SearchDocuments |
| **InvertedIndexEntry** | A token-to-document mapping for full-text search |
| **FieldIndexEntry** | A field-value-to-document mapping for property/label search |
| **SearchResult** | A result returned from a search query |

### 2.1 Entity Relationships

```text
SearchIndex
  └── contains many → SearchDocument
        └── contains many → SearchField
              └── contains many → SearchToken

InvertedIndexEntry
  └── references many → SearchDocument (via entityId)

FieldIndexEntry
  └── references many → SearchDocument (via entityId)

SearchResult
  └── references one → SearchDocument
  └── contains one → SearchRelevanceMetadata
```

---

## 3. Search Document

### 3.1 SearchDocument Definition

A SearchDocument is a searchable unit derived from a Graph entity (Node or Edge). It contains the fields, labels, and metadata necessary for search indexing and retrieval.

### 3.2 SearchDocument Structure

```json
{
  "id": "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
  "entityId": "550e8400-e29b-41d4-a716-446655440000",
  "entityType": "Node",
  "graphId": "660e8400-e29b-41d4-a716-446655440001",
  "fields": {},
  "labels": ["equation", "algebra"],
  "metadata": {},
  "version": 1
}
```

### 3.3 SearchDocument Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | UUID | Yes | Unique identifier for the SearchDocument |
| `entityId` | UUID | Yes | ID of the referenced Graph entity (Node or Edge) |
| `entityType` | Enum | Yes | Type of the referenced entity: `"Node"` or `"Edge"` |
| `graphId` | UUID | Yes | ID of the Graph containing the referenced entity |
| `fields` | Map\<String, SearchField\> | Yes | Map of field name to SearchField (may be empty) |
| `labels` | Set\<String\> | Yes | Labels extracted from the Graph entity (may be empty) |
| `metadata` | SearchMetadata | Yes | Indexing metadata |
| `version` | Integer | Yes | Document version (increments on each re-index) |

### 3.4 SearchDocument Invariants

- `id` must be a **valid UUID** (RFC 4122, lowercase hyphenated).
- `entityId` must be a **valid UUID** referencing an existing Graph entity.
- `entityType` must be one of: `"Node"`, `"Edge"`.
- `graphId` must be a **valid UUID** referencing an existing Graph.
- `fields` must contain only **unique** field names (keys are unique).
- `labels` must contain only **unique**, **non-empty** strings.
- `version` must be a **positive integer**, monotonically increasing.
- A SearchDocument must be **unique** within its SearchIndex (by `id`).
- At most one SearchDocument may reference a given `entityId` within a SearchIndex.

---

## 4. Search Field

### 4.1 SearchField Definition

A SearchField is a single searchable field within a SearchDocument. It contains the original value, the tokenized form, and metadata about the field's role in search.

### 4.2 SearchField Structure

```json
{
  "name": "title",
  "value": "Introduction to Linear Algebra",
  "tokens": [],
  "type": "text",
  "searchable": true,
  "sortable": false,
  "boost": 1.0
}
```

### 4.3 SearchField Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | String | Yes | Field name (matches the Graph entity property key or `"__label"`, `"__type"`) |
| `value` | Any | Yes | Original field value (String, Number, Boolean, or Null) |
| `tokens` | Array\<SearchToken\> | Yes | Tokenized form of the value (may be empty for non-text fields) |
| `type` | Enum | Yes | Field type: `"text"`, `"keyword"`, `"number"`, `"boolean"`, `"date"` |
| `searchable` | Boolean | Yes | Whether this field is included in full-text search |
| `sortable` | Boolean | Yes | Whether this field supports sort ordering |
| `boost` | Number | Yes | Relevance boost factor (1.0 = no boost, >1.0 = higher boost) |

### 4.4 SearchField Type Values

| Type | Value Types | Tokenized | Searchable | Sortable |
|------|-------------|-----------|------------|----------|
| `text` | String | Yes | Yes (full-text) | No |
| `keyword` | String | No | Yes (exact match) | Yes |
| `number` | Number | No | Yes (range) | Yes |
| `boolean` | Boolean | No | Yes (exact match) | Yes |
| `date` | String (ISO 8601) | No | Yes (range) | Yes |

### 4.5 SearchField Invariants

- `name` must be a **non-empty string**.
- `value` must be **JSON-serializable**.
- `tokens` must be populated for `text` type fields and empty for other types.
- `type` must be one of: `"text"`, `"keyword"`, `"number"`, `"boolean"`, `"date"`.
- `boost` must be a **non-negative number**.
- `searchable` and `sortable` must be **booleans**.
- A SearchField must be **unique** within its SearchDocument (by `name`).

---

## 5. Search Token

### 5.1 SearchToken Definition

A SearchToken is a single token derived from tokenizing a text field value. Tokens are the fundamental units of full-text search.

### 5.2 SearchToken Structure

```json
{
  "text": "linear",
  "position": 0,
  "startOffset": 14,
  "endOffset": 20,
  "termFrequency": 1.0
}
```

### 5.3 SearchToken Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `text` | String | Yes | The token text (lowercase, normalized) |
| `position` | Integer | Yes | Token position within the field (0-indexed) |
| `startOffset` | Integer | Yes | Character offset where the token starts in the original value |
| `endOffset` | Integer | Yes | Character offset where the token ends in the original value |
| `termFrequency` | Number | Yes | Term frequency within the field (1.0 for single-occurrence tokens) |

### 5.4 SearchToken Invariants

- `text` must be a **non-empty string**, **lowercase**, **normalized** (no trailing/leading whitespace).
- `position` must be a **non-negative integer**.
- `startOffset` must be a **non-negative integer**.
- `endOffset` must be **greater than** `startOffset`.
- `termFrequency` must be a **positive number**.
- Tokens within a SearchField must be ordered by `position` (ascending).

---

## 6. Search Index

### 6.1 SearchIndex Definition

A SearchIndex is a named collection of SearchDocuments that supports full-text and property-based search.

### 6.2 SearchIndex Structure

```json
{
  "id": "770e8400-e29b-41d4-a716-446655440002",
  "name": "knowledge-graph-main",
  "graphId": "660e8400-e29b-41d4-a716-446655440001",
  "documentCount": 150,
  "fieldNames": ["title", "description", "tags", "__label", "__type"],
  "state": "ready",
  "createdAt": "2026-07-27T10:00:00.000Z",
  "lastUpdatedAt": "2026-07-27T10:05:00.000Z",
  "schemaVersion": "1.0.0"
}
```

### 6.3 SearchIndex Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | UUID | Yes | Unique identifier for the SearchIndex |
| `name` | String | Yes | Human-readable index name (unique within the Graph) |
| `graphId` | UUID | Yes | ID of the Graph being indexed |
| `documentCount` | Integer | Yes | Number of SearchDocuments in the index |
| `fieldNames` | Set\<String\> | Yes | Names of all indexed fields across all documents |
| `state` | Enum | Yes | Index state: `"building"`, `"ready"`, `"updating"`, `"stale"`, `"error"` |
| `createdAt` | ISO 8601 | Yes | Timestamp of index creation |
| `lastUpdatedAt` | ISO 8601 | Yes | Timestamp of last index update |
| `schemaVersion` | String | Yes | Version of the Search data model schema |

### 6.4 SearchIndex State Values

| State | Description |
|-------|-------------|
| `"building"` | Index is being built from scratch (initial indexing) |
| `"ready"` | Index is ready for queries |
| `"updating"` | Index is being updated with new/changed documents |
| `"stale"` | Index is out of sync with the Graph (pending updates) |
| `"error"` | Index encountered an error during build or update |

### 6.5 SearchIndex Invariants

- `id` must be a **valid UUID**.
- `name` must be a **non-empty string**, **unique** within the Graph.
- `graphId` must be a **valid UUID** referencing an existing Graph.
- `documentCount` must be a **non-negative integer**.
- `fieldNames` must contain only **unique**, **non-empty** strings.
- `state` must be one of: `"building"`, `"ready"`, `"updating"`, `"stale"`, `"error"`.
- `createdAt` must be a **valid ISO 8601** timestamp.
- `lastUpdatedAt` must be a **valid ISO 8601** timestamp, **greater than or equal to** `createdAt`.
- `schemaVersion` must be a **valid semantic version** string.

---

## 7. Inverted Index Entry

### 7.1 InvertedIndexEntry Definition

An InvertedIndexEntry maps a token text to the SearchDocuments that contain it. This is the core data structure for full-text search.

### 7.2 InvertedIndexEntry Structure

```json
{
  "tokenText": "linear",
  "documentIds": [
    "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
    "b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e"
  ],
  "documentFrequency": 2,
  "totalTermFrequency": 3
}
```

### 7.3 InvertedIndexEntry Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `tokenText` | String | Yes | The normalized token text (lowercase) |
| `documentIds` | Set\<UUID\> | Yes | IDs of SearchDocuments containing this token |
| `documentFrequency` | Integer | Yes | Number of documents containing this token |
| `totalTermFrequency` | Integer | Yes | Total occurrences of this token across all documents |

### 7.4 InvertedIndexEntry Invariants

- `tokenText` must be a **non-empty string**, **lowercase**, **normalized**.
- `documentIds` must contain only **unique**, **valid UUIDs**.
- `documentFrequency` must equal `documentIds.length`.
- `totalTermFrequency` must be **greater than or equal to** `documentFrequency`.
- An InvertedIndexEntry must be **unique** within its index (by `tokenText`).

---

## 8. Field Index Entry

### 8.1 FieldIndexEntry Definition

A FieldIndexEntry maps a field name and value to the SearchDocuments that have that exact value. This supports property-based and label-based search.

### 8.2 FieldIndexEntry Structure

```json
{
  "fieldName": "__label",
  "fieldValue": "equation",
  "documentIds": [
    "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d"
  ],
  "documentFrequency": 1
}
```

### 8.3 FieldIndexEntry Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `fieldName` | String | Yes | The field name (e.g., property key, `"__label"`, `"__type"`) |
| `fieldValue` | String | Yes | The normalized field value (string representation) |
| `documentIds` | Set\<UUID\> | Yes | IDs of SearchDocuments with this field value |
| `documentFrequency` | Integer | Yes | Number of documents with this field value |

### 8.4 FieldIndexEntry Invariants

- `fieldName` must be a **non-empty string**.
- `fieldValue` must be a **non-empty string**.
- `documentIds` must contain only **unique**, **valid UUIDs**.
- `documentFrequency` must equal `documentIds.length`.
- A FieldIndexEntry must be **unique** within its index (by `fieldName` + `fieldValue`).

---

## 9. Search Result

### 9.1 SearchResult Definition

A SearchResult is a single result returned from a search query. It references a SearchDocument and includes relevance scoring and highlighting information.

### 9.2 SearchResult Structure

```json
{
  "documentId": "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
  "entityId": "550e8400-e29b-41d4-a716-446655440000",
  "entityType": "Node",
  "score": 0.85,
  "matchedFields": ["title", "description"],
  "highlights": {},
  "relevanceMetadata": {}
}
```

### 9.3 SearchResult Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `documentId` | UUID | Yes | ID of the matched SearchDocument |
| `entityId` | UUID | Yes | ID of the referenced Graph entity |
| `entityType` | Enum | Yes | Type of the referenced entity: `"Node"` or `"Edge"` |
| `score` | Number | Yes | Relevance score (0.0 to 1.0, higher = more relevant) |
| `matchedFields` | Array\<String\> | Yes | Names of fields that matched the query |
| `highlights` | Map\<String, String\> | Yes | Field name to highlighted text snippet |
| `relevanceMetadata` | SearchRelevanceMetadata | Yes | Detailed relevance scoring information |

### 9.4 SearchResult Invariants

- `documentId` must be a **valid UUID** referencing an existing SearchDocument.
- `entityId` must be a **valid UUID**.
- `entityType` must be one of: `"Node"`, `"Edge"`.
- `score` must be a **number** between 0.0 and 1.0 (inclusive).
- `matchedFields` must contain only **unique** strings.
- `highlights` keys must be a subset of `matchedFields`.
- SearchResults must be ordered by `score` (descending) by default.

---

## 10. Search Relevance Metadata

### 10.1 SearchRelevanceMetadata Definition

SearchRelevanceMetadata provides detailed information about how the relevance score was computed for a SearchResult.

### 10.2 SearchRelevanceMetadata Structure

```json
{
  "algorithm": "bm25",
  "rawScore": 12.5,
  "normalizedScore": 0.85,
  "fieldScores": {
    "title": 0.6,
    "description": 0.25
  },
  "termFrequency": 3,
  "documentFrequency": 10,
  "fieldBoosts": {
    "title": 2.0,
    "description": 1.0
  },
  "freshnessBoost": 1.0
}
```

### 10.3 SearchRelevanceMetadata Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `algorithm` | String | Yes | Scoring algorithm used (e.g., `"bm25"`, `"tfidf"`, `"custom"`) |
| `rawScore` | Number | Yes | Raw score before normalization |
| `normalizedScore` | Number | Yes | Normalized score (0.0 to 1.0) |
| `fieldScores` | Map\<String, Number\> | Yes | Per-field contribution to the score |
| `termFrequency` | Integer | Yes | Number of times the query term appears in the document |
| `documentFrequency` | Integer | Yes | Number of documents containing the query term |
| `fieldBoosts` | Map\<String, Number\> | Yes | Boost factors applied per field |
| `freshnessBoost` | Number | Yes | Freshness boost factor (1.0 = no boost) |

### 10.4 SearchRelevanceMetadata Invariants

- `algorithm` must be a **non-empty string**.
- `rawScore` must be a **non-negative number**.
- `normalizedScore` must be a **number** between 0.0 and 1.0.
- `fieldScores` values must be **non-negative numbers**.
- `termFrequency` must be a **non-negative integer**.
- `documentFrequency` must be a **positive integer**.
- `fieldBoosts` values must be **positive numbers**.
- `freshnessBoost` must be a **positive number**.

---

## 11. Search Index Metadata

### 11.1 SearchIndexMetadata Definition

SearchIndexMetadata tracks the health, performance, and history of a SearchIndex.

### 11.2 SearchIndexMetadata Structure

```json
{
  "indexId": "770e8400-e29b-41d4-a716-446655440002",
  "totalDocuments": 150,
  "totalTokens": 5000,
  "totalFieldEntries": 2000,
  "indexSizeBytes": 102400,
  "averageDocumentSize": 682,
  "lastQueryTime": "2026-07-27T10:04:30.000Z",
  "averageQueryTimeMs": 15,
  "queryCount": 500,
  "errorCount": 2,
  "consistencyState": "synchronized"
}
```

### 11.3 SearchIndexMetadata Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `indexId` | UUID | Yes | ID of the SearchIndex |
| `totalDocuments` | Integer | Yes | Total number of indexed documents |
| `totalTokens` | Integer | Yes | Total number of unique tokens in the inverted index |
| `totalFieldEntries` | Integer | Yes | Total number of field index entries |
| `indexSizeBytes` | Integer | Yes | Total size of the index in bytes |
| `averageDocumentSize` | Number | Yes | Average size of a SearchDocument in bytes |
| `lastQueryTime` | ISO 8601 | No | Timestamp of the last query executed against this index |
| `averageQueryTimeMs` | Number | Yes | Average query execution time in milliseconds |
| `queryCount` | Integer | Yes | Total number of queries executed against this index |
| `errorCount` | Integer | Yes | Total number of errors encountered during indexing or querying |
| `consistencyState` | Enum | Yes | Consistency state: `"synchronized"`, `"updating"`, `"rebuilding"`, `"stale"` |

### 11.4 Consistency State Values

| State | Description |
|-------|-------------|
| `"synchronized"` | Index is fully in sync with the Graph |
| `"updating"` | Index is processing updates from Graph events |
| `"rebuilding"` | Index is being rebuilt from scratch |
| `"stale"` | Index is out of sync with the Graph (pending updates) |

### 11.5 SearchIndexMetadata Invariants

- `indexId` must be a **valid UUID**.
- `totalDocuments` must be a **non-negative integer**.
- `totalTokens` must be a **non-negative integer**.
- `totalFieldEntries` must be a **non-negative integer**.
- `indexSizeBytes` must be a **non-negative integer**.
- `averageDocumentSize` must be a **non-negative number**.
- `averageQueryTimeMs` must be a **non-negative number**.
- `queryCount` must be a **non-negative integer**.
- `errorCount` must be a **non-negative integer**.
- `consistencyState` must be one of: `"synchronized"`, `"updating"`, `"rebuilding"`, `"stale"`.

---

## 12. Identity Model

### 12.1 UUID Format

All identifiers in the Search data model use UUID (RFC 4122, version 4):

- Format: `xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx`
- Lowercase hyphenated
- Generated at creation time
- Never change after creation
- Opaque — not derived from entity properties

### 12.2 Identity Scope

| Entity | Scope | Uniqueness |
|--------|-------|------------|
| SearchDocument | SearchIndex | Unique within the index |
| SearchField | SearchDocument | Unique within the document |
| SearchToken | SearchField | Ordered by position within the field |
| SearchIndex | Graph | Unique within the Graph |
| InvertedIndexEntry | SearchIndex | Unique by token text within the index |
| FieldIndexEntry | SearchIndex | Unique by (fieldName, fieldValue) within the index |

---

## 13. Reference Model

### 13.1 Reference Types

| Reference | From | To | Cardinality |
|-----------|------|----|-------------|
| SearchDocument → Graph Entity | SearchDocument.entityId | Node.id or Edge.id | Many-to-one |
| SearchDocument → Graph | SearchDocument.graphId | Graph.id | Many-to-one |
| SearchIndex → Graph | SearchIndex.graphId | Graph.id | Many-to-one |
| InvertedIndexEntry → SearchDocument | InvertedIndexEntry.documentIds | SearchDocument.id | Many-to-many |
| FieldIndexEntry → SearchDocument | FieldIndexEntry.documentIds | SearchDocument.id | Many-to-many |

### 13.2 Reference Invariants

- All references are **UUID-based** (no foreign key objects).
- Referenced entities must exist in the Graph.
- Broken references indicate **corruption** or **stale indexes**.
- SearchDocument references to Graph entities are **inter-layer** references (Graph entities are not part of the Search data model).

---

## 14. Serialization Schema

### 14.1 Canonical Format

The canonical serialization format for the Search data model is **JSON**.

### 14.2 Type Mapping

| In-Memory Type | JSON Type | Notes |
|----------------|-----------|-------|
| UUID | String | Lowercase hyphenated format |
| ISO 8601 Timestamp | String | UTC format with Z suffix |
| Integer | Number | No precision loss |
| Float | Number | IEEE 754 double precision |
| Boolean | Boolean | Direct mapping |
| Null | Null | Preserved, not omitted |
| Enum | String | Literal string value |
| Set of String | Array of String | Unordered, unique elements |
| Array | Array | Ordered, elements may duplicate |
| Map of String to Any | Object | Keys are strings, values are JSON-serializable |

### 14.3 Serialization Rules

- All required fields must be present in the serialized form.
- No additional fields may be added by the Search layer.
- Null values must be preserved (not omitted).
- Empty sets must serialize as `[]`.
- Empty maps must serialize as `{}`.
- String encoding must be UTF-8.
- Numeric precision must be IEEE 754 double for floating point.

### 14.4 Deserialization Rules

- Deserialized state must be structurally identical to the original.
- UUIDs must match exactly after deserialization.
- Timestamps must match exactly after deserialization.
- Property values must survive JSON roundtrip without data loss.

---

## 15. Compatibility Rules

### 15.1 Forward Compatibility

- A newer reader **may** read data written by an older writer if the schema version is the same.
- A newer reader **must not** read data with a higher schema version than it understands.

### 15.2 Backward Compatibility

- An older reader **must not** read data written by a newer writer with a higher schema version.
- An older reader **may** read data written by an older writer with the same schema version.

### 15.3 Compatible Changes (no version bump needed)

- Adding new optional fields to `SearchDocument.fields`.
- Adding new field types to `SearchField.type`.
- Adding new consistency states to `SearchIndexMetadata.consistencyState`.
- Adding new index states to `SearchIndex.state`.

### 15.4 Incompatible Changes (version bump required)

- Removing any required field.
- Renaming any field.
- Changing any field type.
- Changing the semantics of any field.
- Adding required fields.
- Changing the token normalization rules.

---

## 16. Schema Evolution

### 16.1 Version Format

The Search data model schema version follows semantic versioning: `MAJOR.MINOR.PATCH`.

- **MAJOR:** Breaking changes to the data model.
- **MINOR:** Non-breaking additions (new optional fields, new enum values).
- **PATCH:** Non-functional changes (documentation, error messages).

### 16.2 Migration Strategy

- Schema migration is a **deliberate, versioned operation** — not an implicit side-effect of loading.
- The Search subsystem must detect the schema version of persisted indexes and migrate if necessary.
- Migration from older versions must preserve all existing data.

### 16.3 Current Version

The current Search data model schema version is: **`1.0.0`**

---

## 17. Search Invariants

### 17.1 Document Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| SD-001 | Each SearchDocument has a unique UUID within its index | Index time |
| SD-002 | Each SearchDocument references exactly one Graph entity | Index time |
| SD-003 | Each SearchDocument belongs to exactly one SearchIndex | Index time |
| SD-004 | SearchDocument version increments on each re-index | Index time |
| SD-005 | At most one SearchDocument references a given entityId per index | Index time |

### 17.2 Field Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| SF-001 | Each SearchField has a unique name within its document | Index time |
| SF-002 | Text fields must have non-empty token arrays | Index time |
| SF-003 | Non-text fields must have empty token arrays | Index time |
| SF-004 | Field boost must be a non-negative number | Index time |
| SF-005 | Field type must be a valid enum value | Index time |

### 17.3 Token Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| ST-001 | Token text must be lowercase and normalized | Index time |
| ST-002 | Tokens must be ordered by position within a field | Index time |
| ST-003 | Token position must be non-negative and unique within a field | Index time |
| ST-004 | Token endOffset must be greater than startOffset | Index time |

### 17.4 Index Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| SI-001 | Each SearchIndex has a unique UUID | Index time |
| SI-002 | Each SearchIndex has a unique name within its Graph | Index time |
| SI-003 | SearchIndex state must be a valid enum value | Runtime |
| SI-004 | SearchIndex documentCount must equal the actual number of documents | Index time |
| SI-005 | SearchIndex lastUpdatedAt must be greater than or equal to createdAt | Index time |

### 17.5 Inverted Index Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| II-001 | Each InvertedIndexEntry has a unique tokenText within its index | Index time |
| II-002 | documentFrequency must equal documentIds.length | Index time |
| II-003 | totalTermFrequency must be greater than or equal to documentFrequency | Index time |
| II-004 | All documentIds must reference existing SearchDocuments | Index time |

### 17.6 Field Index Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| FI-001 | Each FieldIndexEntry has a unique (fieldName, fieldValue) pair within its index | Index time |
| FI-002 | documentFrequency must equal documentIds.length | Index time |
| FI-003 | All documentIds must reference existing SearchDocuments | Index time |

### 17.7 Result Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| SR-001 | SearchResult score must be between 0.0 and 1.0 | Query time |
| SR-002 | SearchResults must be ordered by score (descending) | Query time |
| SR-003 | matchedFields must be a subset of indexed field names | Query time |
| SR-004 | highlights keys must be a subset of matchedFields | Query time |
