# Document 10.4 — Plugin API Specification

**Layer:** Plugin / Domain SDK  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** Plugin public interfaces, Kernel-facing API, plugin-facing API, result contracts, error contracts, and invariants  
**Part of:** KnowledgeOS Architecture — Plugin / Domain SDK Layer  
**Depends On:** 10.1 (Plugin Architecture), 10.2 (Plugin Data Model), 10.3 (Plugin Runtime)

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [API Sides](#2-api-sides)
3. [Kernel-Facing API](#3-kernel-facing-api)
4. [Plugin-Facing API (PluginContext)](#4-plugin-facing-api-plugincontext)
5. [Plugin Interface](#5-plugin-interface)
6. [Result Contracts](#6-result-contracts)
7. [Error Contracts](#7-error-contracts)
8. [Versioning Strategy](#8-versioning-strategy)
9. [API Invariants](#9-api-invariants)

---

## 1. Purpose

This document defines the public interfaces and API contracts of the Plugin subsystem. It specifies two API surfaces: the **Kernel-facing API** (what the Kernel calls on plugins) and the **Plugin-facing API** (what plugins call through the PluginContext).

---

## 2. API Sides

```text
┌─────────────────────────────────────────────────────┐
│                      Kernel                         │
│                                                     │
│   Kernel-Facing API                                 │
│   (Kernel calls on plugins)                         │
│                                                     │
│         ↓              ↑                            │
│                                                     │
│   ┌─────────────────────────────────────────────┐   │
│   │              Plugin Instance                 │   │
│   └─────────────────────────────────────────────┘   │
│                                                     │
│         ↑              ↓                            │
│                                                     │
│   Plugin-Facing API                                 │
│   (Plugins call through PluginContext)              │
│                                                     │
├─────────────────────────────────────────────────────┤
│                   Plugin SDK                        │
└─────────────────────────────────────────────────────┘
```

| API Side | Caller | Callee | Purpose |
|----------|--------|--------|---------|
| **Kernel-Facing** | Kernel | Plugin | Lifecycle management, event delivery |
| **Plugin-Facing** | Plugin | PluginContext | Platform service access |

---

## 3. Kernel-Facing API

The Kernel-facing API defines the lifecycle methods that the Kernel calls on plugins. All plugins must implement this interface.

### 3.1 Plugin Lifecycle Interface

| Method | Input | Output | Description |
|--------|-------|--------|-------------|
| `init(context)` | `PluginContext` | `void` | Initialize the plugin with a sandboxed context |
| `activate()` | None | `void` | Activate the plugin (start receiving events) |
| `deactivate()` | None | `void` | Deactivate the plugin (graceful shutdown) |
| `suspend()` | None | `void` | Temporarily suspend the plugin |
| `resume()` | None | `void` | Resume a suspended plugin |
| `shutdown()` | None | `void` | Release all resources |
| `getInfo()` | None | `PluginInfo` | Return plugin identity and status |

### 3.2 Plugin Lifecycle Interface Rules

- `init()` is called exactly once after the PluginContext is created.
- `activate()` is called after `init()` succeeds.
- `deactivate()` may be called from `active`, `initialized`, or `suspended` state.
- `suspend()` and `resume()` may only be called from `active` state.
- `shutdown()` is called before capabilities are revoked.
- All lifecycle methods must be **idempotent**.
- All lifecycle methods must not throw unhandled exceptions (errors are caught by the Failure Isolator).

### 3.3 PluginInfo Structure

```json
{
  "pluginId": "org.knowledgeos.chemistry",
  "name": "Chemistry Domain Plugin",
  "version": "1.0.0",
  "type": "domain",
  "state": "active",
  "initialized": true,
  "uptime": 3600000
}
```

### 3.4 PluginInfo Fields

| Field | Type | Description |
|-------|------|-------------|
| `pluginId` | String | Unique plugin identifier |
| `name` | String | Human-readable plugin name |
| `version` | String | Semantic version |
| `type` | String | Plugin type: `"domain"`, `"engine"`, `"service"`, `"widget"` |
| `state` | String | Current lifecycle state |
| `initialized` | Boolean | Whether `init()` has been called |
| `uptime` | Integer | Time since activation (milliseconds) |

---

## 4. Plugin-Facing API (PluginContext)

The Plugin-Facing API defines the platform services available to plugins through the PluginContext. Access is filtered by the plugin's granted capabilities and permissions.

### 4.1 EventBus Interface

| Method | Input | Output | Permission | Description |
|--------|-------|--------|------------|-------------|
| `publish(topic, payload)` | `String`, `Object` | `void` | `event:publish` | Publish an event to the EventBus |
| `subscribe(topic, handler)` | `String`, `Function` | `Subscription` | `event:subscribe` | Subscribe to events on a topic |
| `unsubscribe(subscription)` | `Subscription` | `void` | `event:subscribe` | Unsubscribe from events |

### 4.2 Runtime Interface

| Method | Input | Output | Permission | Description |
|--------|-------|--------|------------|-------------|
| `create(type, data)` | `String`, `Object` | `Result<KnowledgeObject>` | `runtime:create` | Create a Knowledge Object |
| `get(id)` | `UUID` | `Result<KnowledgeObject>` | `runtime:read` | Retrieve a Knowledge Object by ID |
| `update(id, data)` | `UUID`, `Object` | `Result<KnowledgeObject>` | `runtime:update` | Update a Knowledge Object |
| `delete(id)` | `UUID` | `Result<void>` | `runtime:delete` | Delete a Knowledge Object |
| `validate(object)` | `KnowledgeObject` | `ValidationResult` | `runtime:read` | Validate a Knowledge Object |

### 4.3 Graph Interface

| Method | Input | Output | Permission | Description |
|--------|-------|--------|------------|-------------|
| `register(participantId, metadata)` | `UUID`, `Object` | `Result<Participant>` | `graph:write` | Register as a graph participant |
| `addNode(objectId, labels, properties)` | `UUID`, `Array`, `Object` | `Result<Node>` | `graph:write` | Add a node to the graph |
| `addEdge(sourceId, targetId, type, properties)` | `UUID`, `UUID`, `String`, `Object` | `Result<Edge>` | `graph:write` | Add an edge to the graph |
| `getNode(id)` | `UUID` | `Result<Node>` | `graph:read` | Retrieve a node by ID |
| `getEdge(id)` | `UUID` | `Result<Edge>` | `graph:read` | Retrieve an edge by ID |
| `traverse(query)` | `TraversalQuery` | `Result<TraversalResult>` | `graph:traverse` | Execute a traversal query |

### 4.4 Search Interface

| Method | Input | Output | Permission | Description |
|--------|-------|--------|------------|-------------|
| `search(query)` | `SearchQuery` | `Result<SearchResults>` | `search:query` | Execute a search query |
| `suggest(prefix)` | `String` | `Result<Suggestions>` | `search:query` | Get autocomplete suggestions |
| `count(query)` | `SearchQuery` | `Result<Integer>` | `search:query` | Count matching documents |

### 4.5 Logger Interface

| Method | Input | Output | Permission | Description |
|--------|-------|--------|------------|-------------|
| `info(message, ...args)` | `String`, `Any` | `void` | Always | Log an informational message |
| `warn(message, ...args)` | `String`, `Any` | `void` | Always | Log a warning message |
| `error(message, ...args)` | `String`, `Any` | `void` | Always | Log an error message |
| `debug(message, ...args)` | `String`, `Any` | `void` | Always | Log a debug message |

### 4.6 Storage Interface

| Method | Input | Output | Permission | Description |
|--------|-------|--------|------------|-------------|
| `get(key)` | `String` | `Result<Any>` | Always | Read a value from plugin-scoped storage |
| `set(key, value)` | `String`, `Any` | `Result<void>` | Always | Write a value to plugin-scoped storage |
| `delete(key)` | `String` | `Result<void>` | Always | Delete a value from plugin-scoped storage |
| `clear()` | None | `Result<void>` | Always | Clear all plugin-scoped storage |

### 4.7 Plugin-Facing API Rules

- All methods return Result objects (section 6).
- Methods are filtered by the plugin's granted permissions.
- Unauthorized method calls return `CAPABILITY_DENIED` error.
- Plugin-scoped storage is isolated — plugins cannot access other plugins' storage.
- All method calls are logged for audit purposes.

---

## 5. Plugin Interface

### 5.1 Domain Plugin Interface

A Domain Plugin must implement:

```javascript
interface IDomainPlugin {
  init(context: PluginContext): void;
  activate(): void;
  deactivate(): void;
  suspend(): void;
  resume(): void;
  shutdown(): void;
  getInfo(): PluginInfo;
  getRegisteredTypes(): Array<String>;
}
```

### 5.2 Engine Plugin Interface

An Engine Plugin must implement:

```javascript
interface IEnginePlugin {
  init(context: PluginContext): void;
  activate(): void;
  deactivate(): void;
  suspend(): void;
  resume(): void;
  shutdown(): void;
  getInfo(): PluginInfo;
  getCapabilities(): Array<String>;
}
```

### 5.3 Service Plugin Interface

A Service Plugin must implement:

```javascript
interface IServicePlugin {
  init(context: PluginContext): void;
  activate(): void;
  deactivate(): void;
  suspend(): void;
  resume(): void;
  shutdown(): void;
  getInfo(): PluginInfo;
  getServiceInterface(): Object;
}
```

### 5.4 Widget Plugin Interface

A Widget Plugin must implement:

```javascript
interface IWidgetPlugin {
  init(context: PluginContext): void;
  activate(): void;
  deactivate(): void;
  suspend(): void;
  resume(): void;
  shutdown(): void;
  getInfo(): PluginInfo;
  render(container: Object): void;
  destroy(): void;
}
```

### 5.5 Interface Rules

- All plugin types must implement the base lifecycle methods (`init`, `activate`, `deactivate`, `suspend`, `resume`, `shutdown`, `getInfo`).
- Each plugin type adds type-specific methods.
- The Kernel validates that the plugin exports the correct interface for its type during loading.

---

## 6. Result Contracts

### 6.1 Standard Result Structure

All API operations return a Result object:

**Success:**
```json
{
  "success": true,
  "<operation-specific fields>"
}
```

**Error:**
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description",
    "retryable": false,
    "context": {}
  }
}
```

### 6.2 Result Fields

| Field | Type | Description |
|-------|------|-------------|
| `success` | Boolean | `true` for success, `false` for error |
| `error.code` | String | Error code from taxonomy (only on error) |
| `error.message` | String | Human-readable error description (only on error) |
| `error.retryable` | Boolean | Whether the operation may succeed on retry (only on error) |
| `error.context` | Object | Additional error context (only on error) |

---

## 7. Error Contracts

### 7.1 Error Taxonomy

| Error Code | Category | Retryable | Description |
|-----------|----------|-----------|-------------|
| `INVALID_MANIFEST` | Installation | No | Plugin manifest is invalid |
| `PLATFORM_INCOMPATIBLE` | Installation | No | Plugin requires a platform version outside the current range |
| `PLUGIN_ALREADY_INSTALLED` | Installation | No | A plugin with the same pluginId is already installed |
| `DEPENDENCY_UNRESOLVED` | Installation | No | A required dependency is not installed |
| `DEPENDENCY_VERSION_CONFLICT` | Installation | No | A dependency version is incompatible |
| `CIRCULAR_DEPENDENCY` | Installation | No | A circular dependency chain was detected |
| `INSTALLATION_FAILED` | Installation | No | Plugin files could not be installed |
| `LOAD_FAILED` | Loading | No | Plugin entry point could not be loaded |
| `INVALID_EXPORTS` | Loading | No | Plugin does not export the correct interface |
| `INITIALIZATION_FAILED` | Activation | No | Plugin `init()` failed |
| `ACTIVATION_FAILED` | Activation | No | Plugin activation failed |
| `INSUFFICIENT_CAPABILITIES` | Capability | No | Plugin requires capabilities the platform cannot grant |
| `CAPABILITY_DENIED` | Runtime | No | Plugin attempted to access an ungranted capability |
| `PLUGIN_NOT_FOUND` | Lookup | No | Specified plugin does not exist |
| `PLUGIN_NOT_ACTIVE` | Runtime | No | Plugin is not in active state |
| `INVALID_STATE_TRANSITION` | Lifecycle | No | Requested state transition is not permitted |
| `EVENT_DELIVERY_FAILED` | Event | Yes | Event delivery to the plugin failed |
| `STORAGE_FAILED` | Storage | Yes | Plugin storage operation failed |
| `INTERNAL_ERROR` | System | No | Unexpected error in the Plugin subsystem |

### 7.2 Error Handling Rules

- Errors never crash the caller — all errors are returned in the Result object.
- Errors never corrupt platform state.
- Errors never affect other plugins.
- `retryable: true` indicates the operation may succeed on retry.
- `retryable: false` indicates the operation will fail on retry.

### 7.3 Per-Operation Error Sets

| Operation | Error Codes |
|-----------|-------------|
| `init(context)` | `INITIALIZATION_FAILED` |
| `activate()` | `ACTIVATION_FAILED`, `INSUFFICIENT_CAPABILITIES` |
| `deactivate()` | None (always succeeds) |
| `suspend()` | `INVALID_STATE_TRANSITION` |
| `resume()` | `INVALID_STATE_TRANSITION` |
| `shutdown()` | None (always succeeds) |
| `getInfo()` | None (always succeeds) |
| `context.eventBus.publish()` | `CAPABILITY_DENIED`, `EVENT_DELIVERY_FAILED` |
| `context.eventBus.subscribe()` | `CAPABILITY_DENIED` |
| `context.runtime.create()` | `CAPABILITY_DENIED` |
| `context.runtime.get()` | `CAPABILITY_DENIED`, `PLUGIN_NOT_FOUND` |
| `context.graph.addNode()` | `CAPABILITY_DENIED` |
| `context.search.search()` | `CAPABILITY_DENIED` |
| `context.storage.get()` | `STORAGE_FAILED` |
| `context.storage.set()` | `STORAGE_FAILED` |

---

## 8. Versioning Strategy

### 8.1 API Version

| Artifact | Version | Description |
|----------|---------|-------------|
| Plugin API | `1.0.0` | Public API surface |
| Plugin Data Model | `1.0.0` | Canonical data representation |

### 8.2 Versioning Rules

- API version follows semantic versioning (`MAJOR.MINOR.PATCH`).
- MAJOR: Breaking changes to the API surface.
- MINOR: New operations or new optional parameters.
- PATCH: Non-functional changes (documentation, error messages).

### 8.3 Backward Compatibility

- New API versions must be backward compatible with previous MINOR versions.
- Deprecated methods must be marked and supported for at least one MAJOR version.

---

## 9. API Invariants

### 9.1 Kernel-Facing Invariants

| ID | Invariant |
|----|-----------|
| PKI-001 | All lifecycle methods are idempotent |
| PKI-002 | `init()` is called exactly once per plugin instance |
| PKI-003 | `activate()` is only called after `init()` succeeds |
| PKI-004 | `shutdown()` is only called once during deactivation |
| PKI-005 | All lifecycle methods must not throw unhandled exceptions |

### 9.2 Plugin-Facing Invariants

| ID | Invariant |
|----|-----------|
| PKI-006 | All PluginContext methods return Result objects |
| PKI-007 | PluginContext methods are filtered by granted permissions |
| PKI-008 | Unauthorized method calls return `CAPABILITY_DENIED` |
| PKI-009 | Plugin-scoped storage is isolated from other plugins |
| PKI-010 | All method calls are logged for audit purposes |

### 9.3 General API Invariants

| ID | Invariant |
|----|-----------|
| PKI-011 | Errors never crash the caller |
| PKI-012 | Errors never corrupt platform state |
| PKI-013 | Errors never affect other plugins |
| PKI-014 | Idempotent operations produce identical results on repeated calls |
| PKI-015 | All operations are async and return Promises |
