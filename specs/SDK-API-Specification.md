# Document 12.4 — SDK API Specification

**Layer:** SDK  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** SDK public interfaces — client classes, operation groups, fluent APIs, async/sync contracts, streaming, and convenience methods  
**Part of:** KnowledgeOS Architecture — SDK Layer  
**Depends On:** 12.1 (SDK Architecture), 12.2 (SDK Data Model), 12.3 (SDK Runtime), 11.4 (Public API Operations)

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [API Design Principles](#2-api-design-principles)
3. [Client Interface](#3-client-interface)
4. [Knowledge Operations Interface](#4-knowledge-operations-interface)
5. [Graph Operations Interface](#5-graph-operations-interface)
6. [Search Operations Interface](#6-search-operations-interface)
7. [Event Operations Interface](#7-event-operations-interface)
8. [Domain Operations Interface](#8-domain-operations-interface)
9. [System Operations Interface](#9-system-operations-interface)
10. [Fluent API Patterns](#10-fluent-api-patterns)
11. [Async/Sync Contracts](#11-asyncsync-contracts)
12. [Streaming Support](#12-streaming-support)
13. [Convenience Methods](#13-convenience-methods)
14. [Builder Patterns](#14-builder-patterns)
15. [API Invariants](#15-api-invariants)

---

## 1. Purpose

This document defines the public SDK interfaces that application developers use to interact with KnowledgeOS. It specifies the client classes, operation groups, method signatures, fluent APIs, async/sync contracts, streaming support, and convenience methods. The SDK API mirrors the Public API operations (11.4) while following language-native conventions.

---

## 2. API Design Principles

| ID | Principle | Description |
|----|-----------|-------------|
| AP-1 | Mirrors Public API | SDK methods map 1:1 to API operations (11.4). |
| AP-2 | Language-Native | Method signatures follow target language conventions. |
| AP-3 | Type-Safe | All methods have explicit input and output types. |
| AP-4 | Async-First | Async is the default; sync is available where appropriate. |
| AP-5 | Result-Based | Methods return `Result<T>` by default; exceptions are optional. |
| AP-6 | Fluent | Builder patterns provide ergonomic API construction. |
| AP-7 | Discoverable | Methods and parameters are self-documenting. |
| AP-8 | Minimal | The API surface is minimal; no redundant methods. |

---

## 3. Client Interface

### 3.1 KnowledgeOSClient

The main entry point for all SDK operations.

```typescript
interface KnowledgeOSClient {
  readonly knowledge: KnowledgeOperations;
  readonly graph: GraphOperations;
  readonly search: SearchOperations;
  readonly event: EventOperations;
  readonly domain: DomainOperations;
  readonly system: SystemOperations;

  readonly metadata: SDKMetadata;

  connect(): Promise<Result<void>>;
  dispose(): Promise<void>;
  isConnected(): boolean;
}
```

### 3.2 Client Factory

```typescript
interface KnowledgeOSClientFactory {
  create(configuration: SDKConfiguration): KnowledgeOSClient;
}
```

### 3.3 Client Usage

```typescript
// Creation
const client = KnowledgeOSClientFactory.create({
  baseUrl: "https://api.knowledgeos.dev",
  authentication: { type: "api_key", apiKey: "..." },
});

// Connection
await client.connect();

// Usage
const result = await client.knowledge.get({ id: "..." });

// Cleanup
await client.dispose();
```

### 3.4 Client Rules

| Rule | Description |
|------|-------------|
| Client is created via factory | Not instantiated directly |
| Client must be connected before use | `connect()` must complete |
| Client must be disposed after use | Prevents resource leaks |
| Client properties are read-only | Operation groups are immutable |
| Client is thread-safe | Safe for concurrent use |

---

## 4. Knowledge Operations Interface

### 4.1 KnowledgeOperations

```typescript
interface KnowledgeOperations {
  create(input: KnowledgeCreateInput): Promise<Result<KnowledgeObject>>;
  get(input: KnowledgeGetInput): Promise<Result<KnowledgeObject>>;
  update(input: KnowledgeUpdateInput): Promise<Result<KnowledgeObject>>;
  delete(input: KnowledgeDeleteInput): Promise<Result<KnowledgeDeleteResult>>;
  list(input?: KnowledgeListInput): Promise<Result<KnowledgeObjectList>>;
  query(input: KnowledgeQueryInput): Promise<Result<KnowledgeObjectList>>;
}
```

### 4.2 Input Types

```typescript
interface KnowledgeCreateInput {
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

interface KnowledgeGetInput {
  id: string;
}

interface KnowledgeUpdateInput {
  id: string;
  data?: Record<string, unknown>;
  metadata?: {
    tags?: string[];
    author?: string;
    source?: string;
    confidence?: number;
  };
  expectedVersion?: number;
}

interface KnowledgeDeleteInput {
  id: string;
}

interface KnowledgeListInput {
  filters?: FilterSpec[];
  sort?: SortSpec[];
  pagination?: PaginationRequest;
}

interface KnowledgeQueryInput {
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

### 4.3 Usage Examples

```typescript
// Create
const created = await client.knowledge.create({
  type: "concept",
  domain: "mathematics",
  data: { name: "Derivative", definition: "..." },
});

// Get
const result = await client.knowledge.get({ id: "550e8400-..." });

// Update
const updated = await client.knowledge.update({
  id: "550e8400-...",
  data: { definition: "Updated definition" },
  expectedVersion: 3,
});

// List
const list = await client.knowledge.list({
  filters: [{ field: "domain", operator: "eq", value: "mathematics" }],
  sort: [{ field: "created", direction: "desc" }],
  pagination: { page: 1, pageSize: 20 },
});
```

---

## 5. Graph Operations Interface

### 5.1 GraphOperations

```typescript
interface GraphOperations {
  addNode(input: GraphAddNodeInput): Promise<Result<GraphNode>>;
  getNode(input: GraphGetNodeInput): Promise<Result<GraphNode>>;
  addEdge(input: GraphAddEdgeInput): Promise<Result<GraphEdge>>;
  traverse(input: GraphTraverseInput): Promise<Result<GraphTraversal>>;
  getNeighbors(input: GraphGetNeighborsInput): Promise<Result<GraphNeighbor>>;
  getStats(): Promise<Result<GraphStats>>;
}
```

### 5.2 Input Types

```typescript
interface GraphAddNodeInput {
  type: string;
  domain: string;
  data: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

interface GraphGetNodeInput {
  nodeId: string;
}

interface GraphAddEdgeInput {
  sourceId: string;
  targetId: string;
  type: string;
  weight?: number;
  metadata?: Record<string, unknown>;
}

interface GraphTraverseInput {
  rootId: string;
  depth?: number;
  edgeTypes?: string[];
  direction?: "outgoing" | "incoming" | "both";
  maxNodes?: number;
}

interface GraphGetNeighborsInput {
  nodeId: string;
  direction?: "outgoing" | "incoming" | "both";
  edgeTypes?: string[];
  pagination?: PaginationRequest;
}
```

### 5.3 Usage Examples

```typescript
// Add node
const node = await client.graph.addNode({
  type: "concept",
  domain: "mathematics",
  data: { name: "Derivative" },
});

// Traverse
const traversal = await client.graph.traverse({
  rootId: node.value.id,
  depth: 3,
  edgeTypes: ["related_to", "depends_on"],
});
```

---

## 6. Search Operations Interface

### 6.1 SearchOperations

```typescript
interface SearchOperations {
  search(input: SearchSearchInput): Promise<Result<SearchResult>>;
  suggest(input: SearchSuggestInput): Promise<Result<SearchSuggest>>;
  count(input: SearchCountInput): Promise<Result<SearchCount>>;
}
```

### 6.2 Input Types

```typescript
interface SearchSearchInput {
  query: string;
  indexId?: string;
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

interface SearchSuggestInput {
  query: string;
  indexId?: string;
  maxSuggestions?: number;
}

interface SearchCountInput {
  query: string;
  indexId?: string;
  filters?: FilterSpec[];
}
```

### 6.3 Usage Examples

```typescript
// Search
const results = await client.search.search({
  query: "derivative calculus",
  options: { fuzzy: true, highlight: true },
});

// Suggest
const suggestions = await client.search.suggest({
  query: "deriv",
  maxSuggestions: 5,
});

// Count
const count = await client.search.count({
  query: "mathematics",
});
```

---

## 7. Event Operations Interface

### 7.1 EventOperations

```typescript
interface EventOperations {
  subscribe(input: EventSubscribeInput): Promise<Result<EventSubscription>>;
  unsubscribe(input: EventUnsubscribeInput): Promise<Result<EventUnsubscribeResult>>;
  publish(input: EventPublishInput): Promise<Result<EventPublishResult>>;
  on(eventType: string, handler: EventHandler): EventSubscription;
  off(subscriptionId: string): void;
}
```

### 7.2 Input Types

```typescript
interface EventSubscribeInput {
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

interface EventUnsubscribeInput {
  subscriptionId: string;
}

interface EventPublishInput {
  eventType: string;
  data: Record<string, unknown>;
  metadata?: Record<string, string>;
}

type EventHandler = (event: EventMessage) => void;
```

### 7.3 Event Subscription Result

```typescript
interface EventSubscription {
  subscriptionId: string;
  eventType: string;
  filter?: EventFilter;
  status: SubscriptionStatus;
  createdAt: string;
  expiresAt?: string;
}

interface EventUnsubscribeResult {
  subscriptionId: string;
  cancelled: boolean;
}

interface EventPublishResult {
  eventId: string;
  published: boolean;
  subscriberCount: number;
}
```

### 7.4 Usage Examples

```typescript
// Subscribe
const subscription = await client.event.subscribe({
  eventType: "knowledge.object.created",
  filter: { domain: "mathematics" },
});

// Event handler (language-specific)
client.event.on("knowledge.object.created", (event) => {
  console.log("New object:", event.data);
});

// Publish
const published = await client.event.publish({
  eventType: "custom.event",
  data: { message: "Hello" },
});

// Unsubscribe
await client.event.unsubscribe({
  subscriptionId: subscription.value.subscriptionId,
});
```

---

## 8. Domain Operations Interface

### 8.1 DomainOperations

```typescript
interface DomainOperations {
  list(): Promise<Result<DomainListResult>>;
  execute(input: DomainExecuteInput): Promise<Result<DomainOperationResult>>;
  describe(domainId: string): Promise<Result<DomainDescriptor>>;
}
```

### 8.2 Input Types

```typescript
interface DomainExecuteInput {
  domainId: string;
  operation: string;
  input: Record<string, unknown>;
}

interface DomainListResult {
  items: DomainDescriptor[];
  total: number;
}
```

### 8.3 Usage Examples

```typescript
// List domains
const domains = await client.domain.list();

// Describe domain
const descriptor = await client.domain.describe("math-domain-id");

// Execute domain operation
const result = await client.domain.execute({
  domainId: "math-domain-id",
  operation: "calculate_derivative",
  input: { expression: "x^2", variable: "x" },
});
```

---

## 9. System Operations Interface

### 9.1 SystemOperations

```typescript
interface SystemOperations {
  health(): Promise<Result<HealthStatus>>;
  status(): Promise<Result<PlatformStatus>>;
  capabilities(): Promise<Result<Capabilities>>;
  version(): Promise<Result<VersionInfo>>;
}
```

### 9.2 Usage Examples

```typescript
// Health check
const health = await client.system.health();

// Platform status
const status = await client.system.status();

// Capabilities
const capabilities = await client.system.capabilities();

// Version
const version = await client.system.version();
```

---

## 10. Fluent API Patterns

### 10.1 Query Builder

```typescript
// Fluent query construction
const results = await client.knowledge
  .query()
  .where("domain", "eq", "mathematics")
  .where("type", "eq", "concept")
  .sortBy("created", "desc")
  .page(1, 20)
  .execute();
```

### 10.2 Search Builder

```typescript
// Fluent search construction
const results = await client.search
  .search()
  .query("derivative calculus")
  .fuzzy(0.8)
  .highlight()
  .sortBy("score", "desc")
  .page(1, 20)
  .execute();
```

### 10.3 Graph Builder

```typescript
// Fluent graph traversal
const traversal = await client.graph
  .traverse()
  .from("root-node-id")
  .depth(3)
  .edgeTypes("related_to", "depends_on")
  .direction("outgoing")
  .maxNodes(100)
  .execute();
```

### 10.4 Fluent Rules

| Rule | Description |
|------|-------------|
| Builders are immutable | Each method returns a new builder |
| Builders are lazy | Execution happens on `execute()` |
| Builders are type-safe | Method chaining is validated at compile time |
| Builders support both sync and async | `.execute()` returns `Result<T>` |
| Builders mirror operation inputs | Same parameters, different syntax |

---

## 11. Async/Sync Contracts

### 11.1 Async-First

All operations are async by default:

```typescript
// Async (default)
const result = await client.knowledge.get({ id: "..." });
```

### 11.2 Sync Variants

Sync variants are available for languages that support blocking:

```typescript
// Sync (optional)
const result = client.knowledge.getSync({ id: "..." });
```

### 11.3 Async Rules

| Rule | Description |
|------|-------------|
| Async is the default | All methods return `Promise<Result<T>>` |
| Sync is optional | Available where language supports blocking |
| Sync methods are suffixed with `Sync` | e.g., `getSync`, `createSync` |
| Sync methods block until complete | No partial results |
| Sync methods are thread-safe | Safe for concurrent use |

### 11.4 Language-Specific Async Patterns

| Language | Async Pattern | Sync Pattern |
|----------|---------------|--------------|
| TypeScript | `async/await` | Blocking variant |
| Python | `async/await` | Blocking variant |
| Swift | `async/await` | Blocking variant |
| Java | `CompletableFuture` | Blocking variant |
| Go | `goroutines + channels` | Blocking variant |
| Rust | `async/await` | Blocking variant |

---

## 12. Streaming Support

### 12.1 Streaming Operations

| Operation | Streaming Support |
|-----------|-------------------|
| `event.on()` | Yes — event stream |
| `search.search()` | Optional — result stream |
| `knowledge.list()` | Optional — result stream |
| `graph.traverse()` | Optional — node stream |

### 12.2 Stream Interface

```typescript
interface Stream<T> {
  on(event: "data", handler: (item: T) => void): Stream<T>;
  on(event: "error", handler: (error: SDKError) => void): Stream<T>;
  on(event: "end", handler: () => void): Stream<T>;
  close(): void;
}
```

### 12.3 Streaming Rules

| Rule | Description |
|------|-------------|
| Streaming is optional | Not all operations support streaming |
| Streams are closeable | Must be closed to release resources |
| Streams emit `data`, `error`, `end` events | Standard event model |
| Streams are async | Data events are asynchronous |
| Streams support backpressure | Consumer controls flow |

---

## 13. Convenience Methods

### 13.1 Knowledge Convenience

```typescript
interface KnowledgeOperations {
  // Convenience
  exists(id: string): Promise<Result<boolean>>;
  count(filters?: FilterSpec[]): Promise<Result<number>>;
  createOrUpdate(input: KnowledgeCreateInput & { id?: string }): Promise<Result<KnowledgeObject>>;
}
```

### 13.2 Graph Convenience

```typescript
interface GraphOperations {
  // Convenience
  hasNode(nodeId: string): Promise<Result<boolean>>;
  hasEdge(sourceId: string, targetId: string, edgeType: string): Promise<Result<boolean>>;
  shortestPath(sourceId: string, targetId: string): Promise<Result<GraphPath>>;
}
```

### 13.3 Search Convenience

```typescript
interface SearchOperations {
  // Convenience
  searchFirst(query: string): Promise<Result<SearchResultItem | null>>;
  searchAll(query: string): Promise<Result<SearchResultItem[]>>;
}
```

### 13.4 Convenience Rules

| Rule | Description |
|------|-------------|
| Convenience methods are additive | They don't replace core operations |
| Convenience methods use core operations | Implemented on top of base operations |
| Convenience methods are optional | Implementations may omit them |
| Convenience methods follow naming conventions | Clear, descriptive names |

---

## 14. Builder Patterns

### 14.1 Configuration Builder

```typescript
interface SDKConfigurationBuilder {
  baseUrl(url: string): SDKConfigurationBuilder;
  apiVersion(version: string): SDKConfigurationBuilder;
  timeout(ms: number): SDKConfigurationBuilder;
  maxRetries(count: number): SDKConfigurationBuilder;
  apiKey(key: string): SDKConfigurationBuilder;
  token(token: string): SDKConfigurationBuilder;
  transport(type: TransportType): SDKConfigurationBuilder;
  build(): SDKConfiguration;
}
```

### 14.2 Builder Usage

```typescript
const config = SDKConfigurationBuilder.create()
  .baseUrl("https://api.knowledgeos.dev")
  .apiVersion("1.0.0")
  .timeout(30000)
  .maxRetries(3)
  .apiKey("my-api-key")
  .build();

const client = KnowledgeOSClientFactory.create(config);
```

### 14.3 Builder Rules

| Rule | Description |
|------|-------------|
| Builder is created via static method | `create()` or `builder()` |
| Each method returns the builder | For method chaining |
| `build()` produces the immutable configuration | No further modifications |
| Builder is single-use | Create a new builder for new configurations |
| Builder validates on `build()` | Throws/returns error for invalid config |

---

## 15. API Invariants

### 15.1 Client Invariants

| ID | Invariant |
|----|-----------|
| INV-CL-1 | The client MUST be created via factory method. |
| INV-CL-2 | The client MUST be connected before making requests. |
| INV-CL-3 | The client MUST be disposed after use. |
| INV-CL-4 | Operation group properties MUST be read-only. |
| INV-CL-5 | The client MUST be thread-safe. |

### 15.2 Method Invariants

| ID | Invariant |
|----|-----------|
| INV-MT-1 | Every method MUST return `Result<T>` (or `Promise<Result<T>>`). |
| INV-MT-2 | Every method MUST map to exactly one API operation. |
| INV-MT-3 | Method input types MUST match API operation input schemas. |
| INV-MT-4 | Method output types MUST match API operation output schemas. |
| INV-MT-5 | Method names MUST be stable within a MINOR version. |

### 15.3 Builder Invariants

| ID | Invariant |
|----|-----------|
| INV-BD-1 | Builders MUST be immutable during chaining. |
| INV-BD-2 | `build()` MUST validate the configuration. |
| INV-BD-3 | `build()` MUST return an immutable configuration. |
| INV-BD-4 | Builders MUST be single-use. |

### 15.4 Streaming Invariants

| ID | Invariant |
|----|-----------|
| INV-ST-1 | Streams MUST emit `data`, `error`, and `end` events. |
| INV-ST-2 | Streams MUST be closeable. |
| INV-ST-3 | Streams MUST support backpressure. |
| INV-ST-4 | Stream errors MUST be typed SDK errors. |

### 15.5 Convenience Invariants

| ID | Invariant |
|----|-----------|
| INV-CV-1 | Convenience methods MUST use core operations internally. |
| INV-CV-2 | Convenience methods MUST be additive, not replacing core operations. |
| INV-CV-3 | Convenience methods MUST follow naming conventions. |
