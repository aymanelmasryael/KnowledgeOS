# Document 10.1 — Plugin Architecture Specification

**Layer:** Plugin / Domain SDK  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** Plugin architectural boundaries, responsibilities, principles, and constraints  
**Part of:** KnowledgeOS Architecture — Plugin / Domain SDK Layer  
**Depends On:** Kernel Specification, 7.1 (Graph Architecture), 7.3 (Graph Runtime), 9.1 (Search Architecture)

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [Architectural Position](#2-architectural-position)
3. [Design Principles](#3-design-principles)
4. [Plugin Types](#4-plugin-types)
5. [Component Model](#5-component-model)
6. [Responsibilities](#6-responsibilities)
7. [Non-Responsibilities](#7-non-responsibilities)
8. [Layer Relationships](#8-layer-relationships)
9. [Design Constraints](#9-design-constraints)
10. [Integration Points](#10-integration-points)
11. [Capability Model](#11-capability-model)
12. [Plugin Manifest](#12-plugin-manifest)
13. [Future Extensibility](#13-future-extensibility)

---

## 1. Purpose

This document defines the architectural boundaries, responsibilities, and design principles of the Plugin / Domain SDK subsystem within KnowledgeOS. It specifies how external extensions integrate with the platform while preserving isolation, lifecycle management, capability negotiation, and security boundaries.

---

## 2. Architectural Position

### 2.1 Layer Diagram

```text
┌─────────────────────────────────────────────────────┐
│                      Kernel                         │
│  ┌───────────────────────────────────────────────┐  │
│  │            Plugin Manager (Core Engine)        │  │
│  └───────────────────────────────────────────────┘  │
├─────────────────────────────────────────────────────┤
│                 Knowledge Object                    │
├─────────────────────────────────────────────────────┤
│             Knowledge Object Runtime                │
├─────────────────────────────────────────────────────┤
│              Knowledge Graph (Model)                │
├─────────────────────────────────────────────────────┤
│          Knowledge Graph Runtime (Execution)        │
├─────────────────────────────────────────────────────┤
│                      Domains                        │
│  ┌────────────┬────────────┬────────────────────┐  │
│  │ Mathematics│  Physics   │       ...          │  │
│  └────────────┴────────────┴────────────────────┘  │
├─────────────────────────────────────────────────────┤
│                      Engines                        │
│  ┌────────────┬────────────┬────────────────────┐  │
│  │ Math Engine│Physics Eng │       ...          │  │
│  └────────────┴────────────┴────────────────────┘  │
├──────────────────────┬──────────────────────────────┤
│                      │                              │
│   ┌──────────────────┴──────────────────┐          │
│   │         Plugin / Extension Layer      │          │
│   │                                      │          │
│   │  ┌─────────────┐  ┌──────────────┐  │          │
│   │  │  Domain       │  │   Service    │  │          │
│   │  │  Plugins      │  │   Plugins    │  │          │
│   │  └─────────────┘  └──────────────┘  │          │
│   │                                      │          │
│   │  ┌─────────────┐  ┌──────────────┐  │          │
│   │  │  Engine       │  │   Widget     │  │          │
│   │  │  Plugins      │  │   Plugins    │  │          │
│   │  └─────────────┘  └──────────────┘  │          │
│   │                                      │          │
│   └──────────────────────────────────────┘          │
│                      │                              │
├──────────────────────┴──────────────────────────────┤
│                    Plugin SDK                        │
│  ┌──────────────────────────────────────────────┐   │
│  │  Interfaces │ Base Classes │ Utilities        │   │
│  └──────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────┘
```

### 2.2 Positional Rules

| Rule | Description |
|------|-------------|
| Plugins sit **below** the Kernel | The Kernel manages plugin lifecycle |
| Plugins sit **above** the Plugin SDK | Plugins implement SDK interfaces |
| Plugins sit **alongside** Domains and Engines | Plugins may extend Domains or provide new capabilities |
| Plugins depend on **platform services** through the SDK | Plugins never access internal APIs directly |
| The Kernel **owns** plugin lifecycle | Plugins cannot self-register or self-unregister |

---

## 3. Design Principles

| ID | Principle | Description |
|----|-----------|-------------|
| PP-1 | Plugins Are Isolated | Each plugin runs in its own isolation boundary. Plugins cannot access the internal state of other plugins or the platform. |
| PP-2 | Plugins Are Declarative | Plugins declare their capabilities, dependencies, and requirements through a manifest. |
| PP-3 | Plugins Are Lifecycle-Managed | The Kernel controls plugin lifecycle: install, initialize, activate, deactivate, uninstall. |
| PP-4 | Plugins Communicate Through Events | All cross-plugin and plugin-to-platform communication goes through the EventBus. |
| PP-5 | Plugins Are Capability-Gated | Plugins may only access platform capabilities they have been explicitly granted. |
| PP-6 | Plugins Are Versioned | Every plugin has a semantic version that determines compatibility. |
| PP-7 | Plugins Are Removable | Plugins can be uninstalled without affecting the platform or other plugins. |
| PP-8 | Plugins Do Not Bypass the Graph Runtime | All graph mutations go through the Graph Runtime's Mutation Pipeline. |

---

## 4. Plugin Types

### 4.1 Plugin Categories

| Category | Description | Examples |
|----------|-------------|----------|
| **Domain Plugin** | Defines a new knowledge domain with its own types, rules, and relationships | Chemistry, Biology, Music Theory |
| **Engine Plugin** | Provides computation, analysis, or transformation capabilities for a domain | Chemical Reaction Engine, Protein Folding Engine |
| **Service Plugin** | Provides infrastructure services (storage, networking, caching) | Cloud Storage Service, Authentication Service |
| **Widget Plugin** | Provides UI components for visualization or interaction | 3D Molecule Viewer, Graph Visualizer |

### 4.2 Plugin Type Rules

- Each plugin must declare exactly one type.
- A plugin's type determines which SDK interfaces it must implement.
- A plugin's type determines which platform capabilities it may request.
- Domain Plugins may register new Knowledge Object types with the Runtime.
- Engine Plugins may register with the Graph Runtime as participants.
- Service Plugins may expose capabilities to other plugins through the EventBus.
- Widget Plugins may subscribe to rendering events and produce visual output.

---

## 5. Component Model

### 5.1 High-Level Component Diagram

```text
┌─────────────────────────────────────────────────────────┐
│                  Plugin / Extension Layer                 │
│                                                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │              Plugin Manager                       │   │
│  │                                                   │   │
│  │  ┌──────────────┐  ┌─────────────────────────┐  │   │
│  │  │  Plugin        │  │  Capability Registry     │  │   │
│  │  │  Registry      │  │                          │  │   │
│  │  └──────────────┘  └─────────────────────────┘  │   │
│  │                                                   │   │
│  │  ┌──────────────┐  ┌─────────────────────────┐  │   │
│  │  │  Lifecycle    │  │  Security Policy         │  │   │
│  │  │  Controller   │  │  Enforcer                │  │   │
│  │  └──────────────┘  └─────────────────────────┘  │   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │              Plugin SDK                            │   │
│  │                                                   │   │
│  │  ┌──────────────┐  ┌─────────────────────────┐  │   │
│  │  │  IDomain       │  │  IEngine                 │  │   │
│  │  │  Plugin        │  │  Plugin                  │  │   │
│  │  └──────────────┘  └─────────────────────────┘  │   │
│  │                                                   │   │
│  │  ┌──────────────┐  ┌─────────────────────────┐  │   │
│  │  │  IService     │  │  IWidget                 │  │   │
│  │  │  Plugin       │  │  Plugin                  │  │   │
│  │  └──────────────┘  └─────────────────────────┘  │   │
│  │                                                   │   │
│  │  ┌──────────────────────────────────────────┐    │   │
│  │  │  PluginContext (sandboxed environment)     │    │   │
│  │  └──────────────────────────────────────────┘    │   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

### 5.2 Component Responsibilities

| Component | Responsibility |
|-----------|---------------|
| **Plugin Manager** | Coordinates plugin lifecycle: install, initialize, activate, deactivate, uninstall |
| **Plugin Registry** | Tracks installed plugins, their state, and metadata |
| **Capability Registry** | Maps plugins to their granted capabilities |
| **Lifecycle Controller** | Enforces lifecycle state transitions and guards |
| **Security Policy Enforcer** | Enforces isolation boundaries and permission checks |
| **Plugin SDK** | Provides interfaces, base classes, and utilities for plugin development |
| **PluginContext** | Provides a sandboxed environment for plugin execution |

---

## 6. Responsibilities

| Responsibility | Description |
|----------------|-------------|
| **Plugin Discovery** | Discover and load plugin manifests |
| **Plugin Installation** | Install plugins and register them with the platform |
| **Plugin Lifecycle** | Manage lifecycle transitions (install → init → activate → deactivate → uninstall) |
| **Capability Negotiation** | Negotiate and grant capabilities based on plugin manifests and platform policy |
| **Security Enforcement** | Enforce isolation boundaries and permission checks |
| **Event Routing** | Route events between plugins and platform services |
| **Dependency Resolution** | Resolve plugin dependencies and load order |
| **Version Management** | Manage plugin versioning and compatibility checks |

---

## 7. Non-Responsibilities

| Non-Responsibility | Owner | Reason |
|--------------------|-------|--------|
| Graph mutations | Graph Runtime (7.3) | Plugins mutate through the Graph Runtime, not directly |
| Knowledge Object creation | Knowledge Object Runtime | Plugins create objects through the Runtime |
| Search indexing | Search Subsystem (9.1) | Plugins emit events; Search indexes automatically |
| Data persistence | Persistence Subsystem (8.1) | Plugins delegate persistence to the platform |
| Inter-plugin communication | EventBus | Plugins communicate through events, not direct calls |
| Plugin code loading | Kernel Module System | The Kernel loads plugin code; the Plugin Manager manages lifecycle |
| UI rendering | Widget Plugins | Widget Plugins handle their own rendering |

---

## 8. Layer Relationships

### 8.1 Dependency Graph

```text
Kernel
  ↓
Plugin Manager
  ↓
Plugin SDK
  ↓
Plugins (Domain, Engine, Service, Widget)
  ↓
Platform Services (Runtime, Graph, Search, Persistence)
```

### 8.2 Relationship Rules

| Rule | Description |
|------|-------------|
| Plugins depend on the Plugin SDK | Plugins implement SDK interfaces |
| Plugins depend on platform services through the SDK | Plugins never access internal APIs |
| The Plugin Manager depends on the Kernel | The Kernel controls plugin lifecycle |
| The Kernel does NOT depend on Plugins | Plugins are optional extensions |
| Plugins do NOT depend on other Plugins | Inter-plugin communication goes through the EventBus |
| Plugins do NOT depend on the Graph directly | All graph access goes through the Graph Runtime |

---

## 9. Design Constraints

| ID | Constraint | Description |
|----|------------|-------------|
| DC-P1 | Plugins Must Implement SDK Interfaces | All plugins must implement the interface for their declared type. |
| DC-P2 | Plugins Must Declare a Manifest | Every plugin must provide a manifest declaring identity, version, capabilities, and dependencies. |
| DC-P3 | Plugins Must Not Access Internal APIs | All platform access goes through the SDK. |
| DC-P4 | Plugins Must Not Communicate Directly | All cross-plugin communication goes through the EventBus. |
| DC-P5 | Plugins Must Not Self-Manage Lifecycle | The Kernel controls all lifecycle transitions. |
| DC-P6 | Plugins Must Not Bypass the Graph Runtime | All graph mutations go through the Mutation Pipeline. |
| DC-P7 | Plugins Must Be Isolated | Plugins cannot access the internal state of other plugins. |
| DC-P8 | Plugins Must Declare Dependencies | All plugin dependencies must be declared in the manifest. |
| DC-P9 | Plugins Must Be Version-Compatible | Plugin versions must be compatible with the platform version. |
| DC-P10 | Plugins Must Be Removable | Plugins must clean up all resources when uninstalled. |

---

## 10. Integration Points

### 10.1 Kernel Integration

| Interface | Direction | Purpose |
|-----------|-----------|---------|
| Plugin Manager → Kernel | Upward | Lifecycle management (install, activate, deactivate, uninstall) |
| Kernel → Plugin Manager | Downward | Lifecycle commands (init, boot, ready, pause, resume, stop, shutdown) |

### 10.2 Graph Runtime Integration

| Interface | Direction | Purpose |
|-----------|-----------|---------|
| Domain Plugin → Graph Runtime | Downward | Register participant, create Nodes/Edges |
| Engine Plugin → Graph Runtime | Downward | Register participant, perform mutations |
| Graph Runtime → Plugin | Upward | Event emission (NodeCreated, EdgeCreated, etc.) |

### 10.3 Search Integration

| Interface | Direction | Purpose |
|-----------|-----------|---------|
| Plugin → EventBus | Lateral | Emit domain events for Search indexing |
| Search → EventBus | Lateral | Subscribe to domain events |

### 10.4 EventBus Integration

| Interface | Direction | Purpose |
|-----------|-----------|---------|
| Plugin → EventBus | Lateral | Publish domain events |
| EventBus → Plugin | Lateral | Subscribe to platform and domain events |

---

## 11. Capability Model

### 11.1 Capability Types

| Capability | Description | Required By |
|------------|-------------|-------------|
| `graph:read` | Read graph state (Nodes, Edges, properties) | Domain, Engine |
| `graph:write` | Create, update, delete Nodes and Edges | Domain, Engine |
| `graph:traverse` | Perform graph traversal queries | Engine |
| `runtime:create` | Create Knowledge Objects | Domain |
| `runtime:read` | Read Knowledge Objects | Domain, Engine |
| `runtime:update` | Update Knowledge Objects | Domain |
| `runtime:delete` | Delete Knowledge Objects | Domain |
| `search:query` | Execute search queries | Engine, Service |
| `search:index` | Access search index internals | Service |
| `persistence:read` | Read persisted state | Service |
| `persistence:write` | Write persisted state | Service |
| `event:publish` | Publish events to the EventBus | All |
| `event:subscribe` | Subscribe to events from the EventBus | All |
| `ui:render` | Render UI components | Widget |
| `ui:interact` | Handle user interaction events | Widget |

### 11.2 Capability Rules

- Capabilities are declared in the plugin manifest.
- Capabilities are granted by the Plugin Manager during installation.
- Plugins may only access capabilities they have been granted.
- Capability grants are revocable (during deactivation or uninstall).
- Capability grants are logged for audit purposes.

---

## 12. Plugin Manifest

### 12.1 Manifest Structure

```json
{
  "id": "org.knowledgeos.chemistry",
  "name": "Chemistry Domain Plugin",
  "version": "1.0.0",
  "type": "domain",
  "description": "Chemistry knowledge domain for KnowledgeOS",
  "author": "KnowledgeOS Team",
  "license": "MIT",
  "platform": {
    "minVersion": "1.0.0",
    "maxVersion": "2.0.0"
  },
  "capabilities": ["graph:read", "graph:write", "runtime:create", "runtime:read", "event:publish", "event:subscribe"],
  "dependencies": [],
  "entryPoint": "ChemistryPlugin.js",
  "permissions": {
    "graph": { "read": true, "write": true },
    "runtime": { "create": true, "read": true, "update": true, "delete": false },
    "search": { "query": false },
    "persistence": { "read": false, "write": false }
  }
}
```

### 12.2 Manifest Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | String | Yes | Unique plugin identifier (reverse-domain notation) |
| `name` | String | Yes | Human-readable plugin name |
| `version` | String | Yes | Semantic version (`MAJOR.MINOR.PATCH`) |
| `type` | Enum | Yes | Plugin type: `"domain"`, `"engine"`, `"service"`, `"widget"` |
| `description` | String | Yes | Brief description of the plugin |
| `author` | String | Yes | Plugin author |
| `license` | String | No | License identifier |
| `platform` | Object | Yes | Platform version compatibility range |
| `capabilities` | Array\<String\> | Yes | Requested capabilities (from section 11.1) |
| `dependencies` | Array\<Object\> | Yes | Plugin dependencies (id + version range) |
| `entryPoint` | String | Yes | Main plugin file path |
| `permissions` | Object | Yes | Granular permission declarations |

### 12.3 Manifest Invariants

- `id` must be a **unique string** (reverse-domain notation recommended).
- `version` must be a **valid semantic version**.
- `type` must be one of: `"domain"`, `"engine"`, `"service"`, `"widget"`.
- `platform.minVersion` must be **less than or equal to** `platform.maxVersion`.
- `capabilities` must contain only **valid capability names** (section 11.1).
- `entryPoint` must reference an **existing file** within the plugin package.

---

## 13. Future Extensibility

### 13.1 Plugin Marketplace

Future versions may define a plugin marketplace for discovering and installing community plugins.

### 13.2 Plugin Dependencies

Future versions may support inter-plugin dependencies with version range resolution.

### 13.3 Plugin Sandboxing

Future versions may support WebAssembly or Worker-based sandboxing for stronger isolation.

### 13.4 Plugin Hot-Reloading

Future versions may support hot-reloading plugins without platform restart.

### 13.5 Plugin Analytics

Future versions may expose plugin usage metrics and performance analytics.

### 13.6 Plugin Composition

Future versions may support composing multiple plugins into composite extensions.
