/**
 * KnowledgeOS TypeScript SDK — Core Types
 *
 * SDK-specific types that wrap Public API contracts into a developer-friendly interface.
 * This is a thin binding — no business logic, no re-validation, no contract duplication.
 *
 * @see specs/Public-API-Architecture-Specification.md
 */

import type {
  ApiResponse,
  TransportType,
  AuthenticationMethod,
  KnowledgeObjectDTO,
  KnowledgeObjectFilter,
  NodeDTO,
  TraversalRequest,
  TraversalResultDTO,
  SearchResponseDTO,
  EventDTO,
  PaginatedResponse,
} from "@knowledgeos/api";

// ─── SDK Identity ────────────────────────────────────────────

export type SDKVersion = string;

export interface SDKMetadata {
  readonly version: string;
  readonly apiVersion: string;
  readonly userAgent: string;
}

// ─── SDK Configuration ───────────────────────────────────────

export interface SDKConfig {
  readonly endpoint: string;
  readonly version: SDKVersion;
  readonly authentication: AuthConfig | null;
  readonly timeout: number;
  readonly retries: RetryConfig;
  readonly transport: TransportType;
  readonly metadata: Record<string, unknown>;
}

export interface AuthConfig {
  readonly method: AuthenticationMethod;
  readonly token: string | null;
  readonly apiKey: string | null;
  readonly scopes: string[];
}

export interface RetryConfig {
  readonly maxRetries: number;
  readonly baseDelayMs: number;
  readonly maxDelayMs: number;
  readonly backoffMultiplier: number;
  readonly retryableErrors: string[];
}

// ─── SDK Response ────────────────────────────────────────────

export interface SDKResponse<T> {
  readonly success: boolean;
  readonly data: T | null;
  readonly error: SDKError | null;
  readonly metadata: SDKResponseMetadata;
}

export interface SDKResponseMetadata {
  readonly requestId: string;
  readonly timestamp: string;
  readonly duration: number;
  readonly version: string;
  readonly transport: TransportType;
  readonly retryCount: number;
  readonly fromCache: boolean;
}

export interface SDKError {
  readonly code: string;
  readonly message: string;
  readonly category: string;
  readonly recoverable: boolean;
  readonly retryable: boolean;
  readonly retryAfter: number | null;
  readonly details: SDKErrorDetail[];
  readonly suggestion: string | null;
  readonly documentationUrl: string | null;
}

export interface SDKErrorDetail {
  readonly field: string;
  readonly code: string;
  readonly message: string;
}

// ─── Fluent Query Builders ───────────────────────────────────

export interface QueryBuilder<T> {
  execute(): Promise<SDKResponse<T>>;
  executeRaw(): Promise<ApiResponse<T>>;
}

export interface KnowledgeQuery extends QueryBuilder<KnowledgeObjectDTO> {
  get(id: string): Promise<SDKResponse<KnowledgeObjectDTO>>;
  list(filter?: Partial<KnowledgeObjectFilter>): KnowledgeListQuery;
  exists(id: string): Promise<SDKResponse<boolean>>;
}

export interface KnowledgeListQuery extends QueryBuilder<PaginatedResponse<KnowledgeObjectDTO>> {
  filter(filter: Partial<KnowledgeObjectFilter>): KnowledgeListQuery;
  limit(n: number): KnowledgeListQuery;
  offset(n: number): KnowledgeListQuery;
  cursor(c: string): KnowledgeListQuery;
}

export interface KnowledgeCreateBuilder {
  type(type: string): KnowledgeCreateBuilder;
  labels(labels: string[]): KnowledgeCreateBuilder;
  properties(props: Record<string, unknown>): KnowledgeCreateBuilder;
  graphId(id: string): KnowledgeCreateBuilder;
  execute(): Promise<SDKResponse<KnowledgeObjectDTO>>;
}

export interface GraphQuery extends QueryBuilder<TraversalResultDTO> {
  getNode(id: string): Promise<SDKResponse<NodeDTO>>;
  traverse(request: Partial<TraversalRequest>): GraphTraversalQuery;
  neighbors(nodeId: string): GraphTraversalQuery;
  findPath(from: string, to: string): GraphPathQuery;
}

export interface GraphTraversalQuery extends QueryBuilder<TraversalResultDTO> {
  direction(dir: "outgoing" | "incoming" | "both"): GraphTraversalQuery;
  maxDepth(depth: number): GraphTraversalQuery;
  edgeLabels(labels: string[]): GraphTraversalQuery;
  nodeLabels(labels: string[]): GraphTraversalQuery;
  maxResults(n: number): GraphTraversalQuery;
}

export interface GraphPathQuery extends QueryBuilder<TraversalResultDTO> {
  maxDepth(depth: number): GraphPathQuery;
  direction(dir: "outgoing" | "incoming" | "both"): GraphPathQuery;
}

export interface SearchQuery extends QueryBuilder<SearchResponseDTO> {
  fields(fields: string[]): SearchQuery;
  fuzzy(enabled?: boolean): SearchQuery;
  maxResults(n: number): SearchQuery;
  offset(n: number): SearchQuery;
  orderBy(field: "score" | "relevance" | "freshness"): SearchQuery;
  highlight(enabled?: boolean): SearchQuery;
}

export interface SuggestionQuery extends QueryBuilder<string[]> {
  fields(fields: string[]): SuggestionQuery;
  maxSuggestions(n: number): SuggestionQuery;
  fuzzy(enabled?: boolean): SuggestionQuery;
}

export interface EventQuery extends QueryBuilder<EventDTO[]> {
  type(type: string): EventQuery;
  since(timestamp: string): EventQuery;
  limit(n: number): EventQuery;
}

// ─── Version Negotiation ─────────────────────────────────────

export type VersionStrategy = "fixed" | "negotiate" | "latest";

export interface VersionConfig {
  readonly strategy: VersionStrategy;
  readonly preferredVersion: string | null;
  readonly fallbackVersion: string;
}
