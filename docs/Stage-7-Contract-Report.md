# Public API Contract Report

**KnowledgeOS v1.0 Alpha — Contract Reference**

**Date:** 2026-07-27
**Version:** 1.0.0
**API Version:** v1

---

## Operations Inventory

### Summary

| Group | Operations | Kinds |
|-------|-----------|-------|
| Knowledge | 8 | query(5), mutation(2), command(1) |
| Graph | 7 | query(6), mutation(1) |
| Search | 4 | query(2), command(2) |
| Event | 5 | query(2), mutation(1), subscription(1), command(1) |
| Domain | 1 | query(1) |
| System | 2 | query(1), command(1) |
| **Total** | **27** | |

---

## Operation Contracts

### Knowledge Operations

| Operation ID | Kind | Idempotent | Request DTO | Response DTO | Permissions | Capabilities |
|-------------|------|-----------|-------------|-------------|-------------|-------------|
| `knowledge.create` | mutation | No | `CreateKnowledgeObjectRequest` | `KnowledgeObjectDTO` | `create:knowledge` | `knowledge.write` |
| `knowledge.get` | query | Yes | `UUID` | `KnowledgeObjectDTO` | `read:knowledge` | `knowledge.read` |
| `knowledge.update` | mutation | No | `UpdateKnowledgeObjectRequest` | `KnowledgeObjectDTO` | `update:knowledge` | `knowledge.write` |
| `knowledge.delete` | mutation | Yes | `UUID` | `void` | `delete:knowledge` | `knowledge.write` |
| `knowledge.list` | query | Yes | `KnowledgeObjectFilter` | `PaginatedResponse<KnowledgeObjectDTO>` | `read:knowledge` | `knowledge.read` |
| `knowledge.exists` | query | Yes | `UUID` | `boolean` | `read:knowledge` | `knowledge.read` |
| `knowledge.bulk_create` | command | No | `CreateKnowledgeObjectRequest[]` | `KnowledgeObjectDTO[]` | `create:knowledge` | `knowledge.write` |
| `knowledge.search_by_properties` | query | Yes | `KnowledgeObjectFilter` | `PaginatedResponse<KnowledgeObjectDTO>` | `read:knowledge` | `knowledge.read` |

### Graph Operations

| Operation ID | Kind | Idempotent | Request DTO | Response DTO | Permissions | Capabilities |
|-------------|------|-----------|-------------|-------------|-------------|-------------|
| `graph.get_node` | query | Yes | `UUID` | `NodeDTO` | `read:graph` | `graph.read` |
| `graph.add_node` | mutation | No | `AddNodeRequest` | `NodeDTO` | `create:graph` | `graph.write` |
| `graph.add_edge` | mutation | No | `AddEdgeRequest` | `EdgeDTO` | `create:graph` | `graph.write` |
| `graph.delete_node` | mutation | Yes | `UUID` | `void` | `delete:graph` | `graph.write` |
| `graph.traverse` | query | Yes | `TraversalRequest` | `TraversalResultDTO` | `read:graph` | `graph.read` |
| `graph.get_neighbors` | query | Yes | `TraversalRequest` | `TraversalResultDTO` | `read:graph` | `graph.read` |
| `graph.find_path` | query | Yes | `PathRequest` | `TraversalResultDTO` | `read:graph` | `graph.read` |

### Search Operations

| Operation ID | Kind | Idempotent | Request DTO | Response DTO | Permissions | Capabilities |
|-------------|------|-----------|-------------|-------------|-------------|-------------|
| `search.query` | query | Yes | `SearchRequest` | `SearchResponseDTO` | `read:search` | `search.read` |
| `search.suggest` | query | Yes | `SuggestRequest` | `SuggestionDTO[]` | `read:search` | `search.read` |
| `search.index_build` | command | Yes | `UUID` | `void` | `manage:search` | `search.manage` |
| `search.index_clear` | command | Yes | `UUID` | `void` | `manage:search` | `search.manage` |

### Event Operations

| Operation ID | Kind | Idempotent | Request DTO | Response DTO | Permissions | Capabilities |
|-------------|------|-----------|-------------|-------------|-------------|-------------|
| `event.emit` | mutation | No | `EventDTO` | `EventDTO` | `emit:event` | `event.emit` |
| `event.subscribe` | subscription | No | `SubscriptionRequest` | `SubscriptionDTO` | `subscribe:event` | `event.subscribe` |
| `event.unsubscribe` | command | Yes | `UUID` | `void` | `subscribe:event` | `event.subscribe` |
| `event.list_types` | query | Yes | — | `string[]` | `read:event` | `event.read` |
| `event.history` | query | Yes | `EventHistoryRequest` | `EventDTO[]` | `read:event` | `event.read` |

### Domain Operations

| Operation ID | Kind | Idempotent | Request DTO | Response DTO | Permissions | Capabilities |
|-------------|------|-----------|-------------|-------------|-------------|-------------|
| `domain.get` | query | Yes | `string` | `DomainDTO` | `read:domain` | `domain.read` |

### System Operations

| Operation ID | Kind | Idempotent | Request DTO | Response DTO | Permissions | Capabilities |
|-------------|------|-----------|-------------|-------------|-------------|-------------|
| `system.status` | query | Yes | — | `SystemStatusDTO` | — | — |
| `system.shutdown` | command | Yes | — | `void` | `admin:system` | `system.admin` |

---

## Error Catalog (29 Entries)

### By Category

| Category | Count | Codes |
|----------|-------|-------|
| Authentication | 3 | API-AUTH-001, 002, 003 |
| Authorization | 3 | API-AUTHZ-001, 002, 003 |
| Validation | 5 | API-VAL-001 through 005 |
| Not Found | 3 | API-NF-001, 002, 003 |
| Conflict | 3 | API-CF-001, 002, 003 |
| Rate Limit | 2 | API-RL-001, 002 |
| Timeout | 2 | API-TO-001, 002 |
| Internal | 3 | API-INT-001, 002, 003 |
| Transport | 2 | API-TR-001, 002 |
| Contract | 3 | API-CT-001, 002, 003 |

### Recovery & Retry Matrix

| Error Code | Recoverable | Retryable | Retry After |
|-----------|-------------|-----------|-------------|
| API-AUTH-001 | No | No | — |
| API-AUTH-002 | Yes | No | — |
| API-AUTH-003 | Yes | No | — |
| API-AUTHZ-001 | No | No | — |
| API-AUTHZ-002 | No | No | — |
| API-AUTHZ-003 | No | No | — |
| API-VAL-001..005 | Yes | No | — |
| API-NF-001..003 | No | No | — |
| API-CF-001 | Yes | No | — |
| API-CF-002 | Yes | No | — |
| API-CF-003 | No | No | — |
| API-RL-001 | Yes | Yes | 1s |
| API-RL-002 | Yes | Yes | 60s |
| API-TO-001 | Yes | Yes | 1s |
| API-TO-002 | Yes | Yes | 1s |
| API-INT-001 | No | Yes | 1s |
| API-INT-002 | Yes | Yes | 5s |
| API-INT-003 | Yes | Yes | 1s |
| API-TR-001 | No | No | — |
| API-TR-002 | No | No | — |
| API-CT-001 | No | No | — |
| API-CT-002 | Yes | No | — |
| API-CT-003 | Yes | No | — |

---

## Validation Layers

| Layer | Purpose | Error Prefix |
|-------|---------|-------------|
| Request | Validate request structure (requestId, timestamp, transport) | REQ- |
| Authentication | Validate credentials, token expiry | AUTH- |
| Authorization | Validate permissions match operation requirements | AUTHZ- |
| Parameter | Validate input fields against contract schema | PARAM- |
| Operation | Check deprecation, experimental, timeout | OP- |
| Response | Validate response structure | RESP- |
| Runtime | Dry-run mode, idempotency key consistency | RUNTIME- |

---

## Deprecation Status

| Operation | Deprecated | Since | Removed In | Replacement |
|-----------|-----------|-------|------------|-------------|
| (none) | — | — | — | — |

---

## Version Matrix

| Component | Version |
|-----------|---------|
| API Version | v1 |
| Operation Version | 1.0.0 |
| Error Catalog | 1.0.0 |
| Platform Version | 1.0.0 |

---

## Idempotency Matrix

| Operation | Idempotent | Reason |
|-----------|-----------|--------|
| knowledge.create | No | Creates new resource |
| knowledge.get | Yes | Read-only |
| knowledge.update | No | Modifies resource |
| knowledge.delete | Yes | Deleting non-existent is safe |
| knowledge.list | Yes | Read-only |
| knowledge.exists | Yes | Read-only |
| knowledge.bulk_create | No | Creates new resources |
| knowledge.search_by_properties | Yes | Read-only |
| graph.get_node | Yes | Read-only |
| graph.add_node | No | Creates new resource |
| graph.add_edge | No | Creates new resource |
| graph.delete_node | Yes | Deleting non-existent is safe |
| graph.traverse | Yes | Read-only |
| graph.get_neighbors | Yes | Read-only |
| graph.find_path | Yes | Read-only |
| search.query | Yes | Read-only |
| search.suggest | Yes | Read-only |
| search.index_build | Yes | Rebuilding is safe |
| search.index_clear | Yes | Clearing is safe |
| event.emit | No | Creates new event |
| event.subscribe | No | Creates subscription |
| event.unsubscribe | Yes | Unsubscribing non-existent is safe |
| event.list_types | Yes | Read-only |
| event.history | Yes | Read-only |
| domain.get | Yes | Read-only |
| system.status | Yes | Read-only |
| system.shutdown | Yes | Idempotent shutdown |
