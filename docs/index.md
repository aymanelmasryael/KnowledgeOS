# KnowledgeOS Documentation

KnowledgeOS is a knowledge operating system — a platform for managing knowledge objects, their relationships, search, and extensibility through a layered architecture.

## Getting Started

| Guide | Description |
|-------|-------------|
| [Getting Started](getting-started.md) | Clone, install, build, and run your first example |
| [Quick Start](getting-started.md#quick-start) | Minimal code example to verify the platform works |
| [Architecture Overview](architecture/README.md) | Layered architecture and dependency rules |

## Platform Components

| Component | Guide | Specification | Source |
|-----------|-------|---------------|--------|
| Kernel | [kernel.md](kernel.md) | [specs/Kernel-Specification.md](../specs/Kernel-Specification.md) | [kernel/src/](../kernel/src/) |
| Persistence | [persistence.md](persistence.md) | [specs/Persistence-*.md](../specs/) | [persistence/src/](../persistence/src/) |
| Graph | [graph.md](graph.md) | [specs/Knowledge-Graph-*.md](../specs/) | [graph/src/](../graph/src/) |
| Search | [search.md](search.md) | [specs/Search-*.md](../specs/) | [search/src/](../search/src/) |
| Plugin System | [plugins.md](plugins.md) | [specs/Plugin-*.md](../specs/) | [plugins/src/](../plugins/src/) |
| Public API | [api.md](api.md) | [specs/Public-API-*.md](../specs/) | [api/src/](../api/src/) |
| TypeScript SDK | [sdk.md](sdk.md) | [specs/SDK-*.md](../specs/) | [sdk/typescript/src/](../sdk/typescript/src/) |

## Examples

| Example | Description |
|---------|-------------|
| [Quickstart Demo](../examples/quickstart.ts) | Full platform tour: kernel, graph, search, API, SDK |
| [01-basic](../examples/01-basic.ts) | Kernel boot, lifecycle, DI, configuration |
| [02-graph](../examples/02-graph.ts) | Knowledge Graph: nodes, edges, traversal, path finding |
| [03-search](../examples/03-search.ts) | Search: indexing, querying, fuzzy search, suggestions |
| [04-events](../examples/04-events.ts) | EventBus: publish/subscribe, priorities, error isolation |
| [05-plugin](../examples/05-plugin.ts) | Plugin system: install, lifecycle, capabilities |
| [06-sdk](../examples/06-sdk.ts) | SDK client: builder, in-memory transport, all operations |
| [07-full-workflow](../examples/07-full-workflow.ts) | Complete workflow combining all 7 subsystems |

## Engineering

| Document | Description |
|----------|-------------|
| [Engineering Charter](ENGINEERING-CHARTER.md) | Principles governing all development |
| [Governance](governance.md) | ADR and RFC process |
| [Conformance Checklist](conformance/checklist.md) | Architecture conformance verification |
| [Architecture Freeze (ADR 0001)](adr/0001-architecture-freeze.md) | First architecture decision record |

## Generated API Reference

A complete HTML API Reference generated from TypeScript source via TypeDoc is available at [docs/api/index.html](api/index.html). It covers all 7 workspaces: Kernel, Persistence, Graph, Search, Plugins, Public API, and TypeScript SDK with full type hierarchy, search, and navigation.

Regenerate with:

```bash
npm run docs:api
```

## Project Status

| Status | Detail |
|--------|--------|
| Version | v1.0.0-alpha.1 |
| Cycle | Foundation — Closed |
| Mode | Operational |
| Next | Pending verified community evidence |

---

See also: [specs/](../specs/) for detailed technical specifications.
