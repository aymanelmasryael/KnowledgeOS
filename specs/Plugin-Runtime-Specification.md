# Document 10.3 — Plugin Runtime Specification

**Layer:** Plugin / Domain SDK  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** Plugin runtime behavior, lifecycle, capability negotiation, dependency resolution, failure isolation, and recovery  
**Part of:** KnowledgeOS Architecture — Plugin / Domain SDK Layer  
**Depends On:** Kernel Specification, 10.1 (Plugin Architecture), 10.2 (Plugin Data Model)

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [Runtime Model](#2-runtime-model)
3. [State Machine](#3-state-machine)
4. [Installation Lifecycle](#4-installation-lifecycle)
5. [Loading and Unloading](#5-loading-and-unloading)
6. [Activation and Deactivation](#6-activation-and-deactivation)
7. [Capability Negotiation](#7-capability-negotiation)
8. [Dependency Resolution](#8-dependency-resolution)
9. [Event Subscription Lifecycle](#9-event-subscription-lifecycle)
10. [Failure Isolation](#10-failure-isolation)
11. [Recovery Behavior](#11-recovery-behavior)
12. [Concurrency Model](#12-concurrency-model)
13. [Shutdown Lifecycle](#13-shutdown-lifecycle)
14. [Runtime Invariants](#14-runtime-invariants)

---

## 1. Purpose

This document defines the operational behavior of the Plugin subsystem during execution. It specifies how plugins are installed, loaded, activated, deactivated, and unloaded — while preserving the Kernel as the sole authority over plugin lifecycle and execution.

---

## 2. Runtime Model

### 2.1 Runtime Components

| Component | Responsibility |
|-----------|---------------|
| **Plugin Manager** | Coordinates plugin lifecycle: install, load, activate, deactivate, uninstall |
| **Lifecycle Controller** | Enforces state transitions and lifecycle guards |
| **Capability Negotiator** | Negotiates and grants capabilities based on manifests and platform policy |
| **Dependency Resolver** | Resolves plugin dependencies and determines load order |
| **Event Router** | Routes events between plugins and platform services |
| **Failure Isolator** | Catches and contains plugin errors |

### 2.2 Runtime Principles

| ID | Principle | Description |
|----|-----------|-------------|
| RP-1 | Kernel Authority | The Kernel is the sole authority over plugin lifecycle. Plugins cannot self-manage. |
| RP-2 | Lifecycle Determinism | Plugin lifecycle transitions are deterministic and logged. |
| RP-3 | Failure Isolation | A plugin failure must not crash the platform or other plugins. |
| RP-4 | Capability Enforcement | Plugins may only access capabilities they have been explicitly granted. |
| RP-5 | Dependency Ordering | Plugins are loaded in dependency order (dependencies first). |
| RP-6 | Event-Driven Communication | All cross-plugin and plugin-to-platform communication goes through the EventBus. |
| RP-7 | Graceful Degradation | The platform remains operational when a plugin fails or is unloaded. |

---

## 3. State Machine

### 3.1 Plugin States

| State | Description |
|-------|-------------|
| `installed` | Plugin is installed but not yet loaded |
| `loaded` | Plugin code is loaded, manifest is validated |
| `initialized` | Plugin `init()` has been called with the PluginContext |
| `active` | Plugin is operational and receiving events |
| `suspended` | Plugin is temporarily suspended (not receiving events) |
| `deactivated` | Plugin has been deactivated (graceful shutdown) |
| `uninstalled` | Plugin has been uninstalled (terminal state) |

### 3.2 State Transitions

| From | To | Trigger | Guard |
|------|----|---------|-------|
| `installed` | `loaded` | `load()` called | Manifest validated, entry point found |
| `loaded` | `initialized` | `init()` called | PluginContext created, capabilities negotiated |
| `initialized` | `active` | `activate()` called | Dependencies resolved, event subscriptions registered |
| `active` | `suspended` | `suspend()` called | No critical operations in progress |
| `suspended` | `active` | `resume()` called | PluginContext still valid |
| `active` | `deactivated` | `deactivate()` called | Graceful shutdown initiated |
| `deactivated` | `uninstalled` | `uninstall()` called | Resources released |
| `initialized` | `deactivated` | `deactivate()` called | Plugin failed to activate |
| `loaded` | `uninstalled` | `uninstall()` called | Plugin failed to initialize |
| `installed` | `uninstalled` | `uninstall()` called | Plugin failed to load |

### 3.3 State Rules

- No plugin operations may be performed in `uninstalled` state.
- Event subscriptions are only active in `active` state.
- `suspend()` and `resume()` are only permitted from `active` state.
- `deactivate()` may be called from `active`, `initialized`, or `suspended` state.
- `uninstall()` may be called from any state except `uninstalled`.
- `uninstalled` is a terminal state — the plugin cannot be re-loaded.

---

## 4. Installation Lifecycle

### 4.1 Installation Sequence

```text
Install Requested
  ↓
Validate manifest structure
  ↓
  ├── Invalid → Reject installation, return error
  └── Valid → Continue
        ↓
Check platform compatibility
  ↓
  ├── Incompatible → Reject installation, return error
  └── Compatible → Continue
        ↓
Check for duplicate pluginId
  ↓
  ├── Duplicate → Reject installation, return error
  └── Unique → Continue
        ↓
Resolve dependencies
  ↓
  ├── Unresolved required dependency → Reject installation, return error
  └── All resolved → Continue
        ↓
Install plugin files
  ↓
Create Plugin Entity
  ↓
Register with Plugin Registry
  ↓
State → "installed"
```

### 4.2 Installation Rules

- Installation validates the manifest before any code is loaded.
- Installation checks platform compatibility before proceeding.
- Installation checks for duplicate `pluginId` values.
- Installation resolves all required dependencies before completing.
- Installation is atomic — either the plugin is fully installed or not at all.
- Installation does not activate the plugin — activation is a separate step.

### 4.3 Installation Failure Handling

| Failure | Response |
|---------|----------|
| Invalid manifest | Reject installation, return `INVALID_MANIFEST` |
| Platform incompatible | Reject installation, return `PLATFORM_INCOMPATIBLE` |
| Duplicate pluginId | Reject installation, return `PLUGIN_ALREADY_INSTALLED` |
| Unresolved dependency | Reject installation, return `DEPENDENCY_UNRESOLVED` |
| File system error | Reject installation, return `INSTALLATION_FAILED` |

---

## 5. Loading and Unloading

### 5.1 Loading Sequence

```text
Load Requested
  ↓
Set state → "loaded"
  ↓
Load plugin entry point (JavaScript module)
  ↓
  ├── Load failure → Set state → "uninstalled", return error
  └── Load success → Continue
        ↓
Validate plugin exports (must implement correct interface for type)
  ↓
  ├── Invalid exports → Set state → "uninstalled", return error
  └── Valid exports → Continue
        ↓
Plugin code is loaded and validated
```

### 5.2 Unloading Sequence

```text
Unload Requested
  ↓
Set state → "uninstalled"
  ↓
Release all event subscriptions
  ↓
Release all platform service references
  ↓
Release plugin code from memory
  ↓
Remove from Plugin Registry
  ↓
Plugin fully unloaded
```

### 5.3 Loading Rules

- Loading does not execute plugin code — it only loads the module.
- Loading validates that the plugin exports the correct interface for its type.
- Loading does not create the PluginContext — that happens during initialization.
- Loading is idempotent — loading an already-loaded plugin is a no-op.

### 5.4 Unloading Rules

- Unloading releases all event subscriptions.
- Unloading releases all platform service references.
- Unloading removes the plugin from the Plugin Registry.
- Unloading is idempotent — unloading an already-unloaded plugin is a no-op.
- Unloading may be called from any state except `uninstalled`.

---

## 6. Activation and Deactivation

### 6.1 Activation Sequence

```text
Activate Requested
  ↓
Create PluginContext (sandboxed environment)
  ↓
Negotiate capabilities (section 7)
  ↓
Grant permissions
  ↓
Call plugin.init(context)
  ↓
  ├── init() failure → Deactivate plugin, return error
  └── init() success → Continue
        ↓
Register event subscriptions
  ↓
Set state → "active"
  ↓
Emit "plugin:activated" event
```

### 6.2 Deactivation Sequence

```text
Deactivate Requested
  ↓
Emit "plugin:deactivating" event
  ↓
Revoke event subscriptions
  ↓
Call plugin.shutdown()
  ↓
Revoke capabilities
  ↓
Revoke permissions
  ↓
Release PluginContext
  ↓
Set state → "deactivated"
  ↓
Emit "plugin:deactivated" event
```

### 6.3 Activation Rules

- Activation creates the PluginContext before calling `init()`.
- Activation negotiates capabilities before granting permissions.
- Activation registers event subscriptions after `init()` succeeds.
- Activation is idempotent — activating an already-active plugin is a no-op.

### 6.4 Deactivation Rules

- Deactivation revokes event subscriptions before calling `shutdown()`.
- Deactivation revokes capabilities and permissions.
- Deactivation releases the PluginContext.
- Deactivation is idempotent — deactivating an already-deactivated plugin is a no-op.
- Deactivation is graceful — it waits for in-flight operations to complete.

---

## 7. Capability Negotiation

### 7.1 Negotiation Sequence

```text
Plugin Manifest (requested capabilities)
  ↓
Platform Policy (available capabilities per plugin type)
  ↓
Intersection → Granted capabilities
  ↓
Capability Descriptors created (granted = true for granted, false for denied)
  ↓
Permission Model derived from granted capabilities
  ↓
PluginContext constructed with granted capabilities and permissions
```

### 7.2 Negotiation Rules

- The platform may grant **fewer** capabilities than requested (never more).
- Denied capabilities are recorded with `granted: false` in the Capability Descriptor.
- The plugin may query its granted capabilities through the PluginContext.
- Capability negotiation is deterministic — the same manifest and policy produce the same result.
- Capability grants are logged for audit purposes.

### 7.3 Negotiation Failure

| Failure | Response |
|---------|----------|
| Plugin requires capabilities the platform cannot grant | Plugin may still be activated with reduced capabilities |
| Plugin requires minimum capabilities that are denied | Plugin activation fails with `INSUFFICIENT_CAPABILITIES` |

---

## 8. Dependency Resolution

### 8.1 Resolution Sequence

```text
Plugin Dependencies (from manifest)
  ↓
For each dependency:
  ↓
  Check if dependency is installed
  ↓
  ├── Not installed, required → Resolution fails
  ├── Not installed, optional → Skip (warn)
  └── Installed → Continue
        ↓
  Check version compatibility
  ↓
  ├── Incompatible → Resolution fails
  └── Compatible → Continue
        ↓
Build dependency graph
  ↓
Topological sort → Load order
  ↓
  ├── Cycle detected → Resolution fails
  └── No cycle → Load order determined
```

### 8.2 Resolution Rules

- Required dependencies must be installed and version-compatible.
- Optional dependencies may be absent without blocking activation.
- Dependency resolution produces a total load order (topological sort).
- Circular dependencies are detected and rejected.
- Dependencies are loaded before the dependent plugin.

### 8.3 Resolution Failure

| Failure | Response |
|---------|----------|
| Required dependency not installed | Plugin installation fails with `DEPENDENCY_UNRESOLVED` |
| Required dependency version incompatible | Plugin installation fails with `DEPENDENCY_VERSION_CONFLICT` |
| Circular dependency detected | Plugin installation fails with `CIRCULAR_DEPENDENCY` |

---

## 9. Event Subscription Lifecycle

### 9.1 Subscription Sequence

```text
Plugin activated
  ↓
Plugin calls context.eventBus.subscribe(topic, handler)
  ↓
EventRouter registers subscription
  ↓
Subscription is active (receives events)
```

### 9.2 Unsubscription Sequence

```text
Plugin deactivating
  ↓
EventRouter revokes all subscriptions for the plugin
  ↓
Subscriptions are inactive (no longer receive events)
```

### 9.3 Subscription Rules

- Plugins may only subscribe to events through the PluginContext.
- Subscriptions are automatically revoked during deactivation.
- Subscriptions are scoped to the plugin — they do not affect other plugins.
- Event delivery is asynchronous and non-blocking.
- Plugins must not block the EventBus with slow event handlers.

### 9.4 Event Delivery

```text
Event published to EventBus
  ↓
EventRouter determines subscribed plugins
  ↓
For each subscribed plugin:
  ↓
  Check plugin state (must be "active")
  ↓
  ├── Not active → Skip delivery
  └── Active → Deliver event to plugin handler
        ↓
  Handler executes
  ↓
  ├── Handler succeeds → Event delivered
  └── Handler fails → Error isolated (section 10), event delivered to next plugin
```

---

## 10. Failure Isolation

### 10.1 Isolation Boundaries

| Boundary | Description |
|----------|-------------|
| **Plugin → Platform** | Plugin errors are caught and logged; they do not crash the platform |
| **Plugin → Plugin** | Plugin errors are caught and logged; they do not affect other plugins |
| **Plugin → EventBus** | Plugin event handlers are executed in isolation; errors do not prevent event delivery to other subscribers |

### 10.2 Isolation Rules

| ID | Rule |
|----|------|
| FI-1 | Plugin errors are caught by the Failure Isolator |
| FI-2 | Plugin errors are logged with the plugin ID and error details |
| FI-3 | Plugin errors do not crash the Kernel or other plugins |
| FI-4 | Plugin errors do not corrupt platform state |
| FI-5 | Plugin errors do not prevent event delivery to other subscribers |
| FI-6 | Plugin errors do not revoke capabilities or permissions |
| FI-7 | Repeated plugin errors may trigger automatic deactivation |

### 10.3 Error Classification

| Category | Examples | Response |
|----------|----------|----------|
| **Plugin Error** | Runtime exception in plugin code | Catch, log, continue |
| **Capability Violation** | Plugin attempts unauthorized access | Catch, log, deny access |
| **Lifecycle Violation** | Plugin calls invalid lifecycle method | Catch, log, reject call |
| **Event Handler Error** | Plugin event handler throws | Catch, log, deliver to next subscriber |
| **Initialization Error** | Plugin `init()` fails | Deactivate plugin, log error |

---

## 11. Recovery Behavior

### 11.1 Plugin Failure Recovery

| Failure | Recovery |
|---------|----------|
| Plugin `init()` fails | Deactivate plugin, log error, platform continues |
| Plugin event handler fails | Catch error, log, deliver to next subscriber |
| Plugin throws during `shutdown()` | Force deactivation, log error, release resources |
| Plugin enters invalid state | Force deactivation, log error, mark as errored |

### 11.2 Platform Recovery

| Scenario | Recovery |
|----------|----------|
| Plugin Manager crashes | Kernel restarts Plugin Manager, reloads plugins from registry |
| EventBus fails | Kernel restarts EventBus, plugins re-subscribe |
| Plugin dependency uninstalled | Dependent plugin is deactivated, logged as dependency failure |

### 11.3 Recovery Rules

- Recovery never restarts the platform — only affected components are recovered.
- Recovery is idempotent — recovering the same failure twice produces the same result.
- Recovery logs all actions for audit and diagnostics.
- Recovery does not silently fix corruption — all corruption is reported.

---

## 12. Concurrency Model

### 12.1 Plugin Execution

- Plugins execute **within the Kernel's execution context** — they do not have separate threads.
- Plugin event handlers are executed **synchronously** within the EventBus dispatch.
- Plugin lifecycle methods are executed **synchronously** by the Plugin Manager.

### 12.2 Concurrency Rules

| Rule | Description |
|------|-------------|
| CR-1 | Plugin lifecycle methods are executed one at a time (no concurrent lifecycle transitions) |
| CR-2 | Plugin event handlers are executed one at a time per plugin |
| CR-3 | Multiple plugins may receive the same event concurrently |
| CR-4 | Plugin `init()` and `shutdown()` are mutually exclusive per plugin |
| CR-5 | Plugin activation and deactivation are mutually exclusive per plugin |

---

## 13. Shutdown Lifecycle

### 13.1 Shutdown Sequence

```text
Platform shutdown initiated
  ↓
For each active plugin (reverse activation order):
  ↓
  Deactivate plugin (section 6.2)
  ↓
For each loaded plugin (reverse load order):
  ↓
  Unload plugin (section 5.2)
  ↓
For each installed plugin:
  ↓
  Remove from Plugin Registry
  ↓
All plugins shut down
```

### 13.2 Shutdown Rules

- Plugins are deactivated in reverse activation order (last activated, first deactivated).
- Plugins are unloaded in reverse load order (last loaded, first unloaded).
- Shutdown waits for each plugin's `shutdown()` to complete before proceeding.
- If a plugin's `shutdown()` fails, it is force-deactivated and the error is logged.
- Shutdown is idempotent — calling shutdown twice is a no-op.

---

## 14. Runtime Invariants

### 14.1 State Invariants

| ID | Invariant |
|----|-----------|
| PRI-001 | Plugin state transitions are deterministic and logged |
| PRI-002 | `uninstalled` is a terminal state |
| PRI-003 | Event subscriptions are only active in `active` state |
| PRI-004 | `suspend()` and `resume()` are only permitted from `active` state |
| PRI-005 | `deactivate()` may be called from `active`, `initialized`, or `suspended` state |

### 14.2 Lifecycle Invariants

| ID | Invariant |
|----|-----------|
| PRI-006 | The Kernel is the sole authority over plugin lifecycle |
| PRI-007 | Plugins cannot self-register or self-unregister |
| PRI-008 | Plugin lifecycle methods are executed one at a time per plugin |
| PRI-009 | Plugin `init()` receives a valid PluginContext |
| PRI-010 | Plugin `shutdown()` is called before capabilities are revoked |

### 14.3 Capability Invariants

| ID | Invariant |
|----|-----------|
| PRI-011 | Plugins may only access granted capabilities |
| PRI-012 | Capability negotiation is deterministic |
| PRI-013 | Denied capabilities are recorded in the Capability Descriptor |
| PRI-014 | Capabilities are revoked during deactivation |
| PRI-015 | Capability grants and revocations are logged |

### 14.4 Isolation Invariants

| ID | Invariant |
|----|-----------|
| PRI-016 | Plugin errors do not crash the platform |
| PRI-017 | Plugin errors do not affect other plugins |
| PRI-018 | Plugin event handler errors do not prevent delivery to other subscribers |
| PRI-019 | Plugin errors do not corrupt platform state |
| PRI-020 | Plugin errors are logged with full context |

### 14.5 Dependency Invariants

| ID | Invariant |
|----|-----------|
| PRI-021 | Required dependencies must be resolved before activation |
| PRI-022 | Circular dependencies are detected and rejected |
| PRI-023 | Dependencies are loaded before the dependent plugin |
| PRI-024 | Plugin load order respects the dependency graph |
