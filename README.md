# KnowledgeOS

Knowledge Operating System — A Knowledge Object-based platform with layered architecture.

## Architecture

KnowledgeOS v1.0 — Architecture Freeze declared. See `specs/` for the complete specification.

## Repository Structure

```
knowledgeos/
├── docs/
│   ├── architecture/    — Architecture documentation
│   ├── adr/             — Architecture Decision Records
│   ├── rfc/             — Request for Comments
│   ├── implementation/  — Implementation reports
│   └── conformance/     — Conformance checklists
├── specs/               — Frozen v1.0 specification documents
├── kernel/              — Core platform (Kernel)
├── persistence/         — Persistence subsystem
├── graph/               — Knowledge Graph subsystem
├── search/              — Search & Indexing subsystem
├── plugins/             — Plugin / Domain SDK subsystem
├── api/                 — Public API
├── sdk/
│   ├── typescript/      — TypeScript SDK
│   ├── python/          — Python SDK
│   ├── swift/           — Swift SDK
│   ├── java/            — Java SDK
│   ├── go/              — Go SDK
│   └── rust/            — Rust SDK
├── tools/               — Development tooling
├── examples/            — Example applications
├── benchmarks/          — Performance benchmarks
├── tests/               — Cross-cutting tests
├── scripts/             — Build and CI scripts
└── packages/            — Shared packages
```

## Dependency Direction

```
Application → SDK → Public API → Kernel → Core Subsystems
```

The Kernel is the only project referenced by higher layers.

## Getting Started

```bash
# Install dependencies
npm install

# Build all packages
npm run build

# Run tests
npm test

# Run linting
npm run lint
```

## Development

See `docs/implementation/` for implementation reports and `docs/adr/` for architectural decisions.

## License

See `LICENSE` for details.
