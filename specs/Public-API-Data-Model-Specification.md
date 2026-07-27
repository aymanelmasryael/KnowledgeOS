# Document 11.2 — Public API Data Contracts Specification

**Layer:** Public API  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** Canonical data structures exchanged through the Public API  
**Part of:** KnowledgeOS Architecture — Public API Layer  
**Depends On:** 11.1 (Public API Architecture), 7.2 (Graph Data Model), 8.2 (Persistence Data Model), 9.2 (Search Data Model), 10.2 (Plugin Data Model)

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [Data Model Principles](#2-data-model-principles)
3. [Request Model](#3-request-model)
4. [Response Model](#4-response-model)
5. [Resource Identifiers](#5-resource-identifiers)
6. [Pagination Model](#6-pagination-model)
7. [Sorting and Filtering Model](#7-sorting-and-filtering-model)
8. [Error Model](#8-error-model)
9. [Authentication Context](#9-authentication-context)
10. [Version Metadata](#10-version-metadata)
11. [Knowledge Object Resources](#11-knowledge-object-resources)
12. [Graph Resources](#12-graph-resources)
13. [Search Resources](#13-search-resources)
14. [Event Resources](#14-event-resources)
15. [Domain Resources](#15-domain-resources)
16. [System Resources](#16-system-resources)
17. [Serialization Rules](#17-serialization-rules)
18. [Compatibility Model](#18-compatibility-model)
19. [API Invariants](#19-api-invariants)
20. [Summary](#20-summary)

---

## 1. Purpose

This document defines the canonical data structures exchanged through the Public API. These data contracts are independent of transport protocol, implementation language, or serialization format. Every API operation consumes requests and produces responses using these contracts.

---

## 2. Data Model Principles

| ID | Principle | Description |
|----|-----------|-------------|
| DM-1 | Canonical | Every API data structure has a single canonical definition in this document. |
| DM-2 | Transport-Independent | Data contracts are defined independent of HTTP, WebSocket, IPC, or any serialization format. |
| DM-3 | Flat Over Nested | Response structures are flat where possible. Nested structures are limited to one level of depth. |
| DM-4 | Consistent Naming | All data structures use camelCase field names. |
| DM-5 | Explicit Nullability | Every field is either required or explicitly nullable. |
| DM-6 | Timestamp Convention | All timestamps are ISO 8601 strings with UTC timezone. |
| DM-7 | ID Convention | All resource identifiers are strings. |
| DM-8 | No Hidden State | The API exposes only what the caller needs. Internal state is never exposed. |

---

## 3. Request Model

### 3.1 Base Request

Every API request extends a base request structure.

```typescript
interface APIRequest {
  requestId: string;
  version: string;
  timestamp: string;
  auth: AuthenticationContext;
  options?: RequestOptions;
}
```

### 3.2 Request Options

```typescript
interface RequestOptions {
  timeout?: number;
  dryRun?: boolean;
  correlationId?: string;
  metadata?: Record<string, string>;
}
```

### 3.3 Request Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `requestId` | `string` | Yes | Unique identifier for this request |
| `version` | `string` | Yes | API version being used |
| `timestamp` | `string` | Yes | ISO 8601 timestamp of the request |
| `auth` | `AuthenticationContext` | Yes | Caller authentication context |
| `options` | `RequestOptions` | No | Optional request options |
| `options.timeout` | `number` | No | Request timeout in milliseconds |
| `options.dryRun` | `boolean` | No | Simulate without executing |
| `options.correlationId` | `string` | No | Caller-defined correlation ID |
| `options.metadata` | `Record<string, string>` | No | Arbitrary key-value metadata |

---

## 4. Response Model

### 4.1 Base Response

Every API response follows a consistent structure.

```typescript
interface APIResponse<T> {
  requestId: string;
  status: ResponseStatus;
  result?: T;
  error?: APIError;
  timestamp: string;
  duration: number;
  metadata?: Record<string, string>;
}
```

### 4.2 Response Status

```typescript
type ResponseStatus = "success" | "error" | "partial" | "not_implemented";
```

| Status | Description |
|--------|-------------|
| `success` | Operation completed successfully |
| `error` | Operation failed; error details provided |
| `partial` | Operation completed partially; result contains partial data |
| `not_implemented` | Operation is not yet implemented |

### 4.3 Response Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `requestId` | `string` | Yes | Echo of the request ID |
| `status` | `ResponseStatus` | Yes | Operation result status |
| `result` | `T` | Conditional | Operation result (present on success/partial) |
| `error` | `APIError` | Conditional | Error details (present on error) |
| `timestamp` | `string` | Yes | ISO 8601 timestamp of the response |
| `duration` | `number` | Yes | Operation duration in milliseconds |
| `metadata` | `Record<string, string>` | No | Additional response metadata |

---

## 5. Resource Identifiers

### 5.1 Knowledge Object ID

```typescript
type KnowledgeObjectID = string;
```

- Format: UUID v4 string
- Example: `"550e8400-e29b-41d4-a716-446655440000"`

### 5.2 Graph Node ID

```typescript
type GraphNodeID = string;
```

- Identical to KnowledgeObjectID
- Every Knowledge Object is a Graph Node

### 5.3 Graph Edge ID

```typescript
type GraphEdgeID = string;
```

- Format: UUID v4 string
- Unique per edge

### 5.4 Engine ID

```typescript
type EngineID = string;
```

- Format: UUID v4 string
- Unique per engine registration

### 5.5 Domain ID

```typescript
type DomainID = string;
```

- Format: UUID v4 string
- Unique per domain registration

### 5.6 Search Index ID

```typescript
type SearchIndexID = string;
```

- Format: UUID v4 string
- Unique per search index

### 5.7 Plugin ID

```typescript
type PluginID = string;
```

- Format: UUID v4 string
- Unique per plugin registration

### 5.8 ID Invariants

| ID | Invariant |
|----|-----------|
| ID-1 | All identifiers are strings. |
| ID-2 | All identifiers follow UUID v4 format. |
| ID-3 | Identifiers are globally unique within the platform. |
| ID-4 | Identifiers are immutable after creation. |
| ID-5 | Identifiers are never reused. |
| ID-6 | Identifiers are never null or empty. |

---

## 6. Pagination Model

### 6.1 Pagination Request

```typescript
interface PaginationRequest {
  page?: number;
  pageSize?: number;
  cursor?: string;
}
```

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `page` | `number` | No | 1 | Page number (1-indexed) |
| `pageSize` | `number` | No | 20 | Items per page (max 100) |
| `cursor` | `string` | No | — | Opaque cursor for cursor-based pagination |

### 6.2 Pagination Response

```typescript
interface PaginationResponse {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
  cursor?: string;
  nextCursor?: string;
}
```

### 6.3 Pagination Rules

| Rule | Description |
|------|-------------|
| Offset-based pagination uses `page` + `pageSize` | Standard page-based traversal |
| Cursor-based pagination uses `cursor` + `nextCursor` | Opaque cursor for efficient traversal |
| `pageSize` maximum is 100 | Prevents excessive payload sizes |
| `page` is 1-indexed | Page 1 is the first page |
| `totalItems` is the count before pagination | Not the count of items on the current page |
| Cursor is opaque | Clients must not interpret or construct cursors |

---

## 7. Sorting and Filtering Model

### 7.1 Sort Specification

```typescript
interface SortSpec {
  field: string;
  direction: SortDirection;
}

type SortDirection = "asc" | "desc";
```

### 7.2 Filter Specification

```typescript
interface FilterSpec {
  field: string;
  operator: FilterOperator;
  value: FilterValue;
}

type FilterOperator = "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "contains" | "startsWith" | "endsWith" | "in" | "notIn";

type FilterValue = string | number | boolean | string[] | number[];
```

### 7.3 Sorting Rules

| Rule | Description |
|------|-------------|
| Default sort order is ascending | If `direction` is not specified |
| Sort fields must be valid for the resource type | Invalid sort fields return an error |
| Multiple sort specs are supported | Applied in order of specification |
| Sort is applied before pagination | Pagination operates on sorted results |

### 7.4 Filtering Rules

| Rule | Description |
|------|-------------|
| Filter fields must be valid for the resource type | Invalid filter fields return an error |
| Filter operators must be compatible with the field type | Type mismatches return an error |
| Multiple filters are combined with AND | All filters must match |
| Filter values are type-checked | Type mismatches return an error |

---

## 8. Error Model

### 8.1 Error Structure

```typescript
interface APIError {
  code: string;
  message: string;
  category: ErrorCategory;
  severity: ErrorSeverity;
  details?: ErrorDetail[];
  suggestion?: string;
  documentation?: string;
}

type ErrorCategory = "validation" | "authentication" | "authorization" | "not_found" | "conflict" | "rate_limit" | "internal" | "not_implemented" | "transport";

type ErrorSeverity = "error" | "warning" | "info";
```

### 8.2 Error Detail

```typescript
interface ErrorDetail {
  field?: string;
  code: string;
  message: string;
  expected?: string;
  received?: string;
}
```

### 8.3 Error Codes by Category

| Category | Codes | Description |
|----------|-------|-------------|
| `validation` | `VAL-001` to `VAL-015` | Request validation errors |
| `authentication` | `AUTH-001` to `AUTH-005` | Authentication errors |
| `authorization` | `AUTHZ-001` to `AUTHZ-005` | Authorization errors |
| `not_found` | `NF-001` to `NF-010` | Resource not found errors |
| `conflict` | `CONFLICT-001` to `CONFLICT-005` | Resource conflict errors |
| `rate_limit` | `RL-001` to `RL-003` | Rate limiting errors |
| `internal` | `INT-001` to `INT-010` | Internal platform errors |
| `not_implemented` | `NI-001` to `NI-005` | Not yet implemented |
| `transport` | `TR-001` to `TR-005` | Transport errors |

### 8.4 Error Rules

| Rule | Description |
|------|-------------|
| Every error has a unique code | Codes are stable and documented |
| Every error has a human-readable message | Messages are clear and actionable |
| Every error has a category | Categories group related errors |
| Every error has a severity | Severity indicates the impact of the error |
| Every error may have details | Details provide field-level error information |
| Every error may have a suggestion | Suggestions help callers fix the error |
| Every error may have a documentation link | Links point to detailed error documentation |

---

## 9. Authentication Context

### 9.1 Authentication Context Structure

```typescript
interface AuthenticationContext {
  callerId: string;
  callerType: CallerType;
  permissions: string[];
  sessionId?: string;
  deviceId?: string;
  ipAddress?: string;
}

type CallerType = "application" | "plugin" | "internal" | "system";
```

### 9.2 Caller Types

| CallerType | Description |
|------------|-------------|
| `application` | External application (web, CLI, IDE) |
| `plugin` | Registered plugin within the platform |
| `internal` | Internal platform component |
| `system` | Platform kernel or core subsystem |

### 9.3 Authentication Rules

| Rule | Description |
|------|-------------|
| Every request must include an `AuthenticationContext` | Unauthenticated requests are rejected |
| `callerId` must be non-empty | Empty caller IDs are rejected |
| `callerType` must be one of the defined types | Invalid types are rejected |
| `permissions` are checked by the Kernel | The API does not check permissions |
| `sessionId` is optional | Present if the caller has an active session |
| `ipAddress` is optional | Present if available from the transport layer |

---

## 10. Version Metadata

### 10.1 Version Response Structure

```typescript
interface VersionInfo {
  apiVersion: string;
  platformVersion: string;
  buildDate: string;
  supportedVersions: string[];
  deprecatedVersions: string[];
  capabilities: string[];
}
```

### 10.2 Version Rules

| Rule | Description |
|------|-------------|
| `apiVersion` is the current API version | Format: `MAJOR.MINOR.PATCH` |
| `platformVersion` is the platform build version | Format: `MAJOR.MINOR.PATCH` |
| `buildDate` is the build timestamp | ISO 8601 format |
| `supportedVersions` lists all supported API versions | Callers should use the latest |
| `deprecatedVersions` lists versions pending removal | Callers should migrate away |
| `capabilities` lists enabled API capabilities | For capability discovery |

---

## 11. Knowledge Object Resources

### 11.1 Knowledge Object Response

```typescript
interface KnowledgeObjectResponse {
  id: KnowledgeObjectID;
  type: string;
  domain: string;
  data: Record<string, unknown>;
  metadata: KnowledgeObjectMetadata;
  graph: KnowledgeObjectGraphInfo;
  created: string;
  updated: string;
}

interface KnowledgeObjectMetadata {
  version: number;
  author: string;
  tags: string[];
  source: string;
  confidence: number;
  lineage: string[];
}

interface KnowledgeObjectGraphInfo {
  nodeCount: number;
  edgeCount: number;
  connections: GraphConnectionSummary[];
}

interface GraphConnectionSummary {
  targetId: KnowledgeObjectID;
  edgeType: string;
  direction: "incoming" | "outgoing";
}
```

### 11.2 Knowledge Object List Response

```typescript
interface KnowledgeObjectListResponse {
  items: KnowledgeObjectResponse[];
  pagination: PaginationResponse;
  filters?: FilterSpec[];
  sort?: SortSpec[];
}
```

---

## 12. Graph Resources

### 12.1 Graph Node Response

```typescript
interface GraphNodeResponse {
  id: GraphNodeID;
  type: string;
  domain: string;
  data: Record<string, unknown>;
  metadata: KnowledgeObjectMetadata;
  degree: number;
  created: string;
  updated: string;
}
```

### 12.2 Graph Edge Response

```typescript
interface GraphEdgeResponse {
  id: GraphEdgeID;
  sourceId: GraphNodeID;
  targetId: GraphNodeID;
  type: string;
  weight: number;
  metadata: Record<string, unknown>;
  created: string;
}
```

### 12.3 Graph Traversal Response

```typescript
interface GraphTraversalResponse {
  rootId: GraphNodeID;
  nodes: GraphNodeResponse[];
  edges: GraphEdgeResponse[];
  depth: number;
  pathCount: number;
  paths: GraphPath[];
}

interface GraphPath {
  nodes: GraphNodeID[];
  edges: GraphEdgeID[];
  weight: number;
}
```

### 12.4 Graph Neighbor Response

```typescript
interface GraphNeighborResponse {
  nodeId: GraphNodeID;
  neighbors: GraphNeighbor[];
  total: number;
}

interface GraphNeighbor {
  id: GraphNodeID;
  type: string;
  edgeType: string;
  direction: "incoming" | "outgoing";
  weight: number;
}
```

### 12.5 Graph Statistics Response

```typescript
interface GraphStatsResponse {
  nodeCount: number;
  edgeCount: number;
  domainCount: number;
  typeCount: number;
  density: number;
  avgDegree: number;
  connectedComponents: number;
}
```

---

## 13. Search Resources

### 13.1 Search Request

```typescript
interface SearchRequest {
  query: string;
  indexId?: SearchIndexID;
  filters?: FilterSpec[];
  sort?: SortSpec[];
  pagination?: PaginationRequest;
  options?: SearchOptions;
}

interface SearchOptions {
  fuzzy?: boolean;
  fuzzyThreshold?: number;
  highlight?: boolean;
  includeTotal?: boolean;
  maxResults?: number;
}
```

### 13.2 Search Response

```typescript
interface SearchResponse {
  query: string;
  items: SearchResultItem[];
  pagination: PaginationResponse;
  took: number;
  suggestions?: string[];
}

interface SearchResultItem {
  id: KnowledgeObjectID;
  type: string;
  score: number;
  highlights: SearchHighlight[];
  data: Record<string, unknown>;
}

interface SearchHighlight {
  field: string;
  snippet: string;
  offsets: number[];
}
```

### 13.3 Search Suggest Response

```typescript
interface SearchSuggestResponse {
  query: string;
  suggestions: SearchSuggestion[];
  took: number;
}

interface SearchSuggestion {
  text: string;
  score: number;
  source: string;
}
```

### 13.4 Search Count Response

```typescript
interface SearchCountResponse {
  query: string;
  count: number;
  indexId: SearchIndexID;
}
```

---

## 14. Event Resources

### 14.1 Event Subscription Request

```typescript
interface EventSubscriptionRequest {
  eventType: string;
  filter?: EventFilter;
  options?: EventSubscriptionOptions;
}

interface EventFilter {
  source?: string;
  domain?: string;
  metadata?: Record<string, string>;
}

interface EventSubscriptionOptions {
  includeHistory?: boolean;
  maxEvents?: number;
  ttl?: number;
}
```

### 14.2 Event Subscription Response

```typescript
interface EventSubscriptionResponse {
  subscriptionId: string;
  eventType: string;
  filter?: EventFilter;
  status: SubscriptionStatus;
  createdAt: string;
  expiresAt?: string;
}

type SubscriptionStatus = "active" | "paused" | "expired" | "cancelled";
```

### 14.3 Event Message

```typescript
interface EventMessage {
  eventId: string;
  eventType: string;
  source: string;
  timestamp: string;
  data: Record<string, unknown>;
  metadata?: Record<string, string>;
}
```

---

## 15. Domain Resources

### 15.1 Domain Descriptor

```typescript
interface DomainDescriptor {
  id: DomainID;
  name: string;
  version: string;
  description: string;
  capabilities: string[];
  operations: DomainOperationDescriptor[];
  status: DomainStatus;
}

type DomainStatus = "registered" | "active" | "inactive" | "error";
```

### 15.2 Domain Operation Descriptor

```typescript
interface DomainOperationDescriptor {
  name: string;
  description: string;
  inputType: string;
  outputType: string;
  parameters: OperationParameterDescriptor[];
}

interface OperationParameterDescriptor {
  name: string;
  type: string;
  required: boolean;
  description: string;
  defaultValue?: unknown;
}
```

### 15.3 Domain Operation Request

```typescript
interface DomainOperationRequest {
  domainId: DomainID;
  operation: string;
  input: Record<string, unknown>;
  options?: RequestOptions;
}
```

### 15.4 Domain Operation Response

```typescript
interface DomainOperationResponse {
  domainId: DomainID;
  operation: string;
  output: Record<string, unknown>;
  metadata: Record<string, string>;
  duration: number;
}
```

---

## 16. System Resources

### 16.1 Health Response

```typescript
interface HealthResponse {
  status: HealthStatus;
  components: ComponentHealth[];
  timestamp: string;
  uptime: number;
}

type HealthStatus = "healthy" | "degraded" | "unhealthy";

interface ComponentHealth {
  name: string;
  status: HealthStatus;
  message?: string;
  lastChecked: string;
}
```

### 16.2 Platform Status Response

```typescript
interface PlatformStatusResponse {
  status: PlatformStatus;
  kernel: KernelStatus;
  subsystems: SubsystemStatus[];
  domains: DomainStatusInfo[];
  engines: EngineStatusInfo[];
  uptime: number;
}

type PlatformStatus = "initializing" | "ready" | "degraded" | "read_only" | "shutting_down";

interface KernelStatus {
  status: HealthStatus;
  pid: number;
  memory: MemoryInfo;
  eventQueueSize: number;
}

interface MemoryInfo {
  heapUsed: number;
  heapTotal: number;
  external: number;
  rss: number;
}

interface SubsystemStatus {
  name: string;
  status: HealthStatus;
  message?: string;
}

interface DomainStatusInfo {
  id: DomainID;
  name: string;
  status: DomainStatus;
}

interface EngineStatusInfo {
  id: EngineID;
  name: string;
  domain: string;
  status: HealthStatus;
}
```

### 16.3 Capabilities Response

```typescript
interface CapabilitiesResponse {
  api: APICapabilities;
  platform: PlatformCapabilities;
  domains: DomainCapabilities[];
}

interface APICapabilities {
  version: string;
  transports: string[];
  features: string[];
}

interface PlatformCapabilities {
  persistence: boolean;
  search: boolean;
  plugins: boolean;
  events: boolean;
}

interface DomainCapabilities {
  domainId: DomainID;
  name: string;
  capabilities: string[];
  operations: string[];
}
```

---

## 17. Serialization Rules

### 17.1 Supported Formats

| Format | MIME Type | Use Case |
|--------|-----------|----------|
| JSON | `application/json` | Default serialization format |
| MessagePack | `application/msgpack` | High-performance serialization |
| CBOR | `application/cbor` | Compact binary serialization |

### 17.2 Serialization Rules

| Rule | Description |
|------|-------------|
| JSON is the default format | All transports must support JSON |
| MessagePack is optional | Transports may support MessagePack |
| CBOR is optional | Transports may support CBOR |
| Field names are camelCase | All JSON field names use camelCase |
| Timestamps are ISO 8601 | All timestamps follow ISO 8601 format |
| Numbers are IEEE 754 | All numbers follow IEEE 754 double precision |
| Empty strings are valid | Empty strings are not null |
| Empty arrays are valid | Empty arrays are not null |
| Empty objects are valid | Empty objects are not null |
| Null is distinct from undefined | Null means "explicitly absent"; undefined means "not provided" |

### 17.3 Date-Time Format

| Field Type | Format | Example |
|------------|--------|---------|
| Timestamps | ISO 8601 with UTC | `"2026-07-27T12:00:00Z"` |
| Date-only | ISO 8601 date | `"2026-07-27"` |
| Duration | ISO 8601 duration | `"PT1H30M"` |

---

## 18. Compatibility Model

### 18.1 Backward Compatibility

| Change Type | Compatible | Description |
|-------------|------------|-------------|
| Adding optional field | Yes | New optional fields in responses |
| Adding new operation | Yes | New API operations |
| Adding enum value | Yes | New values in enum types |
| Removing optional field | No | Breaking change |
| Removing operation | No | Breaking change |
| Renaming field | No | Breaking change |
| Changing field type | No | Breaking change |
| Changing error codes | No | Breaking change |
| Adding required field | No | Breaking change |

### 18.2 Forward Compatibility

| Change Type | Compatible | Description |
|-------------|------------|-------------|
| Ignoring unknown fields | Yes | Callers must ignore unknown fields |
| Ignoring unknown enum values | Yes | Callers must handle unknown enum values |
| Ignoring unknown operations | Yes | Callers must handle unknown operations |
| Ignoring missing optional fields | Yes | Callers must handle missing optional fields |

### 18.3 Compatibility Rules

| Rule | Description |
|------|-------------|
| Clients must ignore unknown fields | Forward compatibility |
| Clients must handle unknown enum values | Forward compatibility |
| Server must not remove fields | Backward compatibility |
| Server must not change field types | Backward compatibility |
| New operations are additive | Backward compatibility |
| Deprecated operations remain for at least one MAJOR version | Migration support |

---

## 19. API Invariants

### 19.1 Request Invariants

| ID | Invariant |
|----|-----------|
| INV-RQ-1 | Every request MUST have a non-empty `requestId`. |
| INV-RQ-2 | Every request MUST have a valid `version` string. |
| INV-RQ-3 | Every request MUST have a valid `timestamp` in ISO 8601 format. |
| INV-RQ-4 | Every request MUST have a valid `AuthenticationContext`. |
| INV-RQ-5 | `requestId` MUST be unique within the scope of the caller. |
| INV-RQ-6 | `timeout` MUST be positive if specified. |
| INV-RQ-7 | `dryRun` defaults to `false` if not specified. |

### 19.2 Response Invariants

| ID | Invariant |
|----|-----------|
| INV-RS-1 | Every response MUST have a non-empty `requestId` matching the request. |
| INV-RS-2 | Every response MUST have a valid `status`. |
| INV-RS-3 | Every response MUST have a valid `timestamp` in ISO 8601 format. |
| INV-RS-4 | `duration` MUST be non-negative. |
| INV-RS-5 | `result` MUST be present if `status` is `success` or `partial`. |
| INV-RS-6 | `error` MUST be present if `status` is `error`. |
| INV-RS-7 | `result` and `error` MUST NOT both be present. |

### 19.3 Error Invariants

| ID | Invariant |
|----|-----------|
| INV-ER-1 | Every error MUST have a non-empty `code`. |
| INV-ER-2 | Every error MUST have a non-empty `message`. |
| INV-ER-3 | Every error MUST have a valid `category`. |
| INV-ER-4 | Every error MUST have a valid `severity`. |
| INV-ER-5 | `details` entries MUST have a non-empty `code` and `message`. |

### 19.4 Pagination Invariants

| ID | Invariant |
|----|-----------|
| INV-PG-1 | `page` MUST be positive (≥ 1). |
| INV-PG-2 | `pageSize` MUST be positive and ≤ 100. |
| INV-PG-3 | `totalItems` MUST be non-negative. |
| INV-PG-4 | `totalPages` MUST be ≥ 0. |
| INV-PG-5 | `hasNext` MUST be `true` if `page < totalPages`. |
| INV-PG-6 | `hasPrevious` MUST be `true` if `page > 1`. |
| INV-PG-7 | Cursor strings MUST be treated as opaque. |

### 19.5 Resource Invariants

| ID | Invariant |
|----|-----------|
| INV-RE-1 | All resource IDs MUST be non-empty strings. |
| INV-RE-2 | All resource IDs MUST be unique. |
| INV-RE-3 | Resource timestamps MUST be valid ISO 8601 strings. |
| INV-RE-4 | Resource metadata MUST NOT contain secrets or credentials. |
| INV-RE-5 | Resource data MUST be serializable to JSON. |

---

## 20. Summary

### 20.1 Document Inventory

| Section | Structures Defined |
|---------|-------------------|
| Request Model | 2 (APIRequest, RequestOptions) |
| Response Model | 2 (APIResponse, ResponseStatus) |
| Resource Identifiers | 6 (KO, Graph Node, Graph Edge, Engine, Domain, Search Index, Plugin) |
| Pagination Model | 2 (PaginationRequest, PaginationResponse) |
| Sorting/Filtering Model | 3 (SortSpec, FilterSpec, FilterOperator) |
| Error Model | 3 (APIError, ErrorDetail, ErrorCategory) |
| Authentication Context | 1 (AuthenticationContext) |
| Version Metadata | 1 (VersionInfo) |
| Knowledge Object Resources | 4 (KO Response, KO List, KO Metadata, Graph Info) |
| Graph Resources | 5 (Node, Edge, Traversal, Neighbor, Stats) |
| Search Resources | 4 (Request, Response, Suggest, Count) |
| Event Resources | 3 (Subscription Request, Subscription Response, Event Message) |
| Domain Resources | 4 (Descriptor, Operation Descriptor, Request, Response) |
| System Resources | 3 (Health, Platform Status, Capabilities) |

### 20.2 Invariant Count

| Category | Count |
|----------|-------|
| Request Invariants | 7 |
| Response Invariants | 7 |
| Error Invariants | 5 |
| Pagination Invariants | 7 |
| Resource Invariants | 5 |
| ID Invariants | 6 |
| **Total** | **37** |
