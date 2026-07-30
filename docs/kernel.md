# Kernel

The Kernel is Layer 0 — the foundation that every other component depends on. It provides core runtime services with no dependency on anything outside itself.

## Components

| Component | File | Description |
|-----------|------|-------------|
| **Kernel** | `kernel.ts` | Main entry point — manages lifecycle, event bus, container, registry, and config |
| **EventBus** | `event-bus.ts` | Publish/subscribe messaging with priority-based handler execution, error isolation, and retry |
| **LifecycleEngine** | `lifecycle.ts` | Deterministic state machine: created → configured → initializing → ready → running → stopping → stopped |
| **Container** | `container.ts` | Dependency injection container with singleton, scoped, and transient lifetimes; circular dependency detection |
| **Registry** | `registry.ts` | Service catalog with capability-based discovery, version tracking, and metadata |
| **Config** | `config.ts` | Type-safe configuration with dot-notation access, validation rules, env variable support, and immutability |
| **Error System** | `errors.ts` | Unified error hierarchy: `KernelError` → `ConfigurationError`, `DependencyError`, `LifecycleError`, `EventError`, `ServiceError`, `ValidationError` |

## Lifecycle States

```
created → configured → initializing → ready → running → stopping → stopped
                                         ↓
                                      error → created (recovery)
```

## Key Design Decisions

- All subsystems communicate through the EventBus — no direct calls between subsystems
- The DI Container detects circular dependencies at resolution time
- Configuration is immutable after creation
- Error isolation prevents a single failing event handler from crashing the system

## Tests

169 tests across 7 test files.

## Specification

Detailed specification: [specs/Kernel-Specification.md](../specs/Kernel-Specification.md)
