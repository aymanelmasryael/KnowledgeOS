# Document 10.2 — Plugin Data Model Specification

**Layer:** Plugin / Domain SDK  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** Plugin data model, manifest structure, capability model, configuration, compatibility, and invariants  
**Part of:** KnowledgeOS Architecture — Plugin / Domain SDK Layer  
**Depends On:** 10.1 (Plugin Architecture)

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [Data Model Overview](#2-data-model-overview)
3. [Plugin Entity](#3-plugin-entity)
4. [Plugin Manifest](#4-plugin-manifest)
5. [Capability Descriptor](#5-capability-descriptor)
6. [Permission Model](#6-permission-model)
7. [Plugin Context](#7-plugin-context)
8. [Plugin Configuration](#8-plugin-configuration)
9. [Dependency Descriptor](#9-dependency-descriptor)
10. [Plugin Metadata](#10-plugin-metadata)
11. [Compatibility Model](#11-compatibility-model)
12. [Identity Model](#12-identity-model)
13. [Serialization Schema](#13-serialization-schema)
14. [Schema Evolution](#14-schema-evolution)
15. [Plugin Invariants](#15-plugin-invariants)

---

## 1. Purpose

This document defines the data model for the Plugin / Domain SDK subsystem. It specifies the canonical representation of plugins, manifests, capabilities, and configuration — independent of runtime behavior and implementation details.

---

## 2. Data Model Overview

The Plugin data model consists of seven core entities:

| Entity | Purpose |
|--------|---------|
| **Plugin Entity** | The installed plugin instance tracked by the platform |
| **Plugin Manifest** | The declarative contract between plugin and platform |
| **Capability Descriptor** | A single capability that a plugin may request or be granted |
| **Permission Model** | Granular permissions declared by the plugin |
| **Plugin Context** | The sandboxed environment provided to the plugin |
| **Plugin Configuration** | Runtime configuration values for the plugin |
| **Dependency Descriptor** | A declared dependency on another plugin or platform version |

### 2.1 Entity Relationships

```text
Plugin Entity
  ├── contains one → Plugin Manifest
  ├── contains many → Capability Descriptor (requested)
  ├── contains many → Capability Descriptor (granted)
  ├── contains one → Permission Model
  ├── contains one → Plugin Context
  ├── contains one → Plugin Configuration
  ├── contains many → Dependency Descriptor
  └── contains one → Plugin Metadata
```

---

## 3. Plugin Entity

### 3.1 Plugin Entity Definition

A Plugin Entity represents an installed plugin instance tracked by the platform. It is the runtime representation of a plugin after installation.

### 3.2 Plugin Entity Structure

```json
{
  "id": "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
  "pluginId": "org.knowledgeos.chemistry",
  "name": "Chemistry Domain Plugin",
  "version": "1.0.0",
  "type": "domain",
  "state": "active",
  "manifest": {},
  "requestedCapabilities": [],
  "grantedCapabilities": [],
  "permissions": {},
  "context": {},
  "configuration": {},
  "dependencies": [],
  "metadata": {}
}
```

### 3.3 Plugin Entity Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | UUID | Yes | Unique identifier for the installed plugin instance |
| `pluginId` | String | Yes | Plugin identifier from the manifest (e.g., `"org.knowledgeos.chemistry"`) |
| `name` | String | Yes | Human-readable plugin name |
| `version` | String | Yes | Semantic version (`MAJOR.MINOR.PATCH`) |
| `type` | Enum | Yes | Plugin type: `"domain"`, `"engine"`, `"service"`, `"widget"` |
| `state` | Enum | Yes | Current lifecycle state |
| `manifest` | PluginManifest | Yes | The plugin's manifest |
| `requestedCapabilities` | Array\<CapabilityDescriptor\> | Yes | Capabilities requested by the plugin |
| `grantedCapabilities` | Array\<CapabilityDescriptor\> | Yes | Capabilities granted by the platform |
| `permissions` | PermissionModel | Yes | Granular permission declarations |
| `context` | PluginContext | Yes | The sandboxed execution environment |
| `configuration` | PluginConfiguration | Yes | Runtime configuration values |
| `dependencies` | Array\<DependencyDescriptor\> | Yes | Declared dependencies (may be empty) |
| `metadata` | PluginMetadata | Yes | System-managed metadata |

### 3.4 Plugin State Values

| State | Description |
|-------|-------------|
| `"installed"` | Plugin is installed but not yet initialized |
| `"loaded"` | Plugin code is loaded, manifest is validated |
| `"initialized"` | Plugin `init()` has been called |
| `"active"` | Plugin is operational and receiving events |
| `"suspended"` | Plugin is temporarily suspended |
| `"deactivated"` | Plugin has been deactivated |
| `"uninstalled"` | Plugin has been uninstalled (terminal state) |

### 3.5 Plugin Entity Invariants

- `id` must be a **valid UUID** (RFC 4122, lowercase hyphenated).
- `pluginId` must be a **unique string** across all installed plugins.
- `name` must be a **non-empty string**.
- `version` must be a **valid semantic version**.
- `type` must be one of: `"domain"`, `"engine"`, `"service"`, `"widget"`.
- `state` must be a **valid state value** (section 3.4).
- `grantedCapabilities` must be a **subset** of `requestedCapabilities`.
- `manifest` must conform to the Plugin Manifest model (section 4).
- `metadata` must conform to the Plugin Metadata model (section 10).

---

## 4. Plugin Manifest

### 4.1 Plugin Manifest Definition

A Plugin Manifest is the declarative contract between the plugin and the platform. It declares the plugin's identity, version, capabilities, dependencies, and entry point.

### 4.2 Plugin Manifest Structure

```json
{
  "id": "org.knowledgeos.chemistry",
  "name": "Chemistry Domain Plugin",
  "version": "1.0.0",
  "type": "domain",
  "description": "Chemistry knowledge domain for KnowledgeOS",
  "author": "KnowledgeOS Team",
  "license": "MIT",
  "homepage": "https://knowledgeos.org/plugins/chemistry",
  "platform": {
    "minVersion": "1.0.0",
    "maxVersion": "2.0.0"
  },
  "capabilities": ["graph:read", "graph:write", "runtime:create", "event:publish", "event:subscribe"],
  "dependencies": [],
  "entryPoint": "ChemistryPlugin.js",
  "permissions": {
    "graph": { "read": true, "write": true },
    "runtime": { "create": true, "read": true, "update": true, "delete": false },
    "search": { "query": false },
    "persistence": { "read": false, "write": false }
  },
  "configuration": {
    "maxAtomsPerMolecule": 100,
    "enableReactionSimulation": false
  }
}
```

### 4.3 Plugin Manifest Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | String | Yes | Unique plugin identifier (reverse-domain notation) |
| `name` | String | Yes | Human-readable plugin name |
| `version` | String | Yes | Semantic version (`MAJOR.MINOR.PATCH`) |
| `type` | Enum | Yes | Plugin type: `"domain"`, `"engine"`, `"service"`, `"widget"` |
| `description` | String | Yes | Brief description of the plugin |
| `author` | String | Yes | Plugin author |
| `license` | String | No | License identifier (e.g., `"MIT"`, `"Apache-2.0"`) |
| `homepage` | String | No | Plugin homepage URL |
| `platform` | Object | Yes | Platform version compatibility range |
| `capabilities` | Array\<String\> | Yes | Requested capability names |
| `dependencies` | Array\<DependencyDescriptor\> | Yes | Plugin dependencies (may be empty) |
| `entryPoint` | String | Yes | Main plugin file path |
| `permissions` | PermissionModel | Yes | Granular permission declarations |
| `configuration` | Object | No | Default configuration values |

### 4.4 Plugin Manifest Invariants

- `id` must be a **unique string** (reverse-domain notation recommended).
- `name` must be a **non-empty string**.
- `version` must be a **valid semantic version**.
- `type` must be one of: `"domain"`, `"engine"`, `"service"`, `"widget"`.
- `description` must be a **non-empty string**.
- `author` must be a **non-empty string**.
- `platform.minVersion` must be a **valid semantic version**.
- `platform.maxVersion` must be a **valid semantic version**.
- `platform.minVersion` must be **less than or equal to** `platform.maxVersion`.
- `capabilities` must contain only **valid capability names** (section 5.1).
- `entryPoint` must be a **non-empty string**.
- `permissions` must conform to the Permission Model (section 6).

---

## 5. Capability Descriptor

### 5.1 Capability Descriptor Definition

A Capability Descriptor represents a single capability that a plugin may request or be granted.

### 5.2 Available Capabilities

| Capability | Category | Description |
|------------|----------|-------------|
| `graph:read` | Graph | Read graph state (Nodes, Edges, properties) |
| `graph:write` | Graph | Create, update, delete Nodes and Edges |
| `graph:traverse` | Graph | Perform graph traversal queries |
| `runtime:create` | Runtime | Create Knowledge Objects |
| `runtime:read` | Runtime | Read Knowledge Objects |
| `runtime:update` | Runtime | Update Knowledge Objects |
| `runtime:delete` | Runtime | Delete Knowledge Objects |
| `search:query` | Search | Execute search queries |
| `search:index` | Search | Access search index internals |
| `persistence:read` | Persistence | Read persisted state |
| `persistence:write` | Persistence | Write persisted state |
| `event:publish` | Event | Publish events to the EventBus |
| `event:subscribe` | Event | Subscribe to events from the EventBus |
| `ui:render` | UI | Render UI components |
| `ui:interact` | UI | Handle user interaction events |

### 5.3 Capability Descriptor Structure

```json
{
  "name": "graph:write",
  "category": "graph",
  "description": "Create, update, delete Nodes and Edges",
  "granted": true,
  "grantedAt": "2026-07-27T10:00:00.000Z",
  "revokedAt": null
}
```

### 5.4 Capability Descriptor Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | String | Yes | Capability name (from section 5.2) |
| `category` | String | Yes | Capability category (`"graph"`, `"runtime"`, `"search"`, `"persistence"`, `"event"`, `"ui"`) |
| `description` | String | Yes | Human-readable description |
| `granted` | Boolean | Yes | Whether the capability has been granted |
| `grantedAt` | ISO 8601 | No | Timestamp when the capability was granted |
| `revokedAt` | ISO 8601 | No | Timestamp when the capability was revoked (null if active) |

### 5.5 Capability Descriptor Invariants

- `name` must be a **valid capability name** (section 5.2).
- `category` must match the capability's category (section 5.2).
- `granted` must be `true` for granted capabilities and `false` for requested-but-not-granted.
- `grantedAt` must be set when `granted` is `true`.
- `revokedAt` must be `null` for active capabilities and a valid timestamp for revoked ones.

---

## 6. Permission Model

### 6.1 Permission Model Definition

The Permission Model declares granular permissions for each platform subsystem. Permissions are more fine-grained than capabilities — they specify which operations within a subsystem the plugin may perform.

### 6.2 Permission Model Structure

```json
{
  "graph": {
    "read": true,
    "write": true,
    "traverse": false
  },
  "runtime": {
    "create": true,
    "read": true,
    "update": true,
    "delete": false
  },
  "search": {
    "query": true,
    "index": false
  },
  "persistence": {
    "read": false,
    "write": false
  },
  "event": {
    "publish": true,
    "subscribe": true
  },
  "ui": {
    "render": false,
    "interact": false
  }
}
```

### 6.3 Permission Model Fields

| Subsystem | Permissions | Default |
|-----------|-------------|---------|
| `graph` | `read`, `write`, `traverse` | All `false` |
| `runtime` | `create`, `read`, `update`, `delete` | All `false` |
| `search` | `query`, `index` | All `false` |
| `persistence` | `read`, `write` | All `false` |
| `event` | `publish`, `subscribe` | All `false` |
| `ui` | `render`, `interact` | All `false` |

### 6.4 Permission Model Invariants

- All permission values must be **booleans**.
- All subsystems must be present in the permission model.
- Permission defaults are `false` (deny by default).
- Permissions are a **subset** of the capabilities declared in the manifest.
- `graph:write` permission requires `graph:write` capability.
- `runtime:create` permission requires `runtime:create` capability.

---

## 7. Plugin Context

### 7.1 Plugin Context Definition

The Plugin Context is the sandboxed environment provided to the plugin for execution. It exposes platform services through controlled interfaces.

### 7.2 Plugin Context Structure

```json
{
  "pluginId": "org.knowledgeos.chemistry",
  "eventBus": "EventBusProxy",
  "runtime": "RuntimeProxy",
  "graph": "GraphProxy",
  "search": "SearchProxy",
  "logger": "LoggerProxy",
  "storage": "StorageProxy",
  "capabilities": ["graph:read", "graph:write"],
  "permissions": {}
}
```

### 7.3 Plugin Context Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `pluginId` | String | Yes | ID of the plugin this context belongs to |
| `eventBus` | Object | Yes | Proxied EventBus interface (publish/subscribe only) |
| `runtime` | Object | Yes | Proxied Runtime interface (filtered by permissions) |
| `graph` | Object | Yes | Proxied Graph interface (filtered by permissions) |
| `search` | Object | Yes | Proxied Search interface (filtered by permissions) |
| `logger` | Object | Yes | Proxied Logger interface (plugin-scoped) |
| `storage` | Object | Yes | Proxied Storage interface (plugin-scoped namespace) |
| `capabilities` | Array\<String\> | Yes | Granted capabilities for this plugin |
| `permissions` | PermissionModel | Yes | Granted permissions for this plugin |

### 7.4 Plugin Context Invariants

- `pluginId` must reference an **existing Plugin Entity**.
- All proxy objects must be **non-null**.
- Proxy interfaces must be **filtered** by the plugin's granted permissions.
- The plugin may only access subsystems for which it has granted permissions.
- The plugin's storage namespace must be **isolated** from other plugins.

---

## 8. Plugin Configuration

### 8.1 Plugin Configuration Definition

Plugin Configuration holds runtime configuration values for the plugin. Configuration is set during installation and may be updated by the platform or the plugin.

### 8.2 Plugin Configuration Structure

```json
{
  "pluginId": "org.knowledgeos.chemistry",
  "values": {
    "maxAtomsPerMolecule": 100,
    "enableReactionSimulation": false,
    "defaultElementSet": "periodic-table-v1"
  },
  "schema": {
    "maxAtomsPerMolecule": { "type": "number", "min": 1, "max": 1000 },
    "enableReactionSimulation": { "type": "boolean" },
    "defaultElementSet": { "type": "string", "enum": ["periodic-table-v1", "periodic-table-v2"] }
  },
  "lastModified": "2026-07-27T10:00:00.000Z"
}
```

### 8.3 Plugin Configuration Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `pluginId` | String | Yes | ID of the plugin this configuration belongs to |
| `values` | Map\<String, Any\> | Yes | Current configuration values |
| `schema` | Map\<String, Object\> | No | Configuration schema (type constraints) |
| `lastModified` | ISO 8601 | Yes | Timestamp of last configuration change |

### 8.4 Plugin Configuration Invariants

- `pluginId` must reference an **existing Plugin Entity**.
- `values` must conform to `schema` if schema is provided.
- `lastModified` must be a **valid ISO 8601** timestamp.
- Configuration values must be **JSON-serializable**.

---

## 9. Dependency Descriptor

### 9.1 Dependency Descriptor Definition

A Dependency Descriptor declares a dependency on another plugin or on the platform itself.

### 9.2 Dependency Descriptor Structure

```json
{
  "pluginId": "org.knowledgeos.chemistry",
  "versionRange": ">=1.0.0 <2.0.0",
  "required": true,
  "description": "Requires the Periodic Table plugin for element data"
}
```

### 9.3 Dependency Descriptor Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `pluginId` | String | Yes | ID of the required plugin |
| `versionRange` | String | Yes | Semantic version range (semver range syntax) |
| `required` | Boolean | Yes | Whether the dependency is required (true) or optional (false) |
| `description` | String | No | Human-readable description of the dependency |

### 9.4 Dependency Descriptor Invariants

- `pluginId` must be a **non-empty string**.
- `versionRange` must be a **valid semver range**.
- `required` must be a **boolean**.
- Plugin dependencies must not create **circular dependencies**.

---

## 10. Plugin Metadata

### 10.1 Plugin Metadata Definition

Plugin Metadata is system-managed data tracking the plugin's installation and operational history.

### 10.2 Plugin Metadata Structure

```json
{
  "installedAt": "2026-07-27T10:00:00.000Z",
  "installedBy": "system",
  "lastActivatedAt": "2026-07-27T10:00:05.000Z",
  "lastSuspendedAt": null,
  "totalActiveTime": 3600000,
  "errorCount": 0,
  "lastError": null,
  "loadCount": 5,
  "eventCount": 150
}
```

### 10.3 Plugin Metadata Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `installedAt` | ISO 8601 | Yes | Timestamp of plugin installation |
| `installedBy` | String | Yes | Who installed the plugin (`"system"` or user ID) |
| `lastActivatedAt` | ISO 8601 | No | Timestamp of last activation |
| `lastSuspendedAt` | ISO 8601 | No | Timestamp of last suspension |
| `totalActiveTime` | Integer | Yes | Total time the plugin has been active (milliseconds) |
| `errorCount` | Integer | Yes | Total number of errors encountered |
| `lastError` | String | No | Description of the last error (null if no errors) |
| `loadCount` | Integer | Yes | Number of times the plugin has been loaded |
| `eventCount` | Integer | Yes | Total number of events published by the plugin |

### 10.4 Plugin Metadata Invariants

- `installedAt` must be a **valid ISO 8601** timestamp.
- `totalActiveTime` must be a **non-negative integer**.
- `errorCount` must be a **non-negative integer**.
- `loadCount` must be a **positive integer**.
- `eventCount` must be a **non-negative integer**.
- `lastActivatedAt` must be **greater than or equal to** `installedAt` (if set).

---

## 11. Compatibility Model

### 11.1 Platform Compatibility

- A plugin's `platform.minVersion` must be **less than or equal to** the current platform version.
- A plugin's `platform.maxVersion` must be **greater than or equal to** the current platform version.
- If the current platform version is outside the plugin's compatibility range, the plugin cannot be installed.

### 11.2 Plugin-to-Plugin Compatibility

- Plugin dependencies specify a `versionRange` using semver range syntax.
- The dependency is satisfied if the target plugin's version falls within the range.
- Required dependencies must be satisfied for the plugin to activate.
- Optional dependencies may be unsatisfied without blocking activation.

### 11.3 Compatible Changes (no version bump needed)

- Adding new optional configuration fields.
- Adding new optional permissions.
- Adding new event subscriptions.
- Changing default configuration values.

### 11.4 Incompatible Changes (version bump required)

- Removing any required manifest field.
- Changing the plugin type.
- Removing granted capabilities.
- Changing the entry point.
- Removing configuration fields.

---

## 12. Identity Model

### 12.1 UUID Format

The Plugin Entity `id` uses UUID (RFC 4122, version 4):

- Format: `xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx`
- Lowercase hyphenated
- Generated at installation time
- Never changes after creation

### 12.2 Plugin Identifier Format

The `pluginId` uses reverse-domain notation:

- Format: `<tld>.<domain>.<plugin-name>`
- Example: `"org.knowledgeos.chemistry"`
- Unique across all plugins
- Does not change after creation

### 12.3 Identity Scope

| Entity | Scope | Uniqueness |
|--------|-------|------------|
| Plugin Entity | Platform | Unique by `id` and `pluginId` |
| Plugin Manifest | Plugin | One per Plugin Entity |
| Capability Descriptor | Plugin | Unique by `name` within the plugin |
| Plugin Context | Plugin | One per Plugin Entity |
| Plugin Configuration | Plugin | One per Plugin Entity |
| Dependency Descriptor | Plugin | Unique by `pluginId` within the plugin |

---

## 13. Serialization Schema

### 13.1 Canonical Format

The canonical serialization format for the Plugin data model is **JSON**.

### 13.2 Type Mapping

| In-Memory Type | JSON Type | Notes |
|----------------|-----------|-------|
| UUID | String | Lowercase hyphenated format |
| ISO 8601 Timestamp | String | UTC format with Z suffix |
| Integer | Number | No precision loss |
| Float | Number | IEEE 754 double precision |
| Boolean | Boolean | Direct mapping |
| Null | Null | Preserved, not omitted |
| Enum | String | Literal string value |
| Set of String | Array of String | Unordered, unique elements |
| Array | Array | Ordered, elements may duplicate |
| Map of String to Any | Object | Keys are strings, values are JSON-serializable |

### 13.3 Serialization Rules

- All required fields must be present in the serialized form.
- Null values must be preserved (not omitted).
- Empty arrays must serialize as `[]`.
- Empty objects must serialize as `{}`.
- String encoding must be UTF-8.

---

## 14. Schema Evolution

### 14.1 Version Format

The Plugin data model schema version follows semantic versioning: `MAJOR.MINOR.PATCH`.

### 14.2 Migration Strategy

- Schema migration is a **deliberate, versioned operation**.
- The Plugin Manager must detect the schema version of installed plugins and migrate if necessary.

### 14.3 Current Version

The current Plugin data model schema version is: **`1.0.0`**

---

## 15. Plugin Invariants

### 15.1 Entity Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| PI-001 | Each Plugin Entity has a unique UUID | Installation time |
| PI-002 | Each Plugin Entity has a unique pluginId | Installation time |
| PI-003 | Each Plugin Entity has exactly one Manifest | Installation time |
| PI-004 | Plugin state must be a valid enum value | Runtime |
| PI-005 | Granted capabilities must be a subset of requested capabilities | Installation time |

### 15.2 Manifest Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| PM-001 | Manifest id must be a unique string | Installation time |
| PM-002 | Manifest version must be a valid semantic version | Installation time |
| PM-003 | Manifest type must be a valid enum value | Installation time |
| PM-004 | Platform compatibility range must be valid | Installation time |
| PM-005 | Capabilities must reference valid capability names | Installation time |
| PM-006 | Entry point must be a non-empty string | Installation time |

### 15.3 Capability Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| PC-001 | Each Capability Descriptor has a unique name within its plugin | Installation time |
| PC-002 | Capability category must match the capability definition | Installation time |
| PC-003 | grantedAt must be set when granted is true | Runtime |
| PC-004 | revokedAt must be null for active capabilities | Runtime |

### 15.4 Configuration Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| PK-001 | Configuration values must be JSON-serializable | Runtime |
| PK-002 | Configuration must conform to schema if provided | Runtime |
| PK-003 | lastModified must be a valid ISO 8601 timestamp | Runtime |

### 15.5 Dependency Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| PD-001 | Dependency versionRange must be a valid semver range | Installation time |
| PD-002 | Dependencies must not create circular dependency chains | Installation time |
| PD-003 | Required dependencies must be satisfied for activation | Activation time |

### 15.6 Metadata Invariants

| ID | Invariant | Enforcement |
|----|-----------|-------------|
| PMD-001 | installedAt must be a valid ISO 8601 timestamp | Installation time |
| PMD-002 | totalActiveTime must be a non-negative integer | Runtime |
| PMD-003 | errorCount must be a non-negative integer | Runtime |
| PMD-004 | loadCount must be a positive integer | Runtime |
