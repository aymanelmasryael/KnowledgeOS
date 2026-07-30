# Getting Started

## Prerequisites

- Node.js >= 22.0.0
- npm >= 10.0.0

## Installation

```bash
git clone https://github.com/aymanelmasryael/KnowledgeOS.git
cd KnowledgeOS
npm install
npm run build
```

## Verify Installation

Run the full test suite to verify everything works:

```bash
npm test
```

Expected output: 794 tests passing across 7 workspaces.

## Run the Demo

```bash
npm start
```

This runs the [quickstart example](../examples/quickstart.ts) which demonstrates:

1. Kernel boot with lifecycle management
2. Service registration and dependency injection
3. EventBus publish/subscribe
4. Knowledge Graph (nodes, edges, traversal)
5. Public API self-description
6. SDK client with in-memory transport

## Quick Start

Create a file `app.ts`:

```typescript
import { KnowledgeClient } from "@knowledgeos/sdk";

const client = KnowledgeClient.builder()
  .endpoint("https://api.knowledgeos.dev")
  .tokenAuth("your-token")
  .fixedVersion("v1")
  .build();

// Knowledge operations
const result = await client.knowledge().get("object-id");

// Graph operations
const node = await client.graph().getNode("node-id");

// Search
const results = await client.search().search({
  query: "your query",
  graphId: "graph-id",
});

// Platform discovery
const platform = await client.discovery().describe();
```

> **Note:** The SDK is not yet published to npm. To use it, either:
> - Clone the repository and use workspace references
> - Run `npm run build` and reference the `dist/` output directly

## Architecture Overview

KnowledgeOS uses a 4-layer architecture:

```
Application
    ↓
TypeScript SDK (Layer 3)
    ↓
Public API (Layer 2)
    ↓
Subsystems (Layer 1) — Graph, Search, Persistence, Plugins
    ↓
Kernel (Layer 0) — EventBus, DI, Config, Errors, Lifecycle
```

Dependencies flow downward only. No circular dependencies. No layer skipping.
