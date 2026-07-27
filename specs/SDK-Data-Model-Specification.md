# Document 12.2 — SDK Data Model Specification

**Layer:** SDK  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** SDK-side data models — configuration, authentication, requests, responses, resources, errors, results, pagination, and serialization  
**Part of:** KnowledgeOS Architecture — SDK Layer  
**Depends On:** 12.1 (SDK Architecture), 11.2 (Public API Data Contracts), 11.4 (Public API Operations)

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [Data Model Principles](#2-data-model-principles)
3. [Configuration Models](#3-configuration-models)
4. [Authentication Models](#4-authentication-models)
5. [Request Wrapper Models](#5-request-wrapper-models)
6. [Response Wrapper Models](#6-response-wrapper-models)
7. [Resource Models](#7-resource-models)
8. [Error Hierarchy](#8-error-hierarchy)
9. [Result Type](#9-result-type)
10. [Pagination Models](#10-pagination-models)
11. [Transport Models](#11-transport-models)
12. [Logging and Tracing Models](#12-logging-and-tracing-models)
13. [SDK Metadata Models](#13-sdk-metadata-models)
14. [Serialization Rules](#14-serialization-rules)
15. [SDK Invariants](#15-sdk-invariants)

---

## 1. Purpose

This document defines the language-neutral data models used by all KnowledgeOS SDK implementations. These models represent the SDK-side contracts for configuration, authentication, requests, responses, resources, errors, and results. Each language implementation maps these models to native language constructs while preserving semantic equivalence.

---

## 2. Data Model Principles

| ID | Principle | Description |
|----|-----------|-------------|
| DM-1 | Canonical | Every SDK data structure has a single canonical definition in this document. |
| DM-2 | Language-Neutral | Models are defined in a language-neutral notation; each implementation maps to native constructs. |
| DM-3 | API-Aligned | SDK models map directly to API data contracts (11.2). |
| DM-4 | Type-Safe | Every model has explicit types for all fields. |
| DM-5 | Immutable | Resource models are immutable after creation. |
| DM-6 | Flat Over Nested | Models are flat where possible; nesting limited to one level. |
| DM-7 | Naming Convention | Models use PascalCase; fields use camelCase (TypeScript convention). |
| DM-8 | Nullable Explicit | Every field is either required or explicitly nullable. |

---

## 3. Configuration Models

### 3.1 SDK Configuration

```typescript
interface SDKConfiguration {
  baseUrl: string;
  apiVersion?: string;
  timeout?: number;
  maxRetries?: number;
  retryDelay?: number;
  maxRetryDelay?: number;
  headers?: Record<string, string>;
  transport?: TransportType;
  authentication?: AuthenticationConfiguration;
  logging?: LoggingConfiguration;
  tracing?: TracingConfiguration;
}

type TransportType = "http" | "websocket" | "in-process";
```

### 3.2 Configuration Fields

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `baseUrl` | `string` | Yes | — | Platform API base URL |
| `apiVersion` | `string` | No | `"1.0.0"` | Desired API version |
| `timeout` | `number` | No | `30000` | Default request timeout (ms) |
| `maxRetries` | `number` | No | `3` | Maximum retry attempts |
| `retryDelay` | `number` | No | `1000` | Initial retry delay (ms) |
| `maxRetryDelay` | `number` | No | `30000` | Maximum retry delay (ms) |
| `headers` | `Record<string, string>` | No | `{}` | Default headers for all requests |
| `transport` | `TransportType` | No | `"http"` | Transport type |
| `authentication` | `AuthenticationConfiguration` | No | — | Authentication settings |
| `logging` | `LoggingConfiguration` | No | — | Logging settings |
| `tracing` | `TracingConfiguration` | No | — | Tracing settings |

### 3.3 Configuration Defaults

| Parameter | Default | Range |
|-----------|---------|-------|
| `apiVersion` | `"1.0.0"` | Semver string |
| `timeout` | `30000` | 1000–300000 ms |
| `maxRetries` | `3` | 0–10 |
| `retryDelay` | `1000` | 100–10000 ms |
| `maxRetryDelay` | `30000` | 1000–60000 ms |
| `transport` | `"http"` | http, websocket, in-process |

---

## 4. Authentication Models

### 4.1 Authentication Configuration

```typescript
interface AuthenticationConfiguration {
  type: AuthenticationType;
  apiKey?: string;
  token?: string;
  credentials?: Credentials;
}

type AuthenticationType = "api_key" | "token" | "credentials" | "none";
```

### 4.2 Credentials

```typescript
interface Credentials {
  clientId: string;
  clientSecret: string;
}
```

### 4.3 Authentication Context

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

### 4.4 Authentication Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `type` | `AuthenticationType` | Yes | Authentication method |
| `apiKey` | `string` | Conditional | API key (required for api_key type) |
| `token` | `string` | Conditional | Bearer token (required for token type) |
| `credentials` | `Credentials` | Conditional | Client credentials (required for credentials type) |
| `clientId` | `string` | Yes | Client identifier |
| `clientSecret` | `string` | Yes | Client secret |

---

## 5. Request Wrapper Models

### 5.1 Base Request Wrapper

```typescript
interface RequestWrapper<T> {
  requestId: string;
  version: string;
  timestamp: string;
  auth: AuthenticationContext;
  options?: RequestOptions;
  body: T;
}

interface RequestOptions {
  timeout?: number;
  dryRun?: boolean;
  correlationId?: string;
  metadata?: Record<string, string>;
}
```

### 5.2 Request Wrapper Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `requestId` | `string` | Yes | Unique request identifier (auto-generated) |
| `version` | `string` | Yes | API version from configuration |
| `timestamp` | `string` | Yes | ISO 8601 timestamp (auto-generated) |
| `auth` | `AuthenticationContext` | Yes | Caller authentication context |
| `options` | `RequestOptions` | No | Request-specific options |
| `body` | `T` | Yes | Operation-specific request body |

### 5.3 Request Generation Rules

| Rule | Description |
|------|-------------|
| `requestId` is auto-generated | UUID v4, generated by the SDK |
| `version` is taken from configuration | Default: `"1.0.0"` |
| `timestamp` is auto-generated | ISO 8601 UTC, generated at request time |
| `auth` is populated from authentication config | Caller constructs or SDK auto-populates |
| `body` is the operation-specific payload | Maps to 11.4 operation input schemas |

---

## 6. Response Wrapper Models

### 6.1 Base Response Wrapper

```typescript
interface ResponseWrapper<T> {
  requestId: string;
  status: ResponseStatus;
  result?: T;
  error?: SDKError;
  timestamp: string;
  duration: number;
  metadata?: Record<string, string>;
}

type ResponseStatus = "success" | "error" | "partial" | "not_implemented";
```

### 6.2 Response Wrapper Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `requestId` | `string` | Yes | Echo of the request ID |
| `status` | `ResponseStatus` | Yes | Operation result status |
| `result` | `T` | Conditional | Operation result (present on success/partial) |
| `error` | `SDKError` | Conditional | Error details (present on error) |
| `timestamp` | `string` | Yes | ISO 8601 timestamp of the response |
| `duration` | `number` | Yes | Processing duration in milliseconds |
| `metadata` | `Record<string, string>` | No | Additional response metadata |

### 6.3 Response Rules

| Rule | Description |
|------|-------------|
| `result` and `error` are mutually exclusive | Never both present |
| `result` is present on `success` and `partial` | May be partial data on `partial` |
| `error` is present on `error` | Always present on error status |
| `duration` is non-negative | Processing time in milliseconds |
| `requestId` echoes the request | For correlation |

---

## 7. Resource Models

### 7.1 Knowledge Object

```typescript
interface KnowledgeObject {
  id: string;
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
  targetId: string;
  edgeType: string;
  direction: "incoming" | "outgoing";
}
```

### 7.2 Knowledge Object List

```typescript
interface KnowledgeObjectList {
  items: KnowledgeObject[];
  pagination: PaginationResponse;
  filters?: FilterSpec[];
  sort?: SortSpec[];
}
```

### 7.3 Graph Node

```typescript
interface GraphNode {
  id: string;
  type: string;
  domain: string;
  data: Record<string, unknown>;
  metadata: KnowledgeObjectMetadata;
  degree: number;
  created: string;
  updated: string;
}
```

### 7.4 Graph Edge

```typescript
interface GraphEdge {
  id: string;
  sourceId: string;
  targetId: string;
  type: string;
  weight: number;
  metadata: Record<string, unknown>;
  created: string;
}
```

### 7.5 Graph Traversal

```typescript
interface GraphTraversal {
  rootId: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  depth: number;
  pathCount: number;
  paths: GraphPath[];
}

interface GraphPath {
  nodes: string[];
  edges: string[];
  weight: number;
}
```

### 7.6 Graph Neighbor

```typescript
interface GraphNeighbor {
  nodeId: string;
  neighbors: GraphNeighborItem[];
  total: number;
}

interface GraphNeighborItem {
  id: string;
  type: string;
  edgeType: string;
  direction: "incoming" | "outgoing";
  weight: number;
}
```

### 7.7 Graph Statistics

```typescript
interface GraphStats {
  nodeCount: number;
  edgeCount: number;
  domainCount: number;
  typeCount: number;
  density: number;
  avgDegree: number;
  connectedComponents: number;
}
```

### 7.8 Search Result

```typescript
interface SearchResult {
  query: string;
  items: SearchResultItem[];
  pagination: PaginationResponse;
  took: number;
  suggestions?: string[];
}

interface SearchResultItem {
  id: string;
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

### 7.9 Search Suggest

```typescript
interface SearchSuggest {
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

### 7.10 Search Count

```typescript
interface SearchCount {
  query: string;
  count: number;
  indexId: string;
}
```

### 7.11 Event Subscription

```typescript
interface EventSubscription {
  subscriptionId: string;
  eventType: string;
  filter?: EventFilter;
  status: SubscriptionStatus;
  createdAt: string;
  expiresAt?: string;
}

type SubscriptionStatus = "active" | "paused" | "expired" | "cancelled";

interface EventFilter {
  source?: string;
  domain?: string;
  metadata?: Record<string, string>;
}
```

### 7.12 Event Message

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

### 7.13 Domain Descriptor

```typescript
interface DomainDescriptor {
  id: string;
  name: string;
  version: string;
  description: string;
  capabilities: string[];
  operations: DomainOperationDescriptor[];
  status: DomainStatus;
}

type DomainStatus = "registered" | "active" | "inactive" | "error";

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

### 7.14 Domain Operation Result

```typescript
interface DomainOperationResult {
  domainId: string;
  operation: string;
  output: Record<string, unknown>;
  metadata: Record<string, string>;
  duration: number;
}
```

### 7.15 System Health

```typescript
interface HealthStatus {
  status: HealthState;
  components: ComponentHealth[];
  timestamp: string;
  uptime: number;
}

type HealthState = "healthy" | "degraded" | "unhealthy";

interface ComponentHealth {
  name: string;
  status: HealthState;
  message?: string;
  lastChecked: string;
}
```

### 7.16 Platform Status

```typescript
interface PlatformStatus {
  status: PlatformState;
  kernel: KernelStatus;
  subsystems: SubsystemStatus[];
  domains: DomainStatusInfo[];
  engines: EngineStatusInfo[];
  uptime: number;
}

type PlatformState = "initializing" | "ready" | "degraded" | "read_only" | "shutting_down";

interface KernelStatus {
  status: HealthState;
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
  status: HealthState;
  message?: string;
}

interface DomainStatusInfo {
  id: string;
  name: string;
  status: DomainStatus;
}

interface EngineStatusInfo {
  id: string;
  name: string;
  domain: string;
  status: HealthState;
}
```

### 7.17 Capabilities

```typescript
interface Capabilities {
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
  domainId: string;
  name: string;
  capabilities: string[];
  operations: string[];
}
```

### 7.18 Version Info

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

---

## 8. Error Hierarchy

### 8.1 Error Base

```typescript
interface SDKError {
  code: string;
  message: string;
  category: ErrorCategory;
  severity: ErrorSeverity;
  details?: ErrorDetail[];
  suggestion?: string;
  documentation?: string;
  requestId?: string;
  timestamp?: string;
}

type ErrorCategory = "validation" | "authentication" | "authorization" | "not_found" | "conflict" | "rate_limit" | "network" | "timeout" | "internal" | "not_implemented" | "serialization";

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

### 8.3 Typed Error Hierarchy

```text
SDKError (base)
  ├── ValidationError
  ├── AuthenticationError
  ├── AuthorizationError
  ├── NotFoundError
  ├── ConflictError
  ├── RateLimitError
  ├── NetworkError
  ├── TimeoutError
  ├── InternalError
  ├── NotImplementedError
  └── SerializationError
```

### 8.4 Error Type Mapping

| SDK Error Type | API Error Category | Description |
|----------------|-------------------|-------------|
| `ValidationError` | `validation` | Request structure or parameter errors |
| `AuthenticationError` | `authentication` | Authentication failures |
| `AuthorizationError` | `authorization` | Authorization failures |
| `NotFoundError` | `not_found` | Resource not found |
| `ConflictError` | `conflict` | Resource conflict |
| `RateLimitError` | `rate_limit` | Rate limit exceeded |
| `NetworkError` | — (SDK-specific) | Network connectivity errors |
| `TimeoutError` | — (SDK-specific) | Request timeout errors |
| `InternalError` | `internal` | Internal platform or SDK errors |
| `NotImplementedError` | `not_implemented` | Operation not implemented |
| `SerializationError` | — (SDK-specific) | Serialization/deserialization errors |

### 8.5 Error Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `code` | `string` | Yes | Unique error code |
| `message` | `string` | Yes | Human-readable description |
| `category` | `ErrorCategory` | Yes | Error category |
| `severity` | `ErrorSeverity` | Yes | Error severity |
| `details` | `ErrorDetail[]` | No | Field-level error details |
| `suggestion` | `string` | No | Suggested fix |
| `documentation` | `string` | No | Documentation URL |
| `requestId` | `string` | No | Correlation ID |
| `timestamp` | `string` | No | Error timestamp |

---

## 9. Result Type

### 9.1 Result Definition

```typescript
type Result<T> = Success<T> | Failure;

interface Success<T> {
  ok: true;
  value: T;
  response: ResponseWrapper<T>;
}

interface Failure {
  ok: false;
  error: SDKError;
  response?: ResponseWrapper<never>;
}
```

### 9.2 Result Usage

```typescript
// Success case
const result = await client.knowledge.get({ id: "..." });
if (result.ok) {
  console.log(result.value.id);
}

// Failure case
if (!result.ok) {
  console.error(result.error.code);
}
```

### 9.3 Result Rules

| Rule | Description |
|------|-------------|
| Every operation returns a `Result<T>` | Type-safe success/failure handling |
| `ok` is `true` on success | Indicates successful operation |
| `ok` is `false` on failure | Indicates operation failure |
| `value` is present on success | The operation result |
| `error` is present on failure | The typed error |
| `response` is always present | The raw API response (for debugging) |

---

## 10. Pagination Models

### 10.1 Pagination Request

```typescript
interface PaginationRequest {
  page?: number;
  pageSize?: number;
  cursor?: string;
}
```

### 10.2 Pagination Response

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

### 10.3 Sort Specification

```typescript
interface SortSpec {
  field: string;
  direction: SortDirection;
}

type SortDirection = "asc" | "desc";
```

### 10.4 Filter Specification

```typescript
interface FilterSpec {
  field: string;
  operator: FilterOperator;
  value: FilterValue;
}

type FilterOperator = "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "contains" | "startsWith" | "endsWith" | "in" | "notIn";

type FilterValue = string | number | boolean | string[] | number[];
```

---

## 11. Transport Models

### 11.1 Transport Configuration

```typescript
interface HTTPTransportConfiguration {
  baseUrl: string;
  headers?: Record<string, string>;
  keepAlive?: boolean;
  maxConcurrentRequests?: number;
}

interface WebSocketTransportConfiguration {
  url: string;
  reconnect?: boolean;
  reconnectDelay?: number;
  maxReconnectAttempts?: number;
}

interface InProcessTransportConfiguration {
  apiKey?: string;
}
```

### 11.2 Transport Selection Rules

| Rule | Description |
|------|-------------|
| Transport is selected at configuration time | Via `SDKConfiguration.transport` |
| Transport configuration is transport-specific | HTTP, WebSocket, or In-Process settings |
| Transport selection does not affect the API surface | Same Client class, same operations |
| Transport adapters are internal | Not exposed to application code |

---

## 12. Logging and Tracing Models

### 12.1 Logging Configuration

```typescript
interface LoggingConfiguration {
  level: LogLevel;
  destination: LogDestination;
  format?: LogFormat;
}

type LogLevel = "debug" | "info" | "warn" | "error" | "none";

type LogDestination = "console" | "file" | "custom";

type LogFormat = "text" | "json";
```

### 12.2 Tracing Configuration

```typescript
interface TracingConfiguration {
  enabled: boolean;
  propagateCorrelationId?: boolean;
  generateTraceId?: boolean;
}
```

### 12.3 Log Entry

```typescript
interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  requestId?: string;
  correlationId?: string;
  duration?: number;
  metadata?: Record<string, string>;
}
```

---

## 13. SDK Metadata Models

### 13.1 SDK Metadata

```typescript
interface SDKMetadata {
  version: string;
  apiVersion: string;
  platform: string;
  transport: TransportType;
  language: string;
  userAgent: string;
}
```

### 13.2 Metadata Rules

| Rule | Description |
|------|-------------|
| SDK metadata is included in request headers | For platform diagnostics |
| `user-agent` follows standard format | `KnowledgeOS-SDK/{version} ({language})` |
| Metadata does not contain secrets | Only operational information |
| Metadata is auto-generated by the SDK | Not configurable by application code |

---

## 14. Serialization Rules

### 14.1 Supported Formats

| Format | Description | Default |
|--------|-------------|---------|
| JSON | Standard JSON serialization | Yes |
| MessagePack | Binary serialization | Optional |
| CBOR | Compact binary serialization | Optional |

### 14.2 Serialization Rules

| Rule | Description |
|------|-------------|
| JSON is the default format | All SDKs must support JSON |
| Field names use camelCase | Consistent with API contracts |
| Timestamps are ISO 8601 | Consistent with API contracts |
| Numbers are IEEE 754 | Consistent with API contracts |
| Null is distinct from undefined | Null means "explicitly absent" |
| Unknown fields are ignored | Forward compatibility |

### 14.3 Language-Specific Mapping

| Language | JSON Mapping | Binary Optional |
|----------|-------------|-----------------|
| TypeScript | JSON.parse / JSON.stringify | msgpack npm package |
| Python | json module | msgpack package |
| Swift | Codable protocol | SwiftMsgPack package |
| Java | Jackson | Jackson MessagePack |
| Go | encoding/json | msgpack package |
| Rust | serde_json | rmp-serde package |

---

## 15. SDK Invariants

### 15.1 Configuration Invariants

| ID | Invariant |
|----|-----------|
| INV-CF-1 | `baseUrl` MUST be a valid URL. |
| INV-CF-2 | `apiVersion` MUST follow semantic versioning format. |
| INV-CF-3 | `timeout` MUST be positive if specified. |
| INV-CF-4 | `maxRetries` MUST be non-negative if specified. |
| INV-CF-5 | `retryDelay` MUST be positive if specified. |

### 15.2 Authentication Invariants

| ID | Invariant |
|----|-----------|
| INV-AU-1 | `type` MUST be one of the defined authentication types. |
| INV-AU-2 | `apiKey` MUST be provided if `type` is `api_key`. |
| INV-AU-3 | `token` MUST be provided if `type` is `token`. |
| INV-AU-4 | `credentials` MUST be provided if `type` is `credentials`. |
| INV-AU-5 | Authentication configuration MUST NOT contain secrets in plain text logs. |

### 15.3 Request Invariants

| ID | Invariant |
|----|-----------|
| INV-RQ-1 | Every request MUST have a unique `requestId`. |
| INV-RQ-2 | `requestId` MUST be auto-generated as UUID v4. |
| INV-RQ-3 | `version` MUST match the configured API version. |
| INV-RQ-4 | `timestamp` MUST be ISO 8601 UTC. |
| INV-RQ-5 | `body` MUST conform to the operation's input schema. |

### 15.4 Response Invariants

| ID | Invariant |
|----|-----------|
| INV-RS-1 | Every response MUST be wrapped in `ResponseWrapper`. |
| INV-RS-2 | `result` and `error` MUST be mutually exclusive. |
| INV-RS-3 | `duration` MUST be non-negative. |
| INV-RS-4 | `requestId` MUST echo the request ID. |
| INV-RS-5 | Responses MUST be deserializable to the expected type. |

### 15.5 Error Invariants

| ID | Invariant |
|----|-----------|
| INV-ER-1 | Every error MUST have a non-empty `code`. |
| INV-ER-2 | Every error MUST have a non-empty `message`. |
| INV-ER-3 | Every error MUST have a valid `category`. |
| INV-ER-4 | Every error MUST have a valid `severity`. |
| INV-ER-5 | SDK-specific errors (Network, Timeout, Serialization) MUST be added to the base hierarchy. |

### 15.6 Result Invariants

| ID | Invariant |
|----|-----------|
| INV-RE-1 | Every operation MUST return a `Result<T>`. |
| INV-RE-2 | `ok` MUST be `true` on success and `false` on failure. |
| INV-RE-3 | `value` MUST be present only when `ok` is `true`. |
| INV-RE-4 | `error` MUST be present only when `ok` is `false`. |
| INV-RE-5 | `response` SHOULD be present for debugging. |

### 15.7 Serialization Invariants

| ID | Invariant |
|----|-----------|
| INV-SR-1 | JSON MUST be the default serialization format. |
| INV-SR-2 | Unknown fields MUST be ignored during deserialization. |
| INV-SR-3 | Null values MUST be preserved during serialization. |
| INV-SR-4 | Empty arrays and objects MUST be preserved. |
| INV-SR-5 | Timestamps MUST be serialized as ISO 8601 strings. |
