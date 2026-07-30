/**
 * KnowledgeOS Public API — Operation Definitions
 *
 * 27 KnowledgeOperation definitions across 6 groups.
 * Each operation is self-contained, versioned, documentable, discoverable,
 * and independently testable.
 *
 * @see specs/Public-API-Operations-Specification.md
 */

import type { OperationDescriptor } from "./metadata.js";
import { createOperationDescriptor, createPermissionDescriptor } from "./metadata.js";

// ─── Knowledge Operations (8) ────────────────────────────────

export const KNOWLEDGE_CREATE: OperationDescriptor = createOperationDescriptor({
  id: "knowledge.create",
  name: "Create Knowledge Object",
  description: "Create a new knowledge object in the graph",
  category: "knowledge",
  kind: "mutation",
  version: "1.0.0",
  requestType: "CreateKnowledgeObjectRequest",
  responseType: "KnowledgeObjectDTO",
  permissions: [createPermissionDescriptor("create", "knowledge")],
  capabilities: [{ name: "knowledge.write", category: "knowledge", required: true }],
  timeout: 10000,
  idempotent: false,
  tags: ["knowledge", "create", "mutation"],
});

export const KNOWLEDGE_GET: OperationDescriptor = createOperationDescriptor({
  id: "knowledge.get",
  name: "Get Knowledge Object",
  description: "Retrieve a knowledge object by ID",
  category: "knowledge",
  kind: "query",
  version: "1.0.0",
  requestType: "UUID",
  responseType: "KnowledgeObjectDTO",
  permissions: [createPermissionDescriptor("read", "knowledge")],
  capabilities: [{ name: "knowledge.read", category: "knowledge", required: true }],
  timeout: 5000,
  idempotent: true,
  tags: ["knowledge", "read", "query"],
});

export const KNOWLEDGE_UPDATE: OperationDescriptor = createOperationDescriptor({
  id: "knowledge.update",
  name: "Update Knowledge Object",
  description: "Update an existing knowledge object",
  category: "knowledge",
  kind: "mutation",
  version: "1.0.0",
  requestType: "UpdateKnowledgeObjectRequest",
  responseType: "KnowledgeObjectDTO",
  permissions: [createPermissionDescriptor("update", "knowledge")],
  capabilities: [{ name: "knowledge.write", category: "knowledge", required: true }],
  timeout: 10000,
  idempotent: false,
  tags: ["knowledge", "update", "mutation"],
});

export const KNOWLEDGE_DELETE: OperationDescriptor = createOperationDescriptor({
  id: "knowledge.delete",
  name: "Delete Knowledge Object",
  description: "Delete a knowledge object and its cascade edges",
  category: "knowledge",
  kind: "mutation",
  version: "1.0.0",
  requestType: "UUID",
  responseType: "void",
  permissions: [createPermissionDescriptor("delete", "knowledge")],
  capabilities: [{ name: "knowledge.write", category: "knowledge", required: true }],
  timeout: 10000,
  idempotent: true,
  tags: ["knowledge", "delete", "mutation"],
});

export const KNOWLEDGE_LIST: OperationDescriptor = createOperationDescriptor({
  id: "knowledge.list",
  name: "List Knowledge Objects",
  description: "List knowledge objects with optional filters and pagination",
  category: "knowledge",
  kind: "query",
  version: "1.0.0",
  requestType: "KnowledgeObjectFilter",
  responseType: "PaginatedResponse<KnowledgeObjectDTO>",
  permissions: [createPermissionDescriptor("read", "knowledge")],
  capabilities: [{ name: "knowledge.read", category: "knowledge", required: true }],
  timeout: 10000,
  idempotent: true,
  tags: ["knowledge", "list", "query", "pagination"],
});

export const KNOWLEDGE_EXISTS: OperationDescriptor = createOperationDescriptor({
  id: "knowledge.exists",
  name: "Check Knowledge Object Exists",
  description: "Check if a knowledge object exists by ID",
  category: "knowledge",
  kind: "query",
  version: "1.0.0",
  requestType: "UUID",
  responseType: "boolean",
  permissions: [createPermissionDescriptor("read", "knowledge")],
  capabilities: [{ name: "knowledge.read", category: "knowledge", required: true }],
  timeout: 5000,
  idempotent: true,
  tags: ["knowledge", "exists", "query"],
});

export const KNOWLEDGE_BULK_CREATE: OperationDescriptor = createOperationDescriptor({
  id: "knowledge.bulk_create",
  name: "Bulk Create Knowledge Objects",
  description: "Create multiple knowledge objects in a single transaction",
  category: "knowledge",
  kind: "command",
  version: "1.0.0",
  requestType: "CreateKnowledgeObjectRequest[]",
  responseType: "KnowledgeObjectDTO[]",
  permissions: [createPermissionDescriptor("create", "knowledge")],
  capabilities: [{ name: "knowledge.write", category: "knowledge", required: true }],
  timeout: 30000,
  idempotent: false,
  tags: ["knowledge", "bulk", "create", "command"],
});

export const KNOWLEDGE_SEARCH_BY_PROPERTIES: OperationDescriptor = createOperationDescriptor({
  id: "knowledge.search_by_properties",
  name: "Search Knowledge by Properties",
  description: "Search knowledge objects by property values",
  category: "knowledge",
  kind: "query",
  version: "1.0.0",
  requestType: "KnowledgeObjectFilter",
  responseType: "PaginatedResponse<KnowledgeObjectDTO>",
  permissions: [createPermissionDescriptor("read", "knowledge")],
  capabilities: [{ name: "knowledge.read", category: "knowledge", required: true }],
  timeout: 10000,
  idempotent: true,
  tags: ["knowledge", "search", "query"],
});

// ─── Graph Operations (7) ────────────────────────────────────

export const GRAPH_GET_NODE: OperationDescriptor = createOperationDescriptor({
  id: "graph.get_node",
  name: "Get Graph Node",
  description: "Retrieve a node from the knowledge graph by ID",
  category: "graph",
  kind: "query",
  version: "1.0.0",
  requestType: "UUID",
  responseType: "NodeDTO",
  permissions: [createPermissionDescriptor("read", "graph")],
  capabilities: [{ name: "graph.read", category: "graph", required: true }],
  timeout: 5000,
  idempotent: true,
  tags: ["graph", "node", "read", "query"],
});

export const GRAPH_ADD_NODE: OperationDescriptor = createOperationDescriptor({
  id: "graph.add_node",
  name: "Add Graph Node",
  description: "Add a new node to the knowledge graph",
  category: "graph",
  kind: "mutation",
  version: "1.0.0",
  requestType: "AddNodeRequest",
  responseType: "NodeDTO",
  permissions: [createPermissionDescriptor("create", "graph")],
  capabilities: [{ name: "graph.write", category: "graph", required: true }],
  timeout: 10000,
  idempotent: false,
  tags: ["graph", "node", "create", "mutation"],
});

export const GRAPH_ADD_EDGE: OperationDescriptor = createOperationDescriptor({
  id: "graph.add_edge",
  name: "Add Graph Edge",
  description: "Add a new edge between two nodes in the knowledge graph",
  category: "graph",
  kind: "mutation",
  version: "1.0.0",
  requestType: "AddEdgeRequest",
  responseType: "EdgeDTO",
  permissions: [createPermissionDescriptor("create", "graph")],
  capabilities: [{ name: "graph.write", category: "graph", required: true }],
  timeout: 10000,
  idempotent: false,
  tags: ["graph", "edge", "create", "mutation"],
});

export const GRAPH_DELETE_NODE: OperationDescriptor = createOperationDescriptor({
  id: "graph.delete_node",
  name: "Delete Graph Node",
  description: "Delete a node from the knowledge graph (cascades to edges)",
  category: "graph",
  kind: "mutation",
  version: "1.0.0",
  requestType: "UUID",
  responseType: "void",
  permissions: [createPermissionDescriptor("delete", "graph")],
  capabilities: [{ name: "graph.write", category: "graph", required: true }],
  timeout: 10000,
  idempotent: true,
  tags: ["graph", "node", "delete", "mutation"],
});

export const GRAPH_TRAVERSE: OperationDescriptor = createOperationDescriptor({
  id: "graph.traverse",
  name: "Traverse Graph",
  description: "Traverse the knowledge graph from a starting node",
  category: "graph",
  kind: "query",
  version: "1.0.0",
  requestType: "TraversalRequest",
  responseType: "TraversalResultDTO",
  permissions: [createPermissionDescriptor("read", "graph")],
  capabilities: [{ name: "graph.read", category: "graph", required: true }],
  timeout: 15000,
  idempotent: true,
  tags: ["graph", "traverse", "query"],
});

export const GRAPH_GET_NEIGHBORS: OperationDescriptor = createOperationDescriptor({
  id: "graph.get_neighbors",
  name: "Get Node Neighbors",
  description: "Get the direct neighbors of a node in the graph",
  category: "graph",
  kind: "query",
  version: "1.0.0",
  requestType: "TraversalRequest",
  responseType: "TraversalResultDTO",
  permissions: [createPermissionDescriptor("read", "graph")],
  capabilities: [{ name: "graph.read", category: "graph", required: true }],
  timeout: 10000,
  idempotent: true,
  tags: ["graph", "neighbors", "query"],
});

export const GRAPH_FIND_PATH: OperationDescriptor = createOperationDescriptor({
  id: "graph.find_path",
  name: "Find Path",
  description: "Find a path between two nodes in the knowledge graph",
  category: "graph",
  kind: "query",
  version: "1.0.0",
  requestType: "PathRequest",
  responseType: "TraversalResultDTO",
  permissions: [createPermissionDescriptor("read", "graph")],
  capabilities: [{ name: "graph.read", category: "graph", required: true }],
  timeout: 15000,
  idempotent: true,
  tags: ["graph", "path", "query"],
});

// ─── Search Operations (4) ───────────────────────────────────

export const SEARCH_QUERY: OperationDescriptor = createOperationDescriptor({
  id: "search.query",
  name: "Execute Search Query",
  description: "Execute a full-text search query against the search index",
  category: "search",
  kind: "query",
  version: "1.0.0",
  requestType: "SearchRequest",
  responseType: "SearchResponseDTO",
  permissions: [createPermissionDescriptor("read", "search")],
  capabilities: [{ name: "search.read", category: "search", required: true }],
  timeout: 10000,
  idempotent: true,
  tags: ["search", "query", "fulltext"],
});

export const SEARCH_SUGGEST: OperationDescriptor = createOperationDescriptor({
  id: "search.suggest",
  name: "Search Suggestions",
  description: "Get search suggestions based on a prefix",
  category: "search",
  kind: "query",
  version: "1.0.0",
  requestType: "SuggestRequest",
  responseType: "SuggestionDTO[]",
  permissions: [createPermissionDescriptor("read", "search")],
  capabilities: [{ name: "search.read", category: "search", required: true }],
  timeout: 5000,
  idempotent: true,
  tags: ["search", "suggest", "autocomplete"],
});

export const SEARCH_INDEX_BUILD: OperationDescriptor = createOperationDescriptor({
  id: "search.index_build",
  name: "Build Search Index",
  description: "Build or rebuild the search index for a graph",
  category: "search",
  kind: "command",
  version: "1.0.0",
  requestType: "UUID",
  responseType: "void",
  permissions: [createPermissionDescriptor("manage", "search")],
  capabilities: [{ name: "search.manage", category: "search", required: true }],
  timeout: 60000,
  idempotent: true,
  tags: ["search", "index", "build", "command"],
});

export const SEARCH_INDEX_CLEAR: OperationDescriptor = createOperationDescriptor({
  id: "search.index_clear",
  name: "Clear Search Index",
  description: "Clear the search index for a graph",
  category: "search",
  kind: "command",
  version: "1.0.0",
  requestType: "UUID",
  responseType: "void",
  permissions: [createPermissionDescriptor("manage", "search")],
  capabilities: [{ name: "search.manage", category: "search", required: true }],
  timeout: 10000,
  idempotent: true,
  tags: ["search", "index", "clear", "command"],
});

// ─── Event Operations (5) ────────────────────────────────────

export const EVENT_EMIT: OperationDescriptor = createOperationDescriptor({
  id: "event.emit",
  name: "Emit Event",
  description: "Emit an event to the platform event bus",
  category: "event",
  kind: "mutation",
  version: "1.0.0",
  requestType: "EventDTO",
  responseType: "EventDTO",
  permissions: [createPermissionDescriptor("emit", "event")],
  capabilities: [{ name: "event.emit", category: "event", required: true }],
  timeout: 5000,
  idempotent: false,
  tags: ["event", "emit", "mutation"],
});

export const EVENT_SUBSCRIBE: OperationDescriptor = createOperationDescriptor({
  id: "event.subscribe",
  name: "Subscribe to Events",
  description: "Subscribe to events by type pattern",
  category: "event",
  kind: "subscription",
  version: "1.0.0",
  requestType: "SubscriptionRequest",
  responseType: "SubscriptionDTO",
  permissions: [createPermissionDescriptor("subscribe", "event")],
  capabilities: [{ name: "event.subscribe", category: "event", required: true }],
  timeout: 5000,
  idempotent: false,
  tags: ["event", "subscribe", "subscription"],
});

export const EVENT_UNSUBSCRIBE: OperationDescriptor = createOperationDescriptor({
  id: "event.unsubscribe",
  name: "Unsubscribe from Events",
  description: "Unsubscribe from previously subscribed events",
  category: "event",
  kind: "command",
  version: "1.0.0",
  requestType: "UUID",
  responseType: "void",
  permissions: [createPermissionDescriptor("subscribe", "event")],
  capabilities: [{ name: "event.subscribe", category: "event", required: true }],
  timeout: 5000,
  idempotent: true,
  tags: ["event", "unsubscribe", "command"],
});

export const EVENT_LIST_TYPES: OperationDescriptor = createOperationDescriptor({
  id: "event.list_types",
  name: "List Event Types",
  description: "List all registered event types",
  category: "event",
  kind: "query",
  version: "1.0.0",
  requestType: null,
  responseType: "string[]",
  permissions: [createPermissionDescriptor("read", "event")],
  capabilities: [{ name: "event.read", category: "event", required: true }],
  timeout: 5000,
  idempotent: true,
  tags: ["event", "list", "query"],
});

export const EVENT_HISTORY: OperationDescriptor = createOperationDescriptor({
  id: "event.history",
  name: "Event History",
  description: "Retrieve event history with optional filters",
  category: "event",
  kind: "query",
  version: "1.0.0",
  requestType: "EventHistoryRequest",
  responseType: "EventDTO[]",
  permissions: [createPermissionDescriptor("read", "event")],
  capabilities: [{ name: "event.read", category: "event", required: true }],
  timeout: 10000,
  idempotent: true,
  tags: ["event", "history", "query"],
});

// ─── Domain Operations (1) ───────────────────────────────────

export const DOMAIN_GET: OperationDescriptor = createOperationDescriptor({
  id: "domain.get",
  name: "Get Domain",
  description: "Get domain metadata and statistics",
  category: "domain",
  kind: "query",
  version: "1.0.0",
  requestType: "string",
  responseType: "DomainDTO",
  permissions: [createPermissionDescriptor("read", "domain")],
  capabilities: [{ name: "domain.read", category: "domain", required: true }],
  timeout: 5000,
  idempotent: true,
  tags: ["domain", "read", "query"],
});

// ─── System Operations (2) ───────────────────────────────────

export const SYSTEM_STATUS: OperationDescriptor = createOperationDescriptor({
  id: "system.status",
  name: "System Status",
  description: "Get the current system status and health",
  category: "system",
  kind: "query",
  version: "1.0.0",
  requestType: null,
  responseType: "SystemStatusDTO",
  permissions: [],
  capabilities: [],
  timeout: 5000,
  idempotent: true,
  tags: ["system", "status", "health", "query"],
});

export const SYSTEM_SHUTDOWN: OperationDescriptor = createOperationDescriptor({
  id: "system.shutdown",
  name: "System Shutdown",
  description: "Gracefully shut down the platform",
  category: "system",
  kind: "command",
  version: "1.0.0",
  requestType: null,
  responseType: "void",
  permissions: [createPermissionDescriptor("admin", "system")],
  capabilities: [{ name: "system.admin", category: "system", required: true }],
  timeout: 30000,
  idempotent: true,
  experimental: true,
  tags: ["system", "shutdown", "command", "admin"],
});

// ─── Operation Registry ──────────────────────────────────────

export const ALL_OPERATIONS: readonly OperationDescriptor[] = [
  KNOWLEDGE_CREATE,
  KNOWLEDGE_GET,
  KNOWLEDGE_UPDATE,
  KNOWLEDGE_DELETE,
  KNOWLEDGE_LIST,
  KNOWLEDGE_EXISTS,
  KNOWLEDGE_BULK_CREATE,
  KNOWLEDGE_SEARCH_BY_PROPERTIES,
  GRAPH_GET_NODE,
  GRAPH_ADD_NODE,
  GRAPH_ADD_EDGE,
  GRAPH_DELETE_NODE,
  GRAPH_TRAVERSE,
  GRAPH_GET_NEIGHBORS,
  GRAPH_FIND_PATH,
  SEARCH_QUERY,
  SEARCH_SUGGEST,
  SEARCH_INDEX_BUILD,
  SEARCH_INDEX_CLEAR,
  EVENT_EMIT,
  EVENT_SUBSCRIBE,
  EVENT_UNSUBSCRIBE,
  EVENT_LIST_TYPES,
  EVENT_HISTORY,
  DOMAIN_GET,
  SYSTEM_STATUS,
  SYSTEM_SHUTDOWN,
];

export const OPERATIONS_BY_GROUP: ReadonlyMap<string, readonly OperationDescriptor[]> = ((): ReadonlyMap<string, readonly OperationDescriptor[]> => {
  const map = new Map<string, OperationDescriptor[]>();
  for (const op of ALL_OPERATIONS) {
    const existing = map.get(op.category) ?? [];
    existing.push(op);
    map.set(op.category, existing);
  }
  return map;
})();

export const OPERATIONS_BY_ID: ReadonlyMap<string, OperationDescriptor> = ((): ReadonlyMap<string, OperationDescriptor> => {
  const map = new Map<string, OperationDescriptor>();
  for (const op of ALL_OPERATIONS) {
    map.set(op.id, op);
  }
  return map;
})();

export function getOperation(id: string): OperationDescriptor | undefined {
  return OPERATIONS_BY_ID.get(id);
}

export function getOperationsByGroup(group: string): readonly OperationDescriptor[] {
  return OPERATIONS_BY_GROUP.get(group) ?? [];
}

export function getDeprecatedOperations(): readonly OperationDescriptor[] {
  return ALL_OPERATIONS.filter((op) => op.deprecated);
}

export function getExperimentalOperations(): readonly OperationDescriptor[] {
  return ALL_OPERATIONS.filter((op) => op.experimental);
}
