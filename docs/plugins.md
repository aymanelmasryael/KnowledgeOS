# Plugin System

The Plugin subsystem (Layer 1) provides a sandboxed extension mechanism. Plugins add capabilities without modifying the kernel or core subsystems.

## Plugin Lifecycle

```
Register → Initialize → Activate → Execute → Deactivate → Unregister
```

Each phase is managed by the `PluginManager` which tracks state transitions and enforces lifecycle ordering.

## Key Components

| Component | Description |
|-----------|-------------|
| **PluginManager** | Central plugin registry — lifecycle management, state tracking, plugin discovery |
| **Manifest** | Plugin metadata — name, version, author, entry point, capabilities, dependencies |
| **Capability** | Declared capabilities a plugin provides — used for capability-based discovery |
| **Context** | Execution context provided to each plugin — sandboxed, scoped to plugin identity |
| **Dependency** | Plugin-to-plugin dependency resolution with cycle detection |

## API

- `register(manifest)` — Register a new plugin
- `activate(id)` — Activate a plugin (runs its initialization)
- `deactivate(id)` — Deactivate a plugin
- `getStatus(id)` — Get plugin lifecycle state
- `list()` — List all registered plugins
- `getByCapability(capability)` — Find plugins that provide a capability
- `configure(id, config)` — Update plugin configuration

## Example Plugins

Plugins can implement:

- Markdown renderers
- PDF import/export
- AI embedding workers
- Custom notification systems
- Domain-specific validators

## Tests

67 tests across 10 test files.

## Specifications

- [Plugin Architecture](../specs/Plugin-Architecture-Specification.md)
- [Plugin Data Model](../specs/Plugin-Data-Model-Specification.md)
- [Plugin Runtime](../specs/Plugin-Runtime-Specification.md)
- [Plugin API](../specs/Plugin-API-Specification.md)
- [Plugin Validation](../specs/Plugin-Validation-Specification.md)
