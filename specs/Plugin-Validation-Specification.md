# Document 10.5 — Plugin Validation Specification

**Layer:** Plugin / Domain SDK  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** Plugin validation rules, validation lifecycle, and validation result model  
**Part of:** KnowledgeOS Architecture — Plugin / Domain SDK Layer  
**Depends On:** 7.7 (Graph Validation), 8.6 (Persistence Validation), 9.5 (Search Validation), 10.1 (Plugin Architecture), 10.2 (Plugin Data Model), 10.3 (Plugin Runtime), 10.4 (Plugin API)

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [Validation Model](#2-validation-model)
3. [Validation Principles](#3-validation-principles)
4. [Validation Taxonomy](#4-validation-taxonomy)
5. [Manifest Validation](#5-manifest-validation)
6. [Capability Validation](#6-capability-validation)
7. [Dependency Validation](#7-dependency-validation)
8. [Configuration Validation](#8-configuration-validation)
9. [Interface Validation](#9-interface-validation)
10. [Runtime Validation](#10-runtime-validation)
11. [Validation Lifecycle](#11-validation-lifecycle)
12. [Validation Result Model](#12-validation-result-model)
13. [Validation Constraints](#13-validation-constraints)
14. [Future Extensibility](#14-future-extensibility)

---

## 1. Purpose

This document defines the validation rules, lifecycle, and result model for the Plugin subsystem. It specifies what constitutes a valid plugin, valid capabilities, valid dependencies, and valid runtime behavior.

This document does **not** duplicate validation rules defined in 7.7 (Graph Validation), 8.6 (Persistence Validation), or 9.5 (Search Validation). Where plugin validation depends on Graph, Persistence, or Search integrity, it references those specifications rather than re-specifying them.

---

## 2. Validation Model

### 2.1 Validation Definition

Plugin validation is the process of verifying that plugin manifests, capabilities, dependencies, configurations, interfaces, and runtime behavior conform to the contracts defined in the Plugin specification suite.

### 2.2 Validation Nature

Plugin validation is:

- **Declarative** — specifies what must be true, not how to check it.
- **Layered** — organized into six independent validation layers.
- **Cumulative** — a valid plugin must pass all applicable layers.
- **Fail-fast** — validation halts at the first Error-severity violation.

### 2.3 Validation Scope

Plugin validation applies to:

- Plugin manifests (structure, fields, compatibility).
- Capabilities (request validity, grant correctness).
- Dependencies (existence, version compatibility, acyclicity).
- Configuration (schema conformance, value validity).
- Interfaces (correct exports for plugin type).
- Runtime behavior (lifecycle compliance, isolation).

---

## 3. Validation Principles

| ID | Principle | Description |
|----|-----------|-------------|
| PlVP-1 | Validation is layer-scoped | Each validation layer has a distinct responsibility and rule set. |
| PlVP-2 | Validation is cumulative | A valid plugin must pass all applicable layers. |
| PlVP-3 | Validation is fail-fast | The first Error-severity violation halts validation. |
| PlVP-4 | Validation never mutates data | Validation is read-only — it does not modify the plugin or platform. |
| PlVP-5 | Validation is idempotent | Validating the same plugin multiple times produces the same result. |
| PlVP-6 | Validation references other subsystems | Graph, Persistence, and Search validation is referenced, not re-specified. |
| PlVP-7 | Validation is deterministic | The same plugin and platform state always produces the same validation result. |
| PlVP-8 | Validation produces structured results | All validation results conform to the result model (section 12). |

---

## 4. Validation Taxonomy

### 4.1 Layer Responsibilities

| # | Layer | ID Prefix | Subject | Validates |
|---|-------|-----------|---------|-----------|
| 1 | **Manifest** | `PmV-` | Plugin manifest | Structure, fields, platform compatibility |
| 2 | **Capability** | `PcV-` | Plugin capabilities | Request validity, grant correctness |
| 3 | **Dependency** | `PdV-` | Plugin dependencies | Existence, version compatibility, acyclicity |
| 4 | **Configuration** | `PkV-` | Plugin configuration | Schema conformance, value validity |
| 5 | **Interface** | `PiV-` | Plugin exports | Correct interface for plugin type |
| 6 | **Runtime** | `PrV-` | Plugin behavior | Lifecycle compliance, isolation |

### 4.2 Layer Interaction

```text
Manifest Validation (broadest — manifest structure)
    ↓
Capability Validation (capability request/grant)
    ↓
Dependency Validation (dependency resolution)
    ↓
Configuration Validation (configuration values)
    ↓
Interface Validation (exported interface)
    ↓
Runtime Validation (operational behavior)
```

---

## 5. Manifest Validation

Manifest Validation verifies that plugin manifests are structurally correct and satisfy all constraints.

### 5.1 Manifest Rules

| Rule ID | Rule | Severity |
|---------|------|----------|
| `PmV-001` | `id` must be a non-empty string (reverse-domain notation) | Error |
| `PmV-002` | `name` must be a non-empty string | Error |
| `PmV-003` | `version` must be a valid semantic version (`MAJOR.MINOR.PATCH`) | Error |
| `PmV-004` | `type` must be one of: `"domain"`, `"engine"`, `"service"`, `"widget"` | Error |
| `PmV-005` | `description` must be a non-empty string | Error |
| `PmV-006` | `author` must be a non-empty string | Error |
| `PmV-007` | `platform.minVersion` must be a valid semantic version | Error |
| `PmV-008` | `platform.maxVersion` must be a valid semantic version | Error |
| `PmV-009` | `platform.minVersion` must be less than or equal to `platform.maxVersion` | Error |
| `PmV-010` | `platform.minVersion` must be less than or equal to the current platform version | Error |
| `PmV-011` | `platform.maxVersion` must be greater than or equal to the current platform version | Error |
| `PmV-012` | `entryPoint` must be a non-empty string | Error |
| `PmV-013` | `capabilities` must be an array of valid capability names | Error |
| `PmV-014` | `dependencies` must be an array of valid DependencyDescriptors | Error |
| `PmV-015` | `permissions` must conform to the Permission Model | Error |
| `PmV-016` | `id` must be unique across all installed plugins | Error |
| `PmV-017` | `license` must be a valid SPDX identifier if present | Warning |

---

## 6. Capability Validation

Capability Validation verifies that requested capabilities are valid and that granted capabilities are correctly derived.

### 6.1 Capability Rules

| Rule ID | Rule | Severity |
|---------|------|----------|
| `PcV-001` | All requested capabilities must be valid capability names | Error |
| `PcV-002` | Requested capabilities must not exceed platform-granted capabilities for the plugin type | Warning |
| `PcV-003` | Granted capabilities must be a subset of requested capabilities | Error |
| `PcV-004` | Each granted capability must have a valid Capability Descriptor | Error |
| `PcV-005` | Capability `grantedAt` must be set when `granted` is `true` | Error |
| `PcV-006` | Capability `category` must match the capability definition | Error |
| `PcV-007` | Permission model must be consistent with granted capabilities | Error |
| `PcV-008` | Denied capabilities must be recorded with `granted: false` | Error |

---

## 7. Dependency Validation

Dependency Validation verifies that plugin dependencies are resolvable, version-compatible, and acyclic.

### 7.1 Dependency Rules

| Rule ID | Rule | Severity |
|---------|------|----------|
| `PdV-001` | Each dependency `pluginId` must be a non-empty string | Error |
| `PdV-002` | Each dependency `versionRange` must be a valid semver range | Error |
| `PdV-003` | Required dependencies must be installed | Error |
| `PdV-004` | Required dependency versions must satisfy the declared range | Error |
| `PdV-005` | Optional dependencies may be absent without blocking activation | Info |
| `PdV-006` | The dependency graph must be acyclic | Error |
| `PdV-007` | Dependencies must not reference the plugin itself | Error |
| `PdV-008` | Load order must respect the dependency graph (dependencies first) | Error |

---

## 8. Configuration Validation

Configuration Validation verifies that plugin configuration values conform to the declared schema.

### 8.1 Configuration Rules

| Rule ID | Rule | Severity |
|---------|------|----------|
| `PkV-001` | Configuration values must be JSON-serializable | Error |
| `PkV-002` | Configuration values must conform to the schema if provided | Error |
| `PkV-003` | Configuration `lastModified` must be a valid ISO 8601 timestamp | Error |
| `PkV-004` | Configuration `pluginId` must reference an existing Plugin Entity | Error |
| `PkV-005` | Default configuration values must be set during installation | Error |
| `PkV-006` | Configuration schema type constraints must be enforced | Error |
| `PkV-007` | Configuration updates must preserve schema conformance | Error |

---

## 9. Interface Validation

Interface Verification checks that plugins export the correct interface for their declared type.

### 9.1 Interface Rules

| Rule ID | Rule | Severity |
|---------|------|----------|
| `PiV-001` | Plugin must export a `init` method | Error |
| `PiV-002` | Plugin must export an `activate` method | Error |
| `PiV-003` | Plugin must export a `deactivate` method | Error |
| `PiV-004` | Plugin must export a `suspend` method | Error |
| `PiV-005` | Plugin must export a `resume` method | Error |
| `PiV-006` | Plugin must export a `shutdown` method | Error |
| `PiV-007` | Plugin must export a `getInfo` method | Error |
| `PiV-008` | Domain Plugins must export a `getRegisteredTypes` method | Error |
| `PiV-009` | Engine Plugins must export a `getCapabilities` method | Error |
| `PiV-010` | Service Plugins must export a `getServiceInterface` method | Error |
| `PiV-011` | Widget Plugins must export `render` and `destroy` methods | Error |
| `PiV-012` | All exported methods must be functions | Error |
| `PiV-013` | `getInfo()` must return a valid PluginInfo object | Error |

---

## 10. Runtime Validation

Runtime Validation verifies that plugins operate within their defined behavioral constraints during execution.

### 10.1 Runtime Rules

| Rule ID | Rule | Severity |
|---------|------|----------|
| `PrV-001` | Plugin state transitions must follow the defined state machine | Error |
| `PrV-002` | Plugin lifecycle methods must be idempotent | Error |
| `PrV-003` | Plugin errors must not crash the platform | Error |
| `PrV-004` | Plugin errors must not affect other plugins | Error |
| `PrV-005` | Plugin must not access ungranted capabilities | Error |
| `PrV-006` | Plugin event handlers must not block the EventBus | Error |
| `PrV-007` | Plugin must clean up all resources during `shutdown()` | Error |
| `PrV-008` | Plugin must not communicate with other plugins directly | Error |
| `PrV-009` | Plugin storage access must be scoped to its namespace | Error |
| `PrV-010` | Plugin must not bypass the Graph Runtime for mutations | Error |

---

## 11. Validation Lifecycle

### 11.1 When Validation Occurs

| Phase | Validation Layers | Trigger |
|-------|-------------------|---------|
| **Installation** | PmV, PcV, PdV, PkV | Before plugin files are installed |
| **Loading** | PiV | After plugin code is loaded |
| **Activation** | PcV, PdV | During capability negotiation and dependency resolution |
| **Runtime** | PrV | During plugin execution (continuous) |
| **Configuration Update** | PkV | After configuration changes |

### 11.2 Validation Pipeline

```text
INSTALLATION:
  Plugin Manifest Received
    → [PmV] Validate manifest structure
    → [PcV] Validate requested capabilities
    → [PdV] Validate dependencies
    → [PkV] Validate default configuration
    → Install plugin

LOADING:
  Plugin Code Loaded
    → [PiV] Validate exported interface
    → Plugin ready for activation

ACTIVATION:
  Activation Requested
    → [PcV] Negotiate capabilities
    → [PdV] Resolve dependencies
    → Plugin activated

RUNTIME:
  Plugin Executing
    → [PrV] Continuous behavioral validation
```

---

## 12. Validation Result Model

### 12.1 Result Structure

```json
{
  "status": "Valid | Invalid",
  "violations": [],
  "summary": {
    "totalRules": 68,
    "passed": 66,
    "failed": 2,
    "warnings": 1
  }
}
```

### 12.2 Violation Structure

```json
{
  "ruleId": "PmV-010",
  "severity": "Error",
  "message": "Plugin requires platform version 3.0.0 but current version is 1.0.0",
  "context": {
    "requiredVersion": "3.0.0",
    "currentVersion": "1.0.0"
  }
}
```

### 12.3 Severity Levels

| Severity | Description | Impact |
|----------|-------------|--------|
| **`Error`** | Violates a Plugin invariant | **Blocks** the operation |
| **`Warning`** | Violates a best practice | Does **not** block; logged for review |
| **`Info`** | Informational observation | Does **not** block; for diagnostics |

### 12.4 Status Semantics

| Status | Meaning |
|--------|---------|
| **`Valid`** | All Error-level rules passed. Warnings may exist. |
| **`Invalid`** | At least one Error-level rule failed. |

---

## 13. Validation Constraints

| ID | Constraint |
|----|------------|
| PlVC-1 | Validation must not mutate the plugin or platform state |
| PlVC-2 | Validation must not modify plugin configuration |
| PlVC-3 | Validation must be deterministic |
| PlVC-4 | Validation must be complete — all applicable rules must be evaluated |
| PlVC-5 | Validation must be ordered — earlier layers must pass before later layers |
| PlVC-6 | Validation errors must include the violated rule ID |
| PlVC-7 | Validation errors must include a human-readable message |
| PlVC-8 | Validation must not silently ignore corruption |
| PlVC-9 | Validation must reference other subsystems' validation, not re-specify |
| PlVC-10 | Validation must be backend-agnostic |

---

## 14. Future Extensibility

### 14.1 Validation Profiles

Future versions may define optional validation profiles (strict, standard, diagnostic).

### 14.2 Cross-Subsystem Validation

Future versions may define validation rules that verify plugin consistency with Graph, Persistence, and Search subsystems.

### 14.3 Custom Validation Rules

Future versions may support custom validation rules registered by plugins.

### 14.4 Validation Metrics

Future versions may define validation metrics for monitoring and diagnostics.

---

## Appendix A: Validation Rule Count

| Layer | ID Prefix | Rule Count |
|-------|-----------|------------|
| Manifest | `PmV-` | 17 |
| Capability | `PcV-` | 8 |
| Dependency | `PdV-` | 8 |
| Configuration | `PkV-` | 7 |
| Interface | `PiV-` | 13 |
| Runtime | `PrV-` | 10 |
| **Total** | | **63** |

---

## Appendix B: Validation Rule Summary by Severity

| Severity | Count | Percentage |
|----------|-------|------------|
| **Error** | 62 | 98.4% |
| **Warning** | 2 | 1.6% |
| **Info** | 1 | 0.0% |
| **Total** | **63** | 100% |

The Warning-severity rules are:

1. `PmV-017` — License should be a valid SPDX identifier
2. `PcV-002` — Requested capabilities should not exceed platform limits

The Info-severity rule is:

1. `PdV-005` — Optional dependencies may be absent
