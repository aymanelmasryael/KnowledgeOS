/**
 * KnowledgeOS Public API — Operation Contracts
 *
 * Defines input/output schemas for each operation.
 * Contracts are transport-agnostic and validated before execution.
 *
 * @see specs/Public-API-Data-Model-Specification.md
 */

// ─── Contract Schema ─────────────────────────────────────────

export interface FieldSchema {
  readonly name: string;
  readonly type: string;
  readonly required: boolean;
  readonly description: string;
  readonly defaultValue?: unknown;
  readonly constraints?: FieldConstraints;
}

export interface FieldConstraints {
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly minimum?: number;
  readonly maximum?: number;
  readonly pattern?: string;
  readonly enum?: readonly unknown[];
}

export interface ContractSchema {
  readonly operationId: string;
  readonly inputFields: FieldSchema[];
  readonly outputFields: FieldSchema[];
  readonly errors: readonly string[];
}

// ─── Contract Registry ───────────────────────────────────────

const contracts = new Map<string, ContractSchema>();

export function registerContract(schema: ContractSchema): void {
  contracts.set(schema.operationId, schema);
}

export function getContract(operationId: string): ContractSchema | undefined {
  return contracts.get(operationId);
}

export function getAllContracts(): readonly ContractSchema[] {
  return Array.from(contracts.values());
}

// ─── Knowledge Contracts ─────────────────────────────────────

registerContract({
  operationId: "knowledge.create",
  inputFields: [
    { name: "type", type: "string", required: true, description: "The type of the knowledge object", constraints: { minLength: 1, maxLength: 255 } },
    { name: "labels", type: "string[]", required: true, description: "Labels for the knowledge object" },
    { name: "properties", type: "Record<string, unknown>", required: true, description: "Properties of the knowledge object" },
    { name: "graphId", type: "UUID", required: true, description: "The graph to add the object to" },
  ],
  outputFields: [
    { name: "id", type: "UUID", required: true, description: "The ID of the created object" },
    { name: "type", type: "string", required: true, description: "The type of the object" },
    { name: "labels", type: "string[]", required: true, description: "Labels of the object" },
    { name: "properties", type: "Record<string, unknown>", required: true, description: "Properties of the object" },
    { name: "version", type: "number", required: true, description: "Version number" },
    { name: "createdAt", type: "ISOTimestamp", required: true, description: "Creation timestamp" },
    { name: "updatedAt", type: "ISOTimestamp", required: true, description: "Last update timestamp" },
    { name: "graphId", type: "UUID", required: true, description: "The graph ID" },
  ],
  errors: ["API-VAL-001", "API-AUTHZ-001", "API-CF-001", "API-INT-001"],
});

registerContract({
  operationId: "knowledge.get",
  inputFields: [
    { name: "id", type: "UUID", required: true, description: "The ID of the knowledge object" },
  ],
  outputFields: [
    { name: "id", type: "UUID", required: true, description: "The ID of the object" },
    { name: "type", type: "string", required: true, description: "The type of the object" },
    { name: "labels", type: "string[]", required: true, description: "Labels of the object" },
    { name: "properties", type: "Record<string, unknown>", required: true, description: "Properties of the object" },
    { name: "version", type: "number", required: true, description: "Version number" },
    { name: "createdAt", type: "ISOTimestamp", required: true, description: "Creation timestamp" },
    { name: "updatedAt", type: "ISOTimestamp", required: true, description: "Last update timestamp" },
    { name: "graphId", type: "UUID", required: true, description: "The graph ID" },
  ],
  errors: ["API-NF-002", "API-AUTHZ-001"],
});

registerContract({
  operationId: "knowledge.update",
  inputFields: [
    { name: "id", type: "UUID", required: true, description: "The ID of the knowledge object" },
    { name: "properties", type: "Record<string, unknown>", required: true, description: "Updated properties" },
    { name: "version", type: "number", required: false, description: "Expected version for optimistic concurrency" },
  ],
  outputFields: [
    { name: "id", type: "UUID", required: true, description: "The ID of the object" },
    { name: "type", type: "string", required: true, description: "The type of the object" },
    { name: "labels", type: "string[]", required: true, description: "Labels of the object" },
    { name: "properties", type: "Record<string, unknown>", required: true, description: "Updated properties" },
    { name: "version", type: "number", required: true, description: "New version number" },
    { name: "updatedAt", type: "ISOTimestamp", required: true, description: "Last update timestamp" },
  ],
  errors: ["API-NF-002", "API-CF-002", "API-VAL-001", "API-AUTHZ-001"],
});

registerContract({
  operationId: "knowledge.delete",
  inputFields: [
    { name: "id", type: "UUID", required: true, description: "The ID of the knowledge object to delete" },
  ],
  outputFields: [],
  errors: ["API-NF-002", "API-AUTHZ-001", "API-INT-001"],
});

registerContract({
  operationId: "knowledge.list",
  inputFields: [
    { name: "type", type: "string", required: false, description: "Filter by type" },
    { name: "labels", type: "string[]", required: false, description: "Filter by labels" },
    { name: "graphId", type: "UUID", required: false, description: "Filter by graph" },
    { name: "offset", type: "number", required: false, description: "Pagination offset", constraints: { minimum: 0 } },
    { name: "limit", type: "number", required: false, description: "Pagination limit", constraints: { minimum: 1, maximum: 1000 } },
  ],
  outputFields: [
    { name: "items", type: "KnowledgeObjectDTO[]", required: true, description: "List of knowledge objects" },
    { name: "total", type: "number", required: true, description: "Total count" },
    { name: "offset", type: "number", required: true, description: "Current offset" },
    { name: "limit", type: "number", required: true, description: "Current limit" },
    { name: "hasMore", type: "boolean", required: true, description: "Whether more items exist" },
  ],
  errors: ["API-VAL-001", "API-AUTHZ-001"],
});

registerContract({
  operationId: "knowledge.exists",
  inputFields: [
    { name: "id", type: "UUID", required: true, description: "The ID of the knowledge object" },
  ],
  outputFields: [
    { name: "result", type: "boolean", required: true, description: "Whether the object exists" },
  ],
  errors: ["API-AUTHZ-001"],
});

registerContract({
  operationId: "knowledge.bulk_create",
  inputFields: [
    { name: "items", type: "CreateKnowledgeObjectRequest[]", required: true, description: "Array of objects to create" },
  ],
  outputFields: [
    { name: "items", type: "KnowledgeObjectDTO[]", required: true, description: "Created objects" },
  ],
  errors: ["API-VAL-001", "API-AUTHZ-001", "API-INT-001"],
});

registerContract({
  operationId: "knowledge.search_by_properties",
  inputFields: [
    { name: "type", type: "string", required: false, description: "Filter by type" },
    { name: "labels", type: "string[]", required: false, description: "Filter by labels" },
    { name: "properties", type: "Record<string, unknown>", required: false, description: "Filter by properties" },
    { name: "graphId", type: "UUID", required: false, description: "Filter by graph" },
  ],
  outputFields: [
    { name: "items", type: "KnowledgeObjectDTO[]", required: true, description: "Matching objects" },
    { name: "total", type: "number", required: true, description: "Total count" },
  ],
  errors: ["API-VAL-001", "API-AUTHZ-001"],
});

// ─── Graph Contracts ─────────────────────────────────────────

registerContract({
  operationId: "graph.get_node",
  inputFields: [
    { name: "id", type: "UUID", required: true, description: "Node ID" },
  ],
  outputFields: [
    { name: "id", type: "UUID", required: true, description: "Node ID" },
    { name: "labels", type: "string[]", required: true, description: "Node labels" },
    { name: "properties", type: "Record<string, unknown>", required: true, description: "Node properties" },
    { name: "graphId", type: "UUID", required: true, description: "Graph ID" },
    { name: "degree", type: "number", required: true, description: "Node degree" },
  ],
  errors: ["API-NF-002", "API-AUTHZ-001"],
});

registerContract({
  operationId: "graph.add_node",
  inputFields: [
    { name: "labels", type: "string[]", required: true, description: "Node labels" },
    { name: "properties", type: "Record<string, unknown>", required: true, description: "Node properties" },
    { name: "graphId", type: "UUID", required: true, description: "Graph ID" },
  ],
  outputFields: [
    { name: "id", type: "UUID", required: true, description: "Node ID" },
    { name: "labels", type: "string[]", required: true, description: "Node labels" },
    { name: "properties", type: "Record<string, unknown>", required: true, description: "Node properties" },
    { name: "graphId", type: "UUID", required: true, description: "Graph ID" },
  ],
  errors: ["API-VAL-001", "API-AUTHZ-001", "API-INT-001"],
});

registerContract({
  operationId: "graph.add_edge",
  inputFields: [
    { name: "sourceId", type: "UUID", required: true, description: "Source node ID" },
    { name: "targetId", type: "UUID", required: true, description: "Target node ID" },
    { name: "label", type: "string", required: true, description: "Edge label" },
    { name: "properties", type: "Record<string, unknown>", required: false, description: "Edge properties" },
    { name: "graphId", type: "UUID", required: true, description: "Graph ID" },
  ],
  outputFields: [
    { name: "id", type: "UUID", required: true, description: "Edge ID" },
    { name: "sourceId", type: "UUID", required: true, description: "Source node ID" },
    { name: "targetId", type: "UUID", required: true, description: "Target node ID" },
    { name: "label", type: "string", required: true, description: "Edge label" },
    { name: "properties", type: "Record<string, unknown>", required: true, description: "Edge properties" },
    { name: "graphId", type: "UUID", required: true, description: "Graph ID" },
  ],
  errors: ["API-VAL-001", "API-AUTHZ-001", "API-NF-002", "API-INT-001"],
});

registerContract({
  operationId: "graph.delete_node",
  inputFields: [
    { name: "id", type: "UUID", required: true, description: "Node ID to delete" },
  ],
  outputFields: [],
  errors: ["API-NF-002", "API-AUTHZ-001", "API-INT-001"],
});

registerContract({
  operationId: "graph.traverse",
  inputFields: [
    { name: "startNodeId", type: "UUID", required: true, description: "Starting node ID" },
    { name: "direction", type: "outgoing|incoming|both", required: true, description: "Traversal direction" },
    { name: "maxDepth", type: "number", required: true, description: "Maximum traversal depth", constraints: { minimum: 1, maximum: 10 } },
    { name: "edgeLabels", type: "string[]", required: false, description: "Filter by edge labels" },
    { name: "nodeLabels", type: "string[]", required: false, description: "Filter by node labels" },
    { name: "maxResults", type: "number", required: false, description: "Maximum results", constraints: { minimum: 1, maximum: 1000 } },
  ],
  outputFields: [
    { name: "nodes", type: "NodeDTO[]", required: true, description: "Discovered nodes" },
    { name: "edges", type: "EdgeDTO[]", required: true, description: "Discovered edges" },
    { name: "paths", type: "GraphPathDTO[]", required: true, description: "Discovered paths" },
    { name: "totalTraversed", type: "number", required: true, description: "Total traversed elements" },
  ],
  errors: ["API-NF-002", "API-VAL-001", "API-AUTHZ-001"],
});

registerContract({
  operationId: "graph.get_neighbors",
  inputFields: [
    { name: "startNodeId", type: "UUID", required: true, description: "Node ID" },
    { name: "direction", type: "outgoing|incoming|both", required: true, description: "Direction" },
    { name: "maxDepth", type: "number", required: false, description: "Max depth (default: 1)" },
    { name: "edgeLabels", type: "string[]", required: false, description: "Filter by edge labels" },
    { name: "nodeLabels", type: "string[]", required: false, description: "Filter by node labels" },
  ],
  outputFields: [
    { name: "nodes", type: "NodeDTO[]", required: true, description: "Neighbor nodes" },
    { name: "edges", type: "EdgeDTO[]", required: true, description: "Connecting edges" },
    { name: "totalTraversed", type: "number", required: true, description: "Total traversed" },
  ],
  errors: ["API-NF-002", "API-VAL-001", "API-AUTHZ-001"],
});

registerContract({
  operationId: "graph.find_path",
  inputFields: [
    { name: "startNodeId", type: "UUID", required: true, description: "Start node ID" },
    { name: "endNodeId", type: "UUID", required: true, description: "End node ID" },
    { name: "maxDepth", type: "number", required: false, description: "Max search depth", constraints: { minimum: 1, maximum: 10 } },
    { name: "direction", type: "outgoing|incoming|both", required: false, description: "Direction" },
  ],
  outputFields: [
    { name: "nodes", type: "NodeDTO[]", required: true, description: "Path nodes" },
    { name: "edges", type: "EdgeDTO[]", required: true, description: "Path edges" },
    { name: "paths", type: "GraphPathDTO[]", required: true, description: "Found paths" },
    { name: "totalTraversed", type: "number", required: true, description: "Total traversed" },
  ],
  errors: ["API-NF-002", "API-VAL-001", "API-AUTHZ-001"],
});

// ─── Search Contracts ────────────────────────────────────────

registerContract({
  operationId: "search.query",
  inputFields: [
    { name: "query", type: "string", required: true, description: "Search query text", constraints: { minLength: 1 } },
    { name: "fields", type: "string[]", required: false, description: "Fields to search" },
    { name: "filters", type: "SearchFilterDTO", required: false, description: "Search filters" },
    { name: "options", type: "SearchOptionsDTO", required: false, description: "Search options" },
    { name: "graphId", type: "UUID", required: true, description: "Graph to search" },
  ],
  outputFields: [
    { name: "results", type: "SearchResultDTO[]", required: true, description: "Search results" },
    { name: "totalMatches", type: "number", required: true, description: "Total matches" },
    { name: "queryTimeMs", type: "number", required: true, description: "Query time in milliseconds" },
    { name: "truncated", type: "boolean", required: true, description: "Whether results were truncated" },
  ],
  errors: ["API-VAL-001", "API-AUTHZ-001", "API-INT-001"],
});

registerContract({
  operationId: "search.suggest",
  inputFields: [
    { name: "prefix", type: "string", required: true, description: "Prefix for suggestions", constraints: { minLength: 1 } },
    { name: "fields", type: "string[]", required: false, description: "Fields to suggest from" },
    { name: "maxSuggestions", type: "number", required: false, description: "Max suggestions", constraints: { minimum: 1, maximum: 50 } },
    { name: "fuzzy", type: "boolean", required: false, description: "Enable fuzzy matching" },
  ],
  outputFields: [
    { name: "suggestions", type: "SuggestionDTO[]", required: true, description: "Search suggestions" },
  ],
  errors: ["API-VAL-001", "API-AUTHZ-001"],
});

registerContract({
  operationId: "search.index_build",
  inputFields: [
    { name: "graphId", type: "UUID", required: true, description: "Graph ID to build index for" },
  ],
  outputFields: [],
  errors: ["API-AUTHZ-001", "API-INT-001", "API-TO-002"],
});

registerContract({
  operationId: "search.index_clear",
  inputFields: [
    { name: "graphId", type: "UUID", required: true, description: "Graph ID to clear index for" },
  ],
  outputFields: [],
  errors: ["API-AUTHZ-001", "API-INT-001"],
});

// ─── Event Contracts ─────────────────────────────────────────

registerContract({
  operationId: "event.emit",
  inputFields: [
    { name: "type", type: "string", required: true, description: "Event type" },
    { name: "source", type: "string", required: true, description: "Event source" },
    { name: "data", type: "Record<string, unknown>", required: false, description: "Event data" },
  ],
  outputFields: [
    { name: "id", type: "UUID", required: true, description: "Event ID" },
    { name: "type", type: "string", required: true, description: "Event type" },
    { name: "source", type: "string", required: true, description: "Event source" },
    { name: "timestamp", type: "ISOTimestamp", required: true, description: "Event timestamp" },
  ],
  errors: ["API-VAL-001", "API-AUTHZ-001", "API-INT-001"],
});

registerContract({
  operationId: "event.subscribe",
  inputFields: [
    { name: "eventType", type: "string", required: true, description: "Event type pattern to subscribe to" },
  ],
  outputFields: [
    { name: "subscriptionId", type: "UUID", required: true, description: "Subscription ID" },
  ],
  errors: ["API-VAL-001", "API-AUTHZ-001"],
});

registerContract({
  operationId: "event.unsubscribe",
  inputFields: [
    { name: "subscriptionId", type: "UUID", required: true, description: "Subscription ID to cancel" },
  ],
  outputFields: [],
  errors: ["API-NF-002", "API-AUTHZ-001"],
});

registerContract({
  operationId: "event.list_types",
  inputFields: [],
  outputFields: [
    { name: "types", type: "string[]", required: true, description: "Registered event types" },
  ],
  errors: ["API-AUTHZ-001"],
});

registerContract({
  operationId: "event.history",
  inputFields: [
    { name: "eventType", type: "string", required: false, description: "Filter by event type" },
    { name: "since", type: "ISOTimestamp", required: false, description: "Events since timestamp" },
    { name: "limit", type: "number", required: false, description: "Max events to return", constraints: { minimum: 1, maximum: 1000 } },
  ],
  outputFields: [
    { name: "events", type: "EventDTO[]", required: true, description: "Event history" },
  ],
  errors: ["API-VAL-001", "API-AUTHZ-001"],
});

// ─── Domain Contract ─────────────────────────────────────────

registerContract({
  operationId: "domain.get",
  inputFields: [
    { name: "domainId", type: "string", required: true, description: "Domain identifier" },
  ],
  outputFields: [
    { name: "id", type: "string", required: true, description: "Domain ID" },
    { name: "name", type: "string", required: true, description: "Domain name" },
    { name: "graphCount", type: "number", required: true, description: "Number of graphs" },
    { name: "nodeCount", type: "number", required: true, description: "Total nodes" },
    { name: "edgeCount", type: "number", required: true, description: "Total edges" },
  ],
  errors: ["API-NF-002", "API-AUTHZ-001"],
});

// ─── System Contracts ────────────────────────────────────────

registerContract({
  operationId: "system.status",
  inputFields: [],
  outputFields: [
    { name: "version", type: "string", required: true, description: "Platform version" },
    { name: "state", type: "string", required: true, description: "System state" },
    { name: "uptime", type: "number", required: true, description: "Uptime in milliseconds" },
    { name: "services", type: "ServiceStatusDTO[]", required: true, description: "Service statuses" },
    { name: "events", type: "EventStatsDTO", required: true, description: "Event statistics" },
  ],
  errors: ["API-INT-001"],
});

registerContract({
  operationId: "system.shutdown",
  inputFields: [],
  outputFields: [],
  errors: ["API-AUTHZ-001", "API-INT-001"],
});
