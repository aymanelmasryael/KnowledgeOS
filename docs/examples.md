# Examples

## Running Examples

All examples are in the [examples/](../examples/) directory.

### Prerequisites

```bash
npm install
npm run build
```

### Quickstart Demo

```bash
npm start
```

This runs `examples/quickstart.ts` — a concise tour of the entire platform:
Kernel → Graph → Search → Public API → SDK.

### Standalone Examples

| # | Script | Topic | Run |
|---|--------|-------|-----|
| 01 | `examples/01-basic.ts` | Kernel boot, lifecycle, DI, configuration | `npm run example:basic` |
| 02 | `examples/02-graph.ts` | Knowledge Graph: nodes, edges, transactions, traversal, path finding | `npm run example:graph` |
| 03 | `examples/03-search.ts` | Search: index building, full-text query, fuzzy search, suggestions | `npm run example:search` |
| 04 | `examples/04-events.ts` | EventBus: publish/subscribe, priorities, error isolation | `npm run example:events` |
| 05 | `examples/05-plugin.ts` | Plugin system: install, lifecycle, capabilities, context proxies | `npm run example:plugin` |
| 06 | `examples/06-sdk.ts` | SDK client: builder, in-memory transport, knowledge/graph/search/events operations | `npm run example:sdk` |
| 07 | `examples/07-full-workflow.ts` | **Full workflow** combining all 7 subsystems | `npm run example:full` |

Run any example directly with:

```bash
npx tsx examples/02-graph.ts
```

### What Each Example Covers

**01-basic**: Kernel creation, `run()` lifecycle, `registerService()`, `register()`/`resolve()` DI, `getStats()`, graceful `stop()`.

**02-graph**: `KnowledgeGraphAPI.init()` → `activate()`, participant registration, transaction lifecycle (`beginTransaction` → mutations → `commit`), `getNodes()`, `getNeighbors()`, `traversal()` (BFS), `path()` (shortest path).

**03-search**: `SearchAPI.initialize()` with `GraphReadAdapter`, `search()` with filters and fuzzy options, `suggest()` auto-complete, `count()`, `health()`/`statistics()`.

**04-events**: Standalone `EventBus` with priorities, async handlers, error isolation (one bad handler doesn't crash others), unsubscribe, `clear()`.

**05-plugin**: `PluginAPI.install()` with `PluginManifest`, lifecycle (`load` → `initialize` → `activate`), `PluginContext` proxies (logger, eventBus, search), suspend/resume, `shutdown()`.

**06-sdk**: `KnowledgeClient.builder()` configuration, `InMemoryTransportAdapter`, `knowledge().create()/get()/list()`, `graph().getNode()/traverse()`, `search().search()/suggest()`, `events().list()`, `system().health()`.

**07-full-workflow**: All 7 subsystems working together: Kernel services → Graph with transactions → Search index → Persistence snapshot → EventBus events → Public API handlers → Plugin activation → SDK client → graceful shutdown.

## Writing New Examples

Each example should:

1. Be a standalone `.ts` file in `examples/`
2. Import from workspace packages via relative paths (e.g. `../kernel/src/index.js`)
3. Have a comment header explaining what it demonstrates
4. Handle errors gracefully with a clear error message
5. Print structured output so the user can follow what's happening
6. Clean up resources (stop kernel, shutdown search, etc.)

Example skeleton:

```typescript
import { Kernel } from "../kernel/src/index.js";

async function main() {
  const kernel = new Kernel({ config: { appName: "My Example" } });
  await kernel.run();

  // Demonstrate a feature

  await kernel.stop();
}

main().catch((err) => {
  console.error("Example failed:", err);
  process.exit(1);
});
```

Add a new npm script for your example in `package.json` under the `example:*` convention.
