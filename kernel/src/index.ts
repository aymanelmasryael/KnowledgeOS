/**
 * KnowledgeOS Kernel — Core platform abstractions
 *
 * This package provides the foundational building blocks for the KnowledgeOS platform:
 * - EventBus for subsystem communication
 * - Lifecycle management
 * - Dependency injection
 * - Service registry
 * - Configuration management
 */

export { EventBus } from "./event-bus.js";
export type { Event, EventHandler, EventSubscription } from "./event-bus.js";

export { Lifecycle } from "./lifecycle.js";
export type { LifecycleState, LifecycleHooks } from "./lifecycle.js";

export { Container } from "./container.js";
export type { Token, Factory, Provider } from "./container.js";

export { Registry } from "./registry.js";
export type { ServiceDescriptor, ServiceFactory } from "./registry.js";

export { Config } from "./config.js";
export type { ConfigSchema, ConfigValue } from "./config.js";
