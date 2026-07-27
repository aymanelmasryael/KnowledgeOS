# AEL KnowledgeOS — Kernel Specification v1.0

**Document Status:** Approved  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** Ayman Elmasry  
**Scope:** Phase 1 — Kernel Architecture Only

---

## 1. Purpose

This document defines the official architectural specification for the AEL KnowledgeOS Kernel. It serves as the single source of truth for all future development. No code may override or contradict this specification without a formal amendment.

The Kernel is not a product. It is an infrastructure layer that enables knowledge modules to operate inside a unified runtime environment.

---

## 2. System Overview

```
┌─────────────────────────────────────────────────┐
│                   KERNEL                        │
│                                                 │
│  Boot → Initialize → Register → Load →          │
│  Validate → Start → Ready → Suspend →           │
│  Resume → Shutdown                              │
│                                                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐     │
│  │  Core    │  │  Domain  │  │  System  │     │
│  │ Engines  │  │ Engines  │  │ Engines  │     │
│  └──────────┘  └──────────┘  └──────────┘     │
│                                                 │
│           EventBus (Communication Hub)          │
└─────────────────────────────────────────────────┘
```

---

## 3. Kernel Responsibilities

The Kernel is solely responsible for:

| Responsibility | Description |
|---|---|
| Boot Sequence | Orchestrating the complete startup lifecycle |
| Engine Lifecycle | Managing init, start, pause, resume, stop, shutdown for all engines |
| Communication Routing | Directing messages between engines via EventBus |
| Registry Management | Maintaining the central registry of all engines and components |
| Settings Management | Providing global configuration access |
| Theme Management | Applying and toggling visual themes |
| Module Orchestration | Loading, activating, and deactivating knowledge modules |
| Plugin Management | Installing and uninstalling extensions |
| Logging | Centralized logging across all engines |
| Error Boundary | Catching and routing errors from engines |

### 3.1 What the Kernel MUST NOT Do

| Prohibition | Reason |
|---|---|
| Contain domain-specific logic | Domain logic belongs in Domain Engines |
| Directly instantiate engines | Engines are created via Factory or Manifest (Phase 2+) |
| Store application data | Data belongs in StorageEngine or StateManager |
| Render content | Rendering belongs in Renderer |
| Communicate with external APIs | Network calls belong in dedicated engines |
| Contain UI components | UI belongs in the Renderer and module layers |

---

## 4. Engine Categories

### 4.1 Core Engines

Infrastructure engines that provide system-wide services. They have no knowledge of domain content.

| Engine | Responsibility |
|---|---|
| EventBus | Publish/subscribe message routing |
| Logger | System-wide logging with levels |
| Settings | Global configuration store |
| ThemeManager | Theme application and toggling |
| Router | URL-based module navigation |
| StateManager | Centralized state with subscriptions |
| Registry | Central component registry |
| Loader | Module/plugin loading lifecycle |
| ModuleManager | Knowledge module lifecycle |
| PluginManager | Plugin extension system |
| Renderer | DOM rendering and UI updates |

### 4.2 Domain Engines

Engines that manage specific knowledge domains. In Phase 1, these are placeholders with defined interfaces.

| Engine | Future Responsibility |
|---|---|
| KnowledgeEngine | Knowledge storage, retrieval, and management |
| GraphEngine | Relationship mapping and graph traversal |
| SearchEngine | Full-text and semantic search |
| VisualizationEngine | Data visualization rendering |
| StorageEngine | Data persistence and retrieval |

### 4.3 System Engines (Phase 2+)

Engines that manage cross-cutting concerns.

| Engine | Future Responsibility |
|---|---|
| SecurityEngine | Authentication, authorization, encryption |
| NetworkEngine | API calls, WebSocket, offline support |
| CacheEngine | In-memory caching, invalidation |
| MigrationEngine | Data and schema migration |
| AnalyticsEngine | Usage tracking and metrics |

---

## 5. Engine Lifecycle

Every engine, regardless of category, MUST implement the following lifecycle interface:

```
initialize()
    ↓
boot()
    ↓
ready()
    ↓
[running]
    ↓
pause()        ← optional, triggered by system event
    ↓
resume()       ← optional, triggered by system event
    ↓
stop()
    ↓
shutdown()
```

### 5.1 Lifecycle States

| State | Description |
|---|---|
| `created` | Engine instance exists but not initialized |
| `initialized` | Engine has set up internal state |
| `booted` | Engine has completed boot-time configuration |
| `ready` | Engine is prepared to receive commands |
| `running` | Engine is actively processing |
| `paused` | Engine is suspended but retains state |
| `stopped` | Engine has halted processing |
| `shutdown` | Engine has released all resources |

### 5.2 Lifecycle Rules

1. Every lifecycle method MUST be idempotent — calling it twice must not cause side effects.
2. An engine MUST NOT proceed to the next state without Kernel authorization.
3. An engine in `paused` state MUST be resumable without re-initialization.
4. An engine in `shutdown` state MUST NOT be reused — a new instance must be created.
5. Lifecycle transitions MUST be logged by the Kernel.

---

## 6. Communication Rules

### 6.1 The EventBus Principle

Engines MUST NOT communicate directly with each other. All inter-engine communication MUST go through the EventBus.

```
Engine A  →  EventBus  →  Engine B
```

### 6.2 Event Naming Convention

All events MUST follow this pattern:

```
<engine>:<action>
```

Examples:
- `kernel:ready`
- `module:activated`
- `settings:changed`
- `loader:error`
- `renderer:rendered`

### 6.3 Event Data Contract

Every event MUST include a data object. Even if empty:

```javascript
this.eventBus.emit('engine:action', { /* data */ });
```

### 6.4 Kernel Communication

The Kernel MAY communicate with engines directly through method calls for lifecycle management. This is the only exception to the EventBus rule.

---

## 7. Registry Protocol

### 7.1 Registration

Every engine and component MUST be registered in the Registry before it can be used by other components.

```javascript
registry.register('EngineName', instance, {
    type: 'core' | 'domain' | 'system',
    version: '1.0',
    status: 'active'
});
```

### 7.2 Retrieval

Engines retrieve other components ONLY through the Registry:

```javascript
const engine = registry.get('KnowledgeEngine');
```

### 7.3 Future: Engine Manifest

In Phase 2+, registration will be driven by a manifest file rather than manual registration calls.

---

## 8. Error Handling

### 8.1 Error Boundary

The Kernel acts as the system-wide error boundary. Engine errors MUST be routed through the EventBus:

```javascript
this.eventBus.emit('engine:error', { engine: 'name', error: err });
```

### 8.2 Error Levels

| Level | Action |
|---|---|
| `warn` | Log and continue |
| `error` | Log, notify Kernel, engine may degrade |
| `fatal` | Log, Kernel initiates shutdown of affected engine |

### 8.3 Error Recovery

The Kernel MAY attempt to restart a failed engine by cycling through:

```
shutdown → reinitialize → boot → start
```

If recovery fails after 3 attempts, the engine is marked as `failed` and excluded from the system.

---

## 9. Versioning

### 9.1 Kernel Version

Format: `MAJOR.MINOR.PATCH`

- **MAJOR:** Breaking architectural changes
- **MINOR:** New engines or significant lifecycle changes
- **PATCH:** Bug fixes, non-breaking improvements

### 9.2 API Version

The Kernel exposes a versioned API. External modules MUST target a specific API version.

### 9.3 Specification Version

This document. Updated when the architecture changes, independent of code version.

---

## 10. File Responsibilities

| File | Role | Contains |
|---|---|---|
| `index.html` | Knowledge Runtime | Shell, Header, Sidebar, Runtime Viewport, Status Bar, Overlay, Dialog |
| `styles.css` | Design System Kernel | CSS Variables, Design Tokens, Typography, Spacing, Grid, Layers, Motion |
| `app.js` | System Kernel | All Engine classes, Kernel class, Boot sequence |

---

## 11. Prohibited Items

The following MUST NOT exist in the Kernel layer:

- [ ] Domain-specific content (articles, data, facts)
- [ ] External library dependencies
- [ ] Hardcoded UI strings
- [ ] API keys or secrets
- [ ] Business logic
- [ ] Database queries
- [ ] Network requests
- [ ] File system operations (except via StorageEngine)
- [ ] Direct DOM manipulation (except via Renderer)
- [ ] Engine-to-engine direct calls

---

## 12. Future Phases Reference

| Phase | Scope | Dependency |
|---|---|---|
| Phase 1 | Kernel Architecture | None |
| Phase 2 | Knowledge Object Specification | Phase 1 approved |
| Phase 3 | First Domain Engine (Mathematics) | Phase 2 approved |
| Phase 4 | Graph Engine Implementation | Phase 2 approved |
| Phase 5 | Search Engine Implementation | Phase 3, 4 approved |

---

## 13. Amendment Process

Any change to this specification requires:

1. A formal proposal describing the architectural change
2. Justification for why the current specification is insufficient
3. Impact analysis on existing engines
4. Approval before code implementation begins

---

## 14. Sign-Off

This specification is the foundation of AEL KnowledgeOS. All future development must conform to it unless formally amended.

**Phase 1 Status:** COMPLETE  
**Kernel Version:** 1.0  
**Next Phase:** Knowledge Object Specification
