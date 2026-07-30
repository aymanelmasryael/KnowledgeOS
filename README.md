<div align="center">
  <img src="ael-logo.svg" alt="AEL Digital Studio" width="80">
  <br><br>
  <h1>KnowledgeOS</h1>
  <em>Knowledge Operating System</em>
  <br><br>
  <strong>v1.0.0-alpha.1</strong> — Foundation Cycle Complete
  <br>
  <strong>Created by Ayman Elmasry</strong><br>
  <em>AEL Digital Studio™</em>
  <br><br>
  <a href="#what-is-knowledgeos">What is it?</a> •
  <a href="#the-problem">The Problem</a> •
  <a href="#architecture-overview">Architecture</a> •
  <a href="#layers-explained">Layers</a> •
  <a href="#what-you-can-do-with-it">What You Can Do</a> •
  <a href="#quick-start">Quick Start</a> •
  <a href="#how-it-was-built">How It Was Built</a>
</div>

<br>

> **KnowledgeOS is an operating system for knowledge infrastructure — providing graph, search, persistence, plugins, and a unified developer SDK.**

<br>

<div align="center">

![Version](https://img.shields.io/badge/version-v1.0.0--alpha.1-0074FF?style=flat-square)
![Status](https://img.shields.io/badge/status-alpha-EB9E00?style=flat-square)
![License](https://img.shields.io/badge/license-AEL--Digital--Studio-555555?style=flat-square)
![Tests](https://img.shields.io/badge/tests-794%20passing-00B800?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square)
![Architecture](https://img.shields.io/badge/architecture-audited-0074FF?style=flat-square)

</div>

---

## What is KnowledgeOS?

KnowledgeOS is a **platform** for managing knowledge — not an app, not a database, not a note-taking tool.

Think of it like an operating system:

| OS | What it manages |
|----|----------------|
| Windows / Linux | Files, processes, memory, devices |
| **KnowledgeOS** | **Knowledge** — objects, relationships, search, plugins |

Just as an operating system provides foundational services that every application can use (file system, networking, processes), KnowledgeOS provides foundational services that every knowledge application needs:

- Store and retrieve knowledge objects
- Connect them in a graph of relationships
- Search across everything
- Extend functionality with plugins
- Do it all through a stable API and SDK

Instead of building these from scratch every time, you build **on top of** KnowledgeOS.

---

## The Problem

Every knowledge application (wiki, CMS, notebook, project manager, graph database, AI memory layer) builds the same things:

| Component | Every app rebuilds it |
|-----------|----------------------|
| Storage | Database schema, CRUD, migrations |
| Search | Index, query parser, ranker |
| Graph | Node/edge model, traversal |
| Plugins | Extension system, lifecycle |
| API | Routes, validation, errors |
| SDK | Client library, auth, pagination |

**KnowledgeOS provides all of these as a single, stable platform.** Applications become thin clients that use KnowledgeOS services. This means:

- ✅ **Faster development** — no need to rebuild infrastructure
- ✅ **Consistent behavior** — one storage layer, one search engine, one API contract
- ✅ **Extensible by design** — plugins add capabilities without modifying the core
- ✅ **Future-proof** — swap storage backends, add search algorithms, all without changing your code

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                     Application                          │
│              (your code, any framework)                  │
└────────────────────────┬────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────┐
│            TypeScript SDK (Layer 3)                      │
│  Fluent client, discovery, pagination, versioning        │
└────────────────────────┬────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────┐
│            Public API (Layer 2)                          │
│  27 operations, 29 error codes, contract validation      │
└────────────────────────┬────────────────────────────────┘
                         │
┌────────────────────────┼────────────────────────────────┐
│         ┌──────────────┼──────────────┐                  │
│         ▼              ▼              ▼                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────────┐           │
│  │ Graph    │  │ Search   │  │ Plugin Sys   │           │
│  │ Subsystem│  │ Subsystem│  │ Subsystem    │           │
│  └────┬─────┘  └────┬─────┘  └──────┬───────┘           │
│       │             │               │                   │
│  ┌────▼─────────────▼───────────────▼───────┐           │
│  │            Persistence                   │           │
│  │       (storage abstraction)              │           │
│  └────────────────┬────────────────────────┘           │
│  Layer 1          │                                     │
├───────────────────┼─────────────────────────────────────┤
│  Layer 0          │                                     │
│  ┌────────────────▼────────────────────────────────┐    │
│  │              Kernel                              │    │
│  │  EventBus · Logger · Config · Error System       │    │
│  │  Validation · Context · Registry · Timer         │    │
│  └─────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────┘
```

### The Rule

> Dependencies flow **downward only**.
>
> - Kernel knows about nothing outside itself.
> - Subsystems depend only on the Kernel.
> - The Public API depends only on Subsystems.
> - The SDK depends only on the Public API.
> - Applications depend only on the SDK.

No circular dependencies. No layer skipping. This is enforced by the architecture and verified by automated audits.

### Layer Responsibilities

| Layer | Responsibility |
|-------|---------------|
| **Kernel** | Core runtime services (events, errors, config, logging, context, validation, registry, timer) |
| **Persistence** | Data storage abstraction (pluggable backends) |
| **Graph** | Knowledge relationships (nodes, edges, traversal) |
| **Search** | Query, indexing, and relevance ranking |
| **Plugins** | Extensibility (lifecycle-managed add-ons) |
| **Public API** | Stable, versioned application contract |
| **SDK** | Developer experience (fluent client, discovery, pagination) |

---

## Layers Explained

### Layer 0: Kernel (Foundation)

**What it is:** The heart of the system. 8 components that everything else relies on.

| Component | What it does |
|-----------|-------------|
| **EventBus** | Publish/subscribe messaging between components |
| **Error System** | Structured error hierarchy (29 error codes) |
| **Config** | Centralized configuration management |
| **Logger** | Structured logging with levels |
| **Context** | Request-scoped metadata propagation |
| **Registry** | Component and plugin registration |
| **Validation** | Schema-based input validation |
| **Timer** | Timing and scheduling utilities |

**Tests:** 169

---

### Layer 1: Subsystems

#### Persistence

**What it is:** An abstraction layer over storage.

- Save and load knowledge objects
- Pluggable backends (in-memory now, SQLite/PostgreSQL/MongoDB later)
- No SQL or driver code leaks into other layers

**Tests:** 92

#### Graph

**What it is:** Knowledge represented as a graph of nodes and edges.

Instead of tables:
```
Person ──works_on──► Project ──uses──► Tool
```

You get:
```
getNode(id) → node with its relationships
traverse(startNode, depth) → subgraph
queryGraph(filter) → matching nodes
```

Relationships are first-class citizens, not foreign keys.

**Tests:** 101

#### Search & Indexing

**What it is:** Full-text search across all knowledge objects.

| Feature | What it means |
|---------|-------------|
| Full Text Search | Search across all text fields |
| BM25 Ranking | Relevance scoring (industry standard) |
| TF-IDF | Term frequency weighting |
| Fuzzy Search | Typo-tolerant matching |

**Tests:** 73

#### Plugin System

**What it is:** Extend KnowledgeOS without modifying the core.

Plugins have their own lifecycle:
```
Register → Initialize → Activate → Execute → Deactivate → Unregister
```

Example plugins you could build:
- Markdown renderer
- PDF importer/exporter
- AI embedding worker
- Custom notification system

**Tests:** 67

---

### Layer 2: Public API

**What it is:** The official contract. Every operation goes through here. Nothing accesses the kernel or subsystems directly.

| Capability | Operations |
|-----------|-----------|
| **Knowledge** | create, get, update, delete, list, query |
| **Graph** | getNode, createNode, updateNode, deleteNode, createEdge, deleteEdge, traverse, queryGraph |
| **Search** | search, index, reindex, suggest |
| **Plugin** | register, unregister, getStatus, list, configure, callOperation |
| **System** | health, describe, version |

All operations return structured errors (29 error codes), validated requests, and consistent response formats.

**Tests:** 167

---

### Layer 3: TypeScript SDK

**What it is:** The developer-friendly interface. Instead of raw HTTP calls, you get a fluent, typed client.

```typescript
// Before (raw HTTP)
const res = await fetch("/api/v1/graph/nodes/" + id);
const data = await res.json();

// With SDK
const node = await client.graph().getNode(id);
```

| Module | Purpose |
|--------|---------|
| KnowledgeClient | Main entry point (builder pattern) |
| knowledge() | Knowledge CRUD operations |
| graph() | Graph node/edge operations |
| search() | Search and indexing |
| plugin() | Plugin management |
| system() | Health, version, describe |
| discovery() | Platform capability discovery |

The SDK auto-detects API version, supports pagination, and provides full TypeScript types.

**Tests:** 125

---

## What You Can Do With It

### If you are a developer building a knowledge app:

```typescript
// Store anything
await client.knowledge().create({
  type: "document",
  title: "Architecture Decision Record",
  content: "...",
  tags: ["architecture", "adr"]
});

// Connect it
await client.graph().createEdge({
  sourceId: doc.id,
  targetId: project.id,
  relationship: "belongs_to"
});

// Find it later
const results = await client.search().search({
  query: "architecture decision",
  graphId: project.id
});

// Extend it
const plugin = await client.plugin().register({
  name: "ai-summarizer",
  version: "1.0.0",
  operations: ["summarize"]
});
```

### If you are a product owner:

- **Faster time to market** — your team focuses on your domain, not infrastructure
- **Stable foundation** — API contract is frozen; your integrations won't break
- **Extensible** — add features via plugins without touching the core
- **Future-proof** — swap storage, upgrade search, add capabilities — all behind the same API

### If you are an architect:

- **Clean separation** — layers with single responsibilities, one-way dependencies
- **Proven quality** — 794 tests, type-safe (TypeScript strict), lint-clean
- **Evidence-governed** — every decision justified by verified evidence, not assumptions
- **Auditable** — full stage reports, architecture audits, certification records

---

## Quick Start

### 1. Install

```bash
npm install @knowledgeos/sdk
```

### 2. Connect

```typescript
import { KnowledgeClient } from "@knowledgeos/sdk";

const client = KnowledgeClient.builder()
  .endpoint("https://api.knowledgeos.dev")
  .tokenAuth("your-api-token")
  .fixedVersion("v1")
  .build();
```

### 3. Use

```typescript
// Knowledge
const result = await client.knowledge().get("object-id");

// Graph
const node = await client.graph().getNode("node-id");
const subgraph = await client.graph().traverse("node-id", 2);

// Search
const results = await client.search().search({
  query: "your query",
  graphId: "graph-id",
});

// Discovery
const platform = await client.discovery().describe();
console.log(platform.operations); // 27 available operations
```

---

## Project Metrics

| Metric | Value |
|--------|-------|
| Source Files | 74 |
| Test Files | 55 |
| **Tests** | **794 / 794 passing** |
| Workspaces | 7 |
| TypeScript (`tsc --noEmit`) | ✅ Clean |
| ESLint | ✅ Clean |
| Architecture Audit | ✅ No circular dependencies ✅ One-way dependency flow |
| Public API Operations | 27 |
| Error Codes | 29 |
| Lifecycle Events | 8 |

---

## Project Roadmap

### v1.0.0-alpha.1 (Current) — Foundation Cycle

| Area | Status |
|------|--------|
| Kernel | ✅ 8 components, 169 tests |
| Persistence | ✅ In-memory backend, 92 tests |
| Graph | ✅ Node/edge model, 101 tests |
| Search | ✅ Full-text, BM25, TF-IDF, fuzzy, 73 tests |
| Plugin System | ✅ Lifecycle, registry, 67 tests |
| Public API | ✅ 27 operations, 29 error codes, 167 tests |
| TypeScript SDK | ✅ Fluent client, 125 tests |
| Architecture Audit | ✅ Complete |
| Certification | ✅ Granted |

### v1.1.0 (Future — Pending evidence)

| Area | Status |
|------|--------|
| Plugin Hot-Reload | 🔜 Requires verified community need |
| Advanced Query Language | 🔜 Requires verified community need |
| Webhook / Event Subscriptions | 🔜 Requires verified community need |
| PostgreSQL Backend | 🔜 Requires verified community need |
| Admin Dashboard | 🔜 Requires verified community need |

> 🧭 Nothing in v1.1 is planned — everything is **pending community evidence**.  
> See the [Engineering Charter](docs/ENGINEERING-CHARTER.md) for how new work is justified.

---

## How It Was Built

KnowledgeOS was not built by jumping into code. It followed a disciplined process:

```
1. Vision ────────── What are we building and why?
2. Methodology ───── How will we build it?
3. Requirements ──── What must it do?
4. Architecture ──── How is it structured?
5. Freeze ────────── Architecture and API locked before implementation
6. Implementation ── Build each layer (Kernel → Subsystems → API → SDK)
7. Testing ───────── 794 tests across all layers
8. Audit ─────────── Implementation audit, Architecture audit, Platform audit
9. Certification ─── Formal certification for public release
10. Release ──────── v1.0.0-alpha.1 published
```

### Engineering Charter

Three principles govern all future development:

> **1. No implementation without justified requirements.**
>
> **2. No requirements without verified evidence.**
>
> **3. No decision outranks evidence.**

Every future feature must be justified by actual usage data, not guesses.

Read the full charter: [ENGINEERING-CHARTER.md](docs/ENGINEERING-CHARTER.md)

---

## Current Status

```
Engineering Charter:   v1.0 Adopted
Foundation Cycle:      Closed
Operating State:       Operational

Engineering:           Closed (no active development)
Operations:            Active
Evidence Collection:   Active (begins after public release)

Next Cycle:            Pending verified community evidence
```

KnowledgeOS v1.0.0-alpha.1 is the **foundation**. It is complete, tested, audited, and certified. What comes next depends on what the community actually needs — verified through real usage.

---

## Documentation

| Resource | Link |
|----------|------|
| Architecture Specifications | [specs/](specs/) |
| Engineering Charter | [docs/ENGINEERING-CHARTER.md](docs/ENGINEERING-CHARTER.md) |
| Stage Reports | [docs/](docs/) |
| Architecture Decision Records | [docs/](docs/) |
| Audit Reports | [docs/](docs/) |

---

## Contributing

KnowledgeOS follows an evidence-governed engineering process. Before contributing:

1. **Open an issue first** — discuss your proposal before writing code
2. **Architectural changes require an ADR** — Architecture Decision Records must be reviewed and accepted
3. **Follow the Engineering Charter** — no implementation without justified requirements
4. **All features need evidence** — new capabilities must be justified by verified community need, not guesses
5. **Keep the layers clean** — no circular dependencies, no layer skipping

Read the full [Engineering Charter](docs/ENGINEERING-CHARTER.md) before contributing.

---

## License

© 2026 AEL Digital Studio — Ayman Elmasry. All rights reserved.

---

<div align="center">
  <sub>────────────────────────────────</sub>
  <br><br>
  <strong>KnowledgeOS</strong><br>
  <em>Designed and engineered by Ayman Elmasry</em>
  <br><br>
  <strong>AEL Digital Studio™</strong><br>
  <em>AEL Vision Framework v2.2</em><br>
  <em>AEL Prompt IP System v1.0</em>
  <br><br>
  <sub>© 2026 AEL Digital Studio — Ayman Elmasry. All rights reserved.</sub>
</div>
