/**
 * KnowledgeOS Public API — Core Types
 *
 * Transport-agnostic types for the Public API Contract Layer.
 * RequestContext lives at the API boundary; ExecutionContext crosses into the Kernel.
 *
 * @see specs/Public-API-Architecture-Specification.md
 */

// ─── Identity ────────────────────────────────────────────────

export type UUID = string;

export function createUUID(): UUID {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export type ISOTimestamp = string;

// ─── Request Context (API Layer) ─────────────────────────────

export interface RequestContext {
  readonly requestId: UUID;
  readonly timestamp: ISOTimestamp;
  readonly transport: TransportType;
  readonly transportMetadata: Record<string, unknown>;
  readonly authentication: AuthenticationContext | null;
  readonly authorization: AuthorizationContext | null;
  readonly idempotencyKey: string | null;
  readonly dryRun: boolean;
  readonly traceId: string | null;
  readonly spanId: string | null;
  readonly timeout: number | null;
}

export type TransportType = "rest" | "graphql" | "grpc" | "cli" | "sdk" | "internal";

export interface AuthenticationContext {
  readonly subject: UUID;
  readonly method: AuthenticationMethod;
  readonly token: string | null;
  readonly scopes: string[];
  readonly expiresAt: ISOTimestamp | null;
  readonly metadata: Record<string, unknown>;
}

export type AuthenticationMethod = "token" | "api_key" | "oauth2" | "basic" | "none";

export interface AuthorizationContext {
  readonly permissions: string[];
  readonly roles: string[];
  readonly constraints: Record<string, unknown>;
}

// ─── Execution Context (Kernel Layer) ────────────────────────

export interface ExecutionContext {
  readonly requestId: UUID;
  readonly operationId: string;
  readonly subject: UUID | null;
  readonly permissions: string[];
  readonly parameters: Record<string, unknown>;
  readonly dryRun: boolean;
  readonly traceId: string | null;
  readonly spanId: string | null;
  readonly timeout: number | null;
  readonly timestamp: ISOTimestamp;
}

// ─── Response Types ──────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  readonly success: boolean;
  readonly data: T | null;
  readonly error: ApiError | null;
  readonly metadata: ResponseMetadata;
  readonly operations: OperationResult[];
}

export interface ResponseMetadata {
  readonly requestId: UUID;
  readonly timestamp: ISOTimestamp;
  readonly duration: number;
  readonly version: string;
  readonly transport: TransportType;
  readonly traceId: string | null;
  readonly spanId: string | null;
  readonly dryRun: boolean;
}

export interface ApiError {
  readonly code: string;
  readonly message: string;
  readonly category: string;
  readonly severity: string;
  readonly recoverable: boolean;
  readonly retryable: boolean;
  readonly retryAfter: number | null;
  readonly details: ErrorFieldDetail[];
  readonly suggestion: string | null;
  readonly documentationUrl: string | null;
  readonly traceId: string | null;
}

export interface ErrorFieldDetail {
  readonly field: string;
  readonly code: string;
  readonly message: string;
  readonly expected: string | null;
  readonly received: string | null;
}

export interface OperationResult {
  readonly operationId: string;
  readonly status: OperationStatus;
  readonly data: unknown;
  readonly error: ApiError | null;
}

export type OperationStatus = "success" | "failure" | "skipped" | "not_found";

// ─── Pagination ──────────────────────────────────────────────

export interface PaginatedRequest {
  readonly offset?: number;
  readonly limit?: number;
  readonly cursor?: string;
}

export interface PaginatedResponse<T> {
  readonly items: T[];
  readonly total: number;
  readonly offset: number;
  readonly limit: number;
  readonly hasMore: boolean;
  readonly cursor: string | null;
}

// ─── DTO: Knowledge Object ───────────────────────────────────

export interface KnowledgeObjectDTO {
  readonly id: UUID;
  readonly type: string;
  readonly labels: string[];
  readonly properties: Record<string, unknown>;
  readonly version: number;
  readonly createdAt: ISOTimestamp;
  readonly updatedAt: ISOTimestamp;
  readonly createdBy: UUID | null;
  readonly graphId: UUID;
}

export interface CreateKnowledgeObjectRequest {
  readonly type: string;
  readonly labels: string[];
  readonly properties: Record<string, unknown>;
  readonly graphId: UUID;
}

export interface UpdateKnowledgeObjectRequest {
  readonly id: UUID;
  readonly properties: Record<string, unknown>;
  readonly version?: number;
}

export interface KnowledgeObjectFilter {
  readonly type?: string;
  readonly labels?: string[];
  readonly properties?: Record<string, unknown>;
  readonly graphId?: UUID;
  readonly createdAfter?: ISOTimestamp;
  readonly createdBefore?: ISOTimestamp;
  readonly updatedAfter?: ISOTimestamp;
  readonly updatedBefore?: ISOTimestamp;
}

// ─── DTO: Graph ──────────────────────────────────────────────

export interface GraphDTO {
  readonly id: UUID;
  readonly name: string;
  readonly description: string;
  readonly nodeCount: number;
  readonly edgeCount: number;
  readonly createdAt: ISOTimestamp;
  readonly updatedAt: ISOTimestamp;
  readonly metadata: Record<string, unknown>;
}

export interface NodeDTO {
  readonly id: UUID;
  readonly labels: string[];
  readonly properties: Record<string, unknown>;
  readonly graphId: UUID;
  readonly degree: number;
}

export interface EdgeDTO {
  readonly id: UUID;
  readonly sourceId: UUID;
  readonly targetId: UUID;
  readonly label: string;
  readonly properties: Record<string, unknown>;
  readonly graphId: UUID;
}

export interface TraversalRequest {
  readonly startNodeId: UUID;
  readonly direction: "outgoing" | "incoming" | "both";
  readonly maxDepth: number;
  readonly edgeLabels?: string[];
  readonly nodeLabels?: string[];
  readonly maxResults?: number;
}

export interface TraversalResultDTO {
  readonly nodes: NodeDTO[];
  readonly edges: EdgeDTO[];
  readonly paths: GraphPathDTO[];
  readonly totalTraversed: number;
}

export interface GraphPathDTO {
  readonly nodes: UUID[];
  readonly edges: UUID[];
  readonly length: number;
}

// ─── DTO: Search ─────────────────────────────────────────────

export interface SearchRequest {
  readonly query: string;
  readonly fields?: string[];
  readonly filters?: SearchFilterDTO;
  readonly options?: SearchOptionsDTO;
  readonly graphId: UUID;
}

export interface SearchFilterDTO {
  readonly labels?: string[];
  readonly properties?: Record<string, unknown>;
  readonly entityType?: "Node" | "Edge" | "any";
}

export interface SearchOptionsDTO {
  readonly fuzzy?: boolean;
  readonly fuzzyDistance?: number;
  readonly phrase?: boolean;
  readonly operator?: "and" | "or";
  readonly maxResults?: number;
  readonly offset?: number;
  readonly orderBy?: "score" | "relevance" | "freshness";
  readonly orderDirection?: "asc" | "desc";
  readonly includeHighlights?: boolean;
}

export interface SearchResultDTO {
  readonly entityId: UUID;
  readonly entityType: "Node" | "Edge";
  readonly score: number;
  readonly matchedFields: string[];
  readonly highlights: Record<string, string>;
  readonly properties: Record<string, unknown>;
  readonly labels: string[];
}

export interface SearchResponseDTO {
  readonly results: SearchResultDTO[];
  readonly totalMatches: number;
  readonly queryTimeMs: number;
  readonly truncated: boolean;
}

// ─── DTO: Event ──────────────────────────────────────────────

export interface EventDTO {
  readonly id: UUID;
  readonly type: string;
  readonly source: string;
  readonly data: Record<string, unknown>;
  readonly timestamp: ISOTimestamp;
  readonly metadata: Record<string, unknown>;
}

// ─── DTO: System ─────────────────────────────────────────────

export interface SystemStatusDTO {
  readonly version: string;
  readonly state: string;
  readonly uptime: number;
  readonly services: ServiceStatusDTO[];
  readonly events: EventStatsDTO;
}

export interface ServiceStatusDTO {
  readonly name: string;
  readonly state: string;
  readonly health: "healthy" | "degraded" | "unhealthy";
}

export interface EventStatsDTO {
  readonly totalEmitted: number;
  readonly totalErrors: number;
  readonly eventTypes: number;
}
