# Document 11.4 — Public API Operations Specification

**Layer:** Public API  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** Public API operation contracts — endpoint definitions, request/response schemas, error contracts, and operation groups  
**Part of:** KnowledgeOS Architecture — Public API Layer  
**Depends On:** 11.1 (Public API Architecture), 11.2 (Public API Data Contracts), 11.3 (Public API Runtime)

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [Operation Principles](#2-operation-principles)
3. [Operation Groups](#3-operation-groups)
4. [Knowledge Operations](#4-knowledge-operations)
5. [Graph Operations](#5-graph-operations)
6. [Search Operations](#6-search-operations)
7. [Event Operations](#7-event-operations)
8. [Domain Operations](#8-domain-operations)
9. [System Operations](#9-system-operations)
10. [Operation Summary](#10-operation-summary)
11. [Error Contracts](#11-error-contracts)
12. [Authentication Requirements](#12-authentication-requirements)
13. [Pagination and Filtering](#13-pagination-and-filtering)
14. [Version Negotiation](#14-version-negotiation)
15. [Capability Discovery](#15-capability-discovery)
16. [Operation Invariants](#16-operation-invariants)

---

## 1. Purpose

This document defines the stable public operation contracts of the KnowledgeOS Public API. It specifies what operations the API exposes, their request and response schemas, error contracts, authentication requirements, and usage patterns. Operations are defined transport-neutrally and remain independent of runtime behavior (11.3) and data contracts (11.2).

---

## 2. Operation Principles

| ID | Principle | Description |
|----|-----------|-------------|
| OP-1 | Operations are Named | Every operation has a unique, stable name. |
| OP-2 | Operations are Typed | Every operation is either a Query or a Mutation. |
| OP-3 | Operations are Versioned | Every operation is scoped to an API version. |
| OP-4 | Operations are Authenticated | Every operation requires authentication. |
| OP-5 | Operations are Documented | Every operation has a description, input schema, and output schema. |
| OP-6 | Operations are Stable | Operation names and schemas do not change within a MINOR version. |
| OP-7 | Operations are Discoverable | Available operations can be queried at runtime. |
| OP-8 | Operations are Consistent | Similar operations across resource types follow the same patterns. |

### 2.1 Operation Types

| Type | Description | Mutates State |
|------|-------------|---------------|
| `Query` | Reads data without modification | No |
| `Mutation` | Creates, updates, or deletes data | Yes |

---

## 3. Operation Groups

| Group | Prefix | Operations | Description |
|-------|--------|------------|-------------|
| Knowledge | `knowledge.*` | 6 | CRUD operations on Knowledge Objects |
| Graph | `graph.*` | 6 | Graph traversal and mutation |
| Search | `search.*` | 3 | Full-text search and discovery |
| Event | `event.*` | 3 | Event subscriptions |
| Domain | `domain.*` | 2 | Domain operation execution |
| System | `system.*` | 4 | Platform introspection |
| **Total** | | **24** | |

---

## 4. Knowledge Operations

### 4.1 knowledge.create

| Property | Value |
|----------|-------|
| **Type** | Mutation |
| **Description** | Create a new Knowledge Object |
| **Input** | `KnowledgeCreateRequest` |
| **Output** | `KnowledgeObjectResponse` |
| **Auth** | `knowledge:create` |

**Request:**

```typescript
interface KnowledgeCreateRequest {
  type: string;
  domain: string;
  data: Record<string, unknown>;
  metadata?: {
    tags?: string[];
    author?: string;
    source?: string;
    confidence?: number;
  };
}
```

**Response:**

```typescript
// APIResponse<KnowledgeObjectResponse> — see 11.2 Section 11
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `VAL-002` | Invalid field value |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |
| `CONFLICT-001` | Resource already exists |
| `INT-001` | Internal error |

---

### 4.2 knowledge.get

| Property | Value |
|----------|-------|
| **Type** | Query |
| **Description** | Retrieve a Knowledge Object by ID |
| **Input** | `KnowledgeGetRequest` |
| **Output** | `KnowledgeObjectResponse` |
| **Auth** | `knowledge:read` |

**Request:**

```typescript
interface KnowledgeGetRequest {
  id: KnowledgeObjectID;
}
```

**Response:**

```typescript
// APIResponse<KnowledgeObjectResponse> — see 11.2 Section 11
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `NF-002` | Knowledge Object not found |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

### 4.3 knowledge.update

| Property | Value |
|----------|-------|
| **Type** | Mutation |
| **Description** | Update an existing Knowledge Object |
| **Input** | `KnowledgeUpdateRequest` |
| **Output** | `KnowledgeObjectResponse` |
| **Auth** | `knowledge:update` |

**Request:**

```typescript
interface KnowledgeUpdateRequest {
  id: KnowledgeObjectID;
  data?: Record<string, unknown>;
  metadata?: {
    tags?: string[];
    author?: string;
    source?: string;
    confidence?: number;
  };
  expectedVersion?: number;
}
```

**Response:**

```typescript
// APIResponse<KnowledgeObjectResponse> — see 11.2 Section 11
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `VAL-002` | Invalid field value |
| `NF-002` | Knowledge Object not found |
| `CONFLICT-002` | Version conflict |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

### 4.4 knowledge.delete

| Property | Value |
|----------|-------|
| **Type** | Mutation |
| **Description** | Delete a Knowledge Object |
| **Input** | `KnowledgeDeleteRequest` |
| **Output** | `KnowledgeDeleteResponse` |
| **Auth** | `knowledge:delete` |

**Request:**

```typescript
interface KnowledgeDeleteRequest {
  id: KnowledgeObjectID;
}
```

**Response:**

```typescript
interface KnowledgeDeleteResponse {
  id: KnowledgeObjectID;
  deleted: boolean;
}
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `NF-002` | Knowledge Object not found |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

### 4.5 knowledge.list

| Property | Value |
|----------|-------|
| **Type** | Query |
| **Description** | List Knowledge Objects with optional filtering, sorting, and pagination |
| **Input** | `KnowledgeListRequest` |
| **Output** | `KnowledgeObjectListResponse` |
| **Auth** | `knowledge:read` |

**Request:**

```typescript
interface KnowledgeListRequest {
  filters?: FilterSpec[];
  sort?: SortSpec[];
  pagination?: PaginationRequest;
}
```

**Response:**

```typescript
// APIResponse<KnowledgeObjectListResponse> — see 11.2 Section 11
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `VAL-002` | Invalid filter or sort field |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

### 4.6 knowledge.query

| Property | Value |
|----------|-------|
| **Type** | Query |
| **Description** | Query Knowledge Objects using graph-aware filtering |
| **Input** | `KnowledgeQueryRequest` |
| **Output** | `KnowledgeObjectListResponse` |
| **Auth** | `knowledge:read` |

**Request:**

```typescript
interface KnowledgeQueryRequest {
  filters?: FilterSpec[];
  graphFilters?: GraphFilterSpec[];
  sort?: SortSpec[];
  pagination?: PaginationRequest;
}

interface GraphFilterSpec {
  edgeType?: string;
  targetDomain?: string;
  minDepth?: number;
  maxDepth?: number;
}
```

**Response:**

```typescript
// APIResponse<KnowledgeObjectListResponse> — see 11.2 Section 11
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `VAL-002` | Invalid filter value |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

## 5. Graph Operations

### 5.1 graph.addNode

| Property | Value |
|----------|-------|
| **Type** | Mutation |
| **Description** | Add a node to the Knowledge Graph |
| **Input** | `GraphAddNodeRequest` |
| **Output** | `GraphNodeResponse` |
| **Auth** | `graph:write` |

**Request:**

```typescript
interface GraphAddNodeRequest {
  type: string;
  domain: string;
  data: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}
```

**Response:**

```typescript
// APIResponse<GraphNodeResponse> — see 11.2 Section 12
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `VAL-002` | Invalid field value |
| `CONFLICT-001` | Node already exists |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

### 5.2 graph.getNode

| Property | Value |
|----------|-------|
| **Type** | Query |
| **Description** | Retrieve a graph node by ID |
| **Input** | `GraphGetNodeRequest` |
| **Output** | `GraphNodeResponse` |
| **Auth** | `graph:read` |

**Request:**

```typescript
interface GraphGetNodeRequest {
  nodeId: GraphNodeID;
}
```

**Response:**

```typescript
// APIResponse<GraphNodeResponse> — see 11.2 Section 12
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `NF-002` | Node not found |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

### 5.3 graph.addEdge

| Property | Value |
|----------|-------|
| **Type** | Mutation |
| **Description** | Add an edge between two nodes |
| **Input** | `GraphAddEdgeRequest` |
| **Output** | `GraphEdgeResponse` |
| **Auth** | `graph:write` |

**Request:**

```typescript
interface GraphAddEdgeRequest {
  sourceId: GraphNodeID;
  targetId: GraphNodeID;
  type: string;
  weight?: number;
  metadata?: Record<string, unknown>;
}
```

**Response:**

```typescript
// APIResponse<GraphEdgeResponse> — see 11.2 Section 12
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `VAL-002` | Invalid field value |
| `NF-002` | Source or target node not found |
| `CONFLICT-003` | Edge already exists |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

### 5.4 graph.traverse

| Property | Value |
|----------|-------|
| **Type** | Query |
| **Description** | Traverse the graph from a root node |
| **Input** | `GraphTraverseRequest` |
| **Output** | `GraphTraversalResponse` |
| **Auth** | `graph:read` |

**Request:**

```typescript
interface GraphTraverseRequest {
  rootId: GraphNodeID;
  depth?: number;
  edgeTypes?: string[];
  direction?: "outgoing" | "incoming" | "both";
  maxNodes?: number;
}
```

**Response:**

```typescript
// APIResponse<GraphTraversalResponse> — see 11.2 Section 12
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `NF-002` | Root node not found |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

### 5.5 graph.getNeighbors

| Property | Value |
|----------|-------|
| **Type** | Query |
| **Description** | Get direct neighbors of a node |
| **Input** | `GraphGetNeighborsRequest` |
| **Output** | `GraphNeighborResponse` |
| **Auth** | `graph:read` |

**Request:**

```typescript
interface GraphGetNeighborsRequest {
  nodeId: GraphNodeID;
  direction?: "outgoing" | "incoming" | "both";
  edgeTypes?: string[];
  pagination?: PaginationRequest;
}
```

**Response:**

```typescript
// APIResponse<GraphNeighborResponse> — see 11.2 Section 12
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `NF-002` | Node not found |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

### 5.6 graph.getStats

| Property | Value |
|----------|-------|
| **Type** | Query |
| **Description** | Get graph statistics |
| **Input** | `GraphGetStatsRequest` |
| **Output** | `GraphStatsResponse` |
| **Auth** | `graph:read` |

**Request:**

```typescript
interface GraphGetStatsRequest {}
```

**Response:**

```typescript
// APIResponse<GraphStatsResponse> — see 11.2 Section 12
```

**Errors:**

| Code | Description |
|------|-------------|
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

## 6. Search Operations

### 6.1 search.search

| Property | Value |
|----------|-------|
| **Type** | Query |
| **Description** | Full-text search across Knowledge Objects |
| **Input** | `SearchRequest` |
| **Output** | `SearchResponse` |
| **Auth** | `search:read` |

**Request:**

```typescript
// SearchRequest — see 11.2 Section 13
```

**Response:**

```typescript
// APIResponse<SearchResponse> — see 11.2 Section 13
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `VAL-003` | Invalid search query |
| `NF-004` | Search index not found |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

### 6.2 search.suggest

| Property | Value |
|----------|-------|
| **Type** | Query |
| **Description** | Get search suggestions for a partial query |
| **Input** | `SearchSuggestRequest` |
| **Output** | `SearchSuggestResponse` |
| **Auth** | `search:read` |

**Request:**

```typescript
interface SearchSuggestRequest {
  query: string;
  indexId?: SearchIndexID;
  maxSuggestions?: number;
}
```

**Response:**

```typescript
// APIResponse<SearchSuggestResponse> — see 11.2 Section 13
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `VAL-003` | Invalid search query |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

### 6.3 search.count

| Property | Value |
|----------|-------|
| **Type** | Query |
| **Description** | Count matching results for a search query |
| **Input** | `SearchCountRequest` |
| **Output** | `SearchCountResponse` |
| **Auth** | `search:read` |

**Request:**

```typescript
interface SearchCountRequest {
  query: string;
  indexId?: SearchIndexID;
  filters?: FilterSpec[];
}
```

**Response:**

```typescript
// APIResponse<SearchCountResponse> — see 11.2 Section 13
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `VAL-003` | Invalid search query |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

## 7. Event Operations

### 7.1 event.subscribe

| Property | Value |
|----------|-------|
| **Type** | Mutation |
| **Description** | Subscribe to platform events |
| **Input** | `EventSubscriptionRequest` |
| **Output** | `EventSubscriptionResponse` |
| **Auth** | `event:subscribe` |

**Request:**

```typescript
// EventSubscriptionRequest — see 11.2 Section 14
```

**Response:**

```typescript
// APIResponse<EventSubscriptionResponse> — see 11.2 Section 14
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `VAL-004` | Invalid event type |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |
| `RL-001` | Rate limit exceeded |

---

### 7.2 event.unsubscribe

| Property | Value |
|----------|-------|
| **Type** | Mutation |
| **Description** | Cancel an event subscription |
| **Input** | `EventUnsubscribeRequest` |
| **Output** | `EventUnsubscribeResponse` |
| **Auth** | `event:subscribe` |

**Request:**

```typescript
interface EventUnsubscribeRequest {
  subscriptionId: string;
}
```

**Response:**

```typescript
interface EventUnsubscribeResponse {
  subscriptionId: string;
  cancelled: boolean;
}
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `NF-005` | Subscription not found |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

### 7.3 event.publish

| Property | Value |
|----------|-------|
| **Type** | Mutation |
| **Description** | Publish a custom event |
| **Input** | `EventPublishRequest` |
| **Output** | `EventPublishResponse` |
| **Auth** | `event:publish` |

**Request:**

```typescript
interface EventPublishRequest {
  eventType: string;
  data: Record<string, unknown>;
  metadata?: Record<string, string>;
}
```

**Response:**

```typescript
interface EventPublishResponse {
  eventId: string;
  published: boolean;
  subscriberCount: number;
}
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `VAL-004` | Invalid event type |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

## 8. Domain Operations

### 8.1 domain.list

| Property | Value |
|----------|-------|
| **Type** | Query |
| **Description** | List all registered domains |
| **Input** | `DomainListRequest` |
| **Output** | `DomainListResponse` |
| **Auth** | `domain:read` |

**Request:**

```typescript
interface DomainListRequest {}
```

**Response:**

```typescript
interface DomainListResponse {
  items: DomainDescriptor[];
  total: number;
}
```

**Errors:**

| Code | Description |
|------|-------------|
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

### 8.2 domain.execute

| Property | Value |
|----------|-------|
| **Type** | Mutation |
| **Description** | Execute a domain-specific operation |
| **Input** | `DomainOperationRequest` |
| **Output** | `DomainOperationResponse` |
| **Auth** | `domain:execute` |

**Request:**

```typescript
// DomainOperationRequest — see 11.2 Section 15
```

**Response:**

```typescript
// APIResponse<DomainOperationResponse> — see 11.2 Section 15
```

**Errors:**

| Code | Description |
|------|-------------|
| `VAL-001` | Invalid request structure |
| `VAL-005` | Invalid domain operation input |
| `NF-003` | Domain not found |
| `INT-002` | Domain execution error |
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

## 9. System Operations

### 9.1 system.health

| Property | Value |
|----------|-------|
| **Type** | Query |
| **Description** | Get platform health status |
| **Input** | `SystemHealthRequest` |
| **Output** | `HealthResponse` |
| **Auth** | `system:read` |

**Request:**

```typescript
interface SystemHealthRequest {}
```

**Response:**

```typescript
// APIResponse<HealthResponse> — see 11.2 Section 16
```

**Errors:**

| Code | Description |
|------|-------------|
| `AUTH-001` | Authentication required |

---

### 9.2 system.status

| Property | Value |
|----------|-------|
| **Type** | Query |
| **Description** | Get detailed platform status |
| **Input** | `SystemStatusRequest` |
| **Output** | `PlatformStatusResponse` |
| **Auth** | `system:read` |

**Request:**

```typescript
interface SystemStatusRequest {}
```

**Response:**

```typescript
// APIResponse<PlatformStatusResponse> — see 11.2 Section 16
```

**Errors:**

| Code | Description |
|------|-------------|
| `AUTH-001` | Authentication required |
| `AUTHZ-001` | Permission denied |

---

### 9.3 system.capabilities

| Property | Value |
|----------|-------|
| **Type** | Query |
| **Description** | Get platform capabilities |
| **Input** | `SystemCapabilitiesRequest` |
| **Output** | `CapabilitiesResponse` |
| **Auth** | `system:read` |

**Request:**

```typescript
interface SystemCapabilitiesRequest {}
```

**Response:**

```typescript
// APIResponse<CapabilitiesResponse> — see 11.2 Section 16
```

**Errors:**

| Code | Description |
|------|-------------|
| `AUTH-001` | Authentication required |

---

### 9.4 system.version

| Property | Value |
|----------|-------|
| **Type** | Query |
| **Description** | Get API and platform version information |
| **Input** | `SystemVersionRequest` |
| **Output** | `VersionInfo` |
| **Auth** | None (public endpoint) |

**Request:**

```typescript
interface SystemVersionRequest {}
```

**Response:**

```typescript
// APIResponse<VersionInfo> — see 11.2 Section 10
```

**Errors:**

| Code | Description |
|------|-------------|
| `INT-001` | Internal error |

---

## 10. Operation Summary

| Group | Operation | Type | Auth Required |
|-------|-----------|------|---------------|
| Knowledge | knowledge.create | Mutation | Yes |
| Knowledge | knowledge.get | Query | Yes |
| Knowledge | knowledge.update | Mutation | Yes |
| Knowledge | knowledge.delete | Mutation | Yes |
| Knowledge | knowledge.list | Query | Yes |
| Knowledge | knowledge.query | Query | Yes |
| Graph | graph.addNode | Mutation | Yes |
| Graph | graph.getNode | Query | Yes |
| Graph | graph.addEdge | Mutation | Yes |
| Graph | graph.traverse | Query | Yes |
| Graph | graph.getNeighbors | Query | Yes |
| Graph | graph.getStats | Query | Yes |
| Search | search.search | Query | Yes |
| Search | search.suggest | Query | Yes |
| Search | search.count | Query | Yes |
| Event | event.subscribe | Mutation | Yes |
| Event | event.unsubscribe | Mutation | Yes |
| Event | event.publish | Mutation | Yes |
| Domain | domain.list | Query | Yes |
| Domain | domain.execute | Mutation | Yes |
| System | system.health | Query | Yes |
| System | system.status | Query | Yes |
| System | system.capabilities | Query | Yes |
| System | system.version | Query | No |

### 10.1 Operation Counts

| Category | Count |
|----------|-------|
| Total Operations | 24 |
| Queries | 14 |
| Mutations | 10 |
| Public (no auth) | 1 |
| Authenticated | 23 |

---

## 11. Error Contracts

### 11.1 Standard Error Responses

Every operation returns errors using the `APIError` structure defined in 11.2 Section 8.

### 11.2 Error Code Assignment

| Code Prefix | Category | Operations Using |
|-------------|----------|------------------|
| `VAL-*` | Validation | All operations |
| `AUTH-*` | Authentication | All authenticated operations |
| `AUTHZ-*` | Authorization | All authenticated operations |
| `NF-*` | Not Found | get, query, traverse, getNeighbors operations |
| `CONFLICT-*` | Conflict | create, addNode, addEdge, update operations |
| `RL-*` | Rate Limit | All operations |
| `INT-*` | Internal | All operations |
| `NI-*` | Not Implemented | All operations |
| `TR-*` | Transport | All operations |

---

## 12. Authentication Requirements

### 12.1 Permission Matrix

| Operation | Required Permission |
|-----------|-------------------|
| knowledge.create | `knowledge:create` |
| knowledge.get | `knowledge:read` |
| knowledge.update | `knowledge:update` |
| knowledge.delete | `knowledge:delete` |
| knowledge.list | `knowledge:read` |
| knowledge.query | `knowledge:read` |
| graph.addNode | `graph:write` |
| graph.getNode | `graph:read` |
| graph.addEdge | `graph:write` |
| graph.traverse | `graph:read` |
| graph.getNeighbors | `graph:read` |
| graph.getStats | `graph:read` |
| search.search | `search:read` |
| search.suggest | `search:read` |
| search.count | `search:read` |
| event.subscribe | `event:subscribe` |
| event.unsubscribe | `event:subscribe` |
| event.publish | `event:publish` |
| domain.list | `domain:read` |
| domain.execute | `domain:execute` |
| system.health | `system:read` |
| system.status | `system:read` |
| system.capabilities | `system:read` |
| system.version | None |

### 12.2 Permission Groups

| Group | Permissions |
|-------|-------------|
| Knowledge Read | `knowledge:read` |
| Knowledge Write | `knowledge:create`, `knowledge:update`, `knowledge:delete` |
| Graph Read | `graph:read` |
| Graph Write | `graph:write` |
| Search Read | `search:read` |
| Event | `event:subscribe`, `event:publish` |
| Domain | `domain:read`, `domain:execute` |
| System | `system:read` |

---

## 13. Pagination and Filtering

### 13.1 Operations Supporting Pagination

| Operation | Pagination Support |
|-----------|-------------------|
| knowledge.list | Yes (offset + cursor) |
| knowledge.query | Yes (offset + cursor) |
| graph.getNeighbors | Yes (offset + cursor) |
| search.search | Yes (offset + cursor) |

### 13.2 Operations Supporting Sorting

| Operation | Sort Support |
|-----------|-------------|
| knowledge.list | Yes |
| knowledge.query | Yes |
| search.search | Yes |

### 13.3 Operations Supporting Filtering

| Operation | Filter Support |
|-----------|---------------|
| knowledge.list | Yes (field filters) |
| knowledge.query | Yes (field + graph filters) |
| search.search | Yes (field filters) |
| search.count | Yes (field filters) |

---

## 14. Version Negotiation

### 14.1 Version Header

| Header | Direction | Description |
|--------|-----------|-------------|
| `X-API-Version` | Request | Desired API version |
| `X-API-Version` | Response | API version used |

### 14.2 Version Rules

| Rule | Description |
|------|-------------|
| Callers specify desired version in request | Via header or parameter |
| Server uses requested version if supported | Falls back to latest supported |
| Server returns actual version used | In response header |
| Unsupported versions return error | NI-001: Version not supported |
| Default version is latest stable | If no version specified |

---

## 15. Capability Discovery

### 15.1 Discovery Endpoint

```typescript
system.capabilities → CapabilitiesResponse
```

### 15.2 Discovery Information

| Information | Source |
|-------------|--------|
| Supported API versions | `system.version` |
| Available transports | `system.capabilities` |
| Enabled subsystems | `system.capabilities` |
| Registered domains | `domain.list` |
| Domain operations | `domain.list` → operations |
| Available event types | Event type registry |

### 15.3 Discovery Rules

| Rule | Description |
|------|-------------|
| Capabilities are discoverable at runtime | Via `system.capabilities` |
| Domain operations are discoverable | Via `domain.list` |
| API version is discoverable | Via `system.version` |
| Capabilities may change at runtime | Plugins may register/unregister |

---

## 16. Operation Invariants

### 16.1 Operation Definition Invariants

| ID | Invariant |
|----|-----------|
| INV-OP-1 | Every operation MUST have a unique name. |
| INV-OP-2 | Every operation MUST be either Query or Mutation. |
| INV-OP-3 | Every operation MUST have an input schema. |
| INV-OP-4 | Every operation MUST have an output schema. |
| INV-OP-5 | Every operation MUST specify authentication requirements. |
| INV-OP-6 | Operation names MUST NOT change within a MINOR version. |
| INV-OP-7 | Operation schemas MUST NOT change incompatibly within a MINOR version. |

### 16.2 Request/Response Invariants

| ID | Invariant |
|----|-----------|
| INV-OR-1 | Every request MUST be validated against the operation's input schema. |
| INV-OR-2 | Every response MUST follow the operation's output schema. |
| INV-OR-3 | Error responses MUST use the APIError structure. |
| INV-OR-4 | Success responses MUST include the result field. |
| INV-OR-5 | Mutation operations MUST NOT return stale data. |

### 16.3 Pagination Invariants

| ID | Invariant |
|----|-----------|
| INV-OP-PA-1 | Paginated operations MUST return PaginationResponse. |
| INV-OP-PA-2 | Default page size MUST be 20 if not specified. |
| INV-OP-PA-3 | Maximum page size MUST be 100. |
| INV-OP-PA-4 | Cursor strings MUST be treated as opaque. |
