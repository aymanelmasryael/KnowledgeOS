/**
 * KnowledgeOS Kernel — Core platform abstractions
 *
 * This package provides the foundational building blocks for the KnowledgeOS platform:
 * - EventBus for subsystem communication
 * - Lifecycle management
 * - Dependency injection
 * - Service registry
 * - Configuration management
 * - Error hierarchy
 * - Kernel runtime
 */

// Kernel Runtime
export { Kernel } from "./kernel.js";
export type { KernelOptions, KernelStats } from "./kernel.js";

// EventBus
export { EventBus } from "./event-bus.js";
export type { Event, EventHandler, EventSubscription, EventBusOptions } from "./event-bus.js";

// Lifecycle
export { LifecycleEngine } from "./lifecycle.js";
export type { LifecycleState, LifecycleHooks, StateTransition } from "./lifecycle.js";

// Container
export { Container } from "./container.js";
export type { Token, Factory, Lifetime, Provider } from "./container.js";

// Registry
export { Registry } from "./registry.js";
export type { ServiceDescriptor, ServiceFactory, ServiceMetadata } from "./registry.js";

// Config
export { Config } from "./config.js";
export type { ConfigSchema, ConfigValue, ConfigValidationRule } from "./config.js";

// Errors
export {
  KernelError,
  ConfigurationError,
  DependencyError,
  LifecycleError,
  EventError,
  ServiceError,
  ValidationError,
} from "./errors.js";
export type { ErrorCategory, ErrorSeverity, ErrorDetail, KernelErrorOptions } from "./errors.js";
