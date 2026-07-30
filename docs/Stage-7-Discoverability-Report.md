# API Discoverability Report

**KnowledgeOS v1.0 Alpha — Platform Discoverability**

**Date:** 2026-07-27
**Status:** ✅ Self-Describing

---

## Platform Description (via `api.describe()`)

### Operation Inventory

| Metric | Value |
|--------|-------|
| Total Operations | 27 |
| Operation Groups | 6 |
| Operation Kinds | 6 (query, mutation, command, event, subscription, streaming) |

### Group Distribution

| Group | Count | Percentage |
|-------|-------|-----------|
| Knowledge | 8 | 29.6% |
| Graph | 7 | 25.9% |
| Event | 5 | 18.5% |
| Search | 4 | 14.8% |
| System | 2 | 7.4% |
| Domain | 1 | 3.7% |

### Operation Kind Distribution

| Kind | Count | Operations |
|------|-------|-----------|
| query | 16 | knowledge.get, list, exists, search_by_properties; graph.get_node, traverse, get_neighbors, find_path; search.query, suggest; event.list_types, history; domain.get; system.status |
| mutation | 5 | knowledge.create, update; graph.add_node, add_edge; event.emit |
| command | 5 | knowledge.bulk_create; graph.delete_node; search.index_build, index_clear; event.unsubscribe; system.shutdown |
| subscription | 1 | event.subscribe |
| streaming | 0 | (planned for future) |

---

## Permissions Inventory

| Action | Resource | Operations |
|--------|----------|-----------|
| create | knowledge | knowledge.create, knowledge.bulk_create |
| read | knowledge | knowledge.get, list, exists, search_by_properties |
| update | knowledge | knowledge.update |
| delete | knowledge | knowledge.delete |
| read | graph | graph.get_node, traverse, get_neighbors, find_path |
| create | graph | graph.add_node, add_edge |
| delete | graph | graph.delete_node |
| read | search | search.query, search.suggest |
| manage | search | search.index_build, index_clear |
| emit | event | event.emit |
| subscribe | event | event.subscribe, event.unsubscribe |
| read | event | event.list_types, event.history |
| read | domain | domain.get |
| admin | system | system.shutdown |

---

## Capabilities Inventory

| Capability | Category | Required By |
|-----------|----------|-------------|
| knowledge.read | knowledge | 5 operations |
| knowledge.write | knowledge | 3 operations |
| graph.read | graph | 4 operations |
| graph.write | graph | 3 operations |
| search.read | search | 2 operations |
| search.manage | search | 2 operations |
| event.emit | event | 1 operation |
| event.subscribe | event | 2 operations |
| event.read | event | 2 operations |
| domain.read | domain | 1 operation |
| system.admin | system | 1 operation |

---

## DTO Inventory

| DTO | Fields | Used By |
|-----|--------|---------|
| KnowledgeObjectDTO | id, type, labels, properties, version, createdAt, updatedAt, createdBy, graphId | knowledge operations |
| CreateKnowledgeObjectRequest | type, labels, properties, graphId | knowledge.create, bulk_create |
| UpdateKnowledgeObjectRequest | id, properties, version | knowledge.update |
| KnowledgeObjectFilter | type, labels, properties, graphId, dates | knowledge.list, search_by_properties |
| GraphDTO | id, name, description, nodeCount, edgeCount, createdAt, updatedAt, metadata | — |
| NodeDTO | id, labels, properties, graphId, degree | graph operations |
| EdgeDTO | id, sourceId, targetId, label, properties, graphId | graph operations |
| TraversalRequest | startNodeId, direction, maxDepth, edgeLabels, nodeLabels, maxResults | graph.traverse, get_neighbors, find_path |
| TraversalResultDTO | nodes, edges, paths, totalTraversed | graph operations |
| SearchRequest | query, fields, filters, options, graphId | search.query |
| SearchFilterDTO | labels, properties, entityType | search |
| SearchOptionsDTO | fuzzy, fuzzyDistance, phrase, operator, maxResults, offset, orderBy, orderDirection, includeHighlights | search |
| SearchResultDTO | entityId, entityType, score, matchedFields, highlights, properties, labels | search.query |
| SearchResponseDTO | results, totalMatches, queryTimeMs, truncated | search.query |
| EventDTO | id, type, source, data, timestamp, metadata | event operations |
| SystemStatusDTO | version, state, uptime, services, events | system.status |

---

## Error Inventory

| Category | Count | Codes |
|----------|-------|-------|
| Authentication | 3 | API-AUTH-001..003 |
| Authorization | 3 | API-AUTHZ-001..003 |
| Validation | 5 | API-VAL-001..005 |
| Not Found | 3 | API-NF-001..003 |
| Conflict | 3 | API-CF-001..003 |
| Rate Limit | 2 | API-RL-001..002 |
| Timeout | 2 | API-TO-001..002 |
| Internal | 3 | API-INT-001..003 |
| Transport | 2 | API-TR-001..002 |
| Contract | 3 | API-CT-001..003 |
| **Total** | **29** | |

---

## Validation Profiles

| Layer | Rules | Purpose |
|-------|-------|---------|
| Request | 5 | Structure validation |
| Authentication | 4 | Credential validation |
| Authorization | 2 | Permission validation |
| Parameter | 6 | Input field validation |
| Operation | 3 | Operation state validation |
| Response | 3 | Output validation |
| Runtime | 2 | Runtime constraint validation |
| **Total** | **25** | |

---

## Version Matrix

| Component | Version |
|-----------|---------|
| Platform | 1.0.0 |
| API | v1 |
| Operations | 1.0.0 |
| Error Catalog | 1.0.0 |

---

## Transport Independence Verification

| Transport | Supported | Adapter | Notes |
|-----------|-----------|---------|-------|
| REST | ✅ | RestTransportAdapter | Standard REST/JSON |
| GraphQL | ✅ | GraphQLTransportAdapter | GraphQL |
| gRPC | ⏳ | Registry slot ready | Not yet implemented |
| CLI | ⏳ | Planned for v1.1 | — |
| SDK | ⏳ | Planned for Stage 8 | — |
| Internal | ✅ | Direct invocation | No adapter needed |

**Adding a new transport requires only implementing `TransportAdapter` — no changes to operations, contracts, or validation.**

---

## Conclusion

The Public API is fully self-describing. `api.describe()` returns a complete platform model including all 27 operations, 29 errors, 14 permissions, 11 capabilities, 16 DTOs, 7 validation layers, and transport support. This enables:

- **SDK generation** from operation descriptors and DTO schemas
- **CLI generation** from operation metadata and permissions
- **Documentation generation** from error catalog and operation descriptions
- **Runtime discovery** via `api.describe()` or `GET /operations`
