# TypeScript SDK

The SDK (Layer 3) is the developer-friendly interface to KnowledgeOS. Instead of raw HTTP calls, you get a fluent, typed client.

## Current Status

Only the TypeScript SDK is implemented. SDK stubs for Go, Java, Python, Rust, and Swift were removed in v1.0.0-alpha.1 — they will be added when justified by community evidence.

## Architecture

```
KnowledgeClient (builder pattern)
    ↓
DefaultSDKTransport
    ↓
TransportAdapter (interface)
    ↓
FetchTransportAdapter (HTTP)
InMemoryTransportAdapter (testing)
```

The SDK is a thin binding — no business logic, no re-validation, no contract duplication.

## Modules

| Module | Purpose |
|--------|---------|
| `KnowledgeClient` | Main entry point — builder pattern with fluent configuration |
| `knowledge()` | Knowledge CRUD: create, get, update, delete, list, exists, bulk_create, search_by_properties |
| `graph()` | Graph operations: getNode, addNode, addEdge, deleteNode, traverse, findPath |
| `search()` | Search: query, suggest, indexBuild, indexClear |
| `events()` | Events: emit, subscribe, unsubscribe, listTypes |
| `system()` | System: status, describe, shutdown |
| `discovery()` | Platform capability discovery — `describe()` returns all operations, contracts, errors |
| `version()` | Version negotiation — auto-detection or fixed version |

## Key Features

- **Fluent builder**: `KnowledgeClient.builder().endpoint(...).tokenAuth(...).build()`
- **Version negotiation**: Auto-detect API version or pin to a specific version
- **Pagination**: `CursorIterator` for paginated results
- **Serialization**: Type-safe JSON serialization with round-trip verification
- **In-memory transport**: For testing and development without a running server

## Usage

```typescript
import { KnowledgeClient } from "@knowledgeos/sdk";

const client = KnowledgeClient.builder()
  .endpoint("https://api.knowledgeos.dev")
  .tokenAuth("your-api-token")
  .fixedVersion("v1")
  .build();

// Knowledge
const result = await client.knowledge().get("id");

// Graph
const node = await client.graph().getNode("id");

// Search
const results = await client.search().search({
  query: "knowledge",
  graphId: "graph-id",
});

// Discovery
const platform = await client.discovery().describe();
```

## Tests

125 tests across 11 test files.

## Specifications

- [SDK Architecture](../specs/SDK-Architecture-Specification.md)
- [SDK Data Model](../specs/SDK-Data-Model-Specification.md)
- [SDK Runtime](../specs/SDK-Runtime-Specification.md)
- [SDK API](../specs/SDK-API-Specification.md)
- [SDK Validation](../specs/SDK-Validation-Specification.md)
