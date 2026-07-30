# KnowledgeOS Architecture Overview

## v1.0 — Architecture Freeze

> **Navigation:** See [docs/index.md](../index.md) for the full documentation hub.
> For detailed specifications, see `specs/` in the repository root.

This document provides a high-level overview of the KnowledgeOS architecture.

## Layer Architecture

```
┌─────────────────────────────────────────────────────┐
│                  Application Code                    │
├─────────────────────────────────────────────────────┤
│                       SDK                            │
│  ┌──────────┐ ┌──────────┐ ┌──────────────────────┐ │
│  │ TypeScript│ │  Python  │ │  Swift / Java / ...  │ │
│  └──────────┘ └──────────┘ └──────────────────────┘ │
├─────────────────────────────────────────────────────┤
│                    Public API                        │
│  ┌──────────────────────────────────────────────┐   │
│  │           KnowledgeOS API Facade              │   │
│  └──────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────┤
│                      Kernel                         │
│  ┌──────────────────────────────────────────────┐   │
│  │  EventBus │ Lifecycle │ Dependency Injection  │   │
│  └──────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────┤
│                 Knowledge Object                    │
├─────────────────────────────────────────────────────┤
│             Knowledge Object Runtime                │
├─────────────────────────────────────────────────────┤
│              Knowledge Graph (Model)                │
├─────────────────────────────────────────────────────┤
│          Knowledge Graph Runtime (Execution)        │
├─────────────────────────────────────────────────────┤
│     ┌──────────────┬──────────────┬──────────────┐  │
│     │  Persistence  │    Search    │    Plugin    │  │
│     │  Subsystem    │  Subsystem   │  Subsystem   │  │
│     └──────────────┴──────────────┴──────────────┘  │
├─────────────────────────────────────────────────────┤
│                      Domains                        │
├─────────────────────────────────────────────────────┤
│                      Engines                        │
└─────────────────────────────────────────────────────┘
```

## Dependency Direction

```
Application → SDK → Public API → Kernel → Core Subsystems
```

The Kernel is the only project referenced by higher layers. Subsystems communicate via the EventBus — never directly.

## Core Principles

1. **Kernel as single execution authority** — All operations go through the Kernel
2. **EventBus for communication** — Subsystems never communicate directly
3. **Lifecycle-driven** — All components follow well-defined lifecycle states
4. **Validation at every layer** — Fail-fast, deterministic validation
5. **Result-based error handling** — Type-safe success/failure for all operations

## Specification Documents

| Phase | Subsystem | Documents |
|-------|-----------|-----------|
| 1–6 | Core Foundation | Kernel, KO, Runtime, Math Domain, Math Engine |
| 7 | Knowledge Graph | 7 documents |
| 8 | Persistence | 6 documents |
| 9 | Search & Indexing | 5 documents |
| 10 | Plugin / Domain SDK | 5 documents |
| 11 | Public API | 5 documents |
| 12 | SDK | 5 documents |

**Total: 33 specification documents — all approved, architecture frozen.**
