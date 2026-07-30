/**
 * Kernel Runtime — Main entry point for the KnowledgeOS platform
 *
 * The Kernel is the single execution authority. All operations go through it.
 * It manages the lifecycle of the entire platform.
 *
 * Responsibilities:
 * - Platform boot and shutdown
 * - Service loading and lifecycle management
 * - Dependency resolution
 * - Event dispatch
 * - Configuration management
 *
 * @see specs/Kernel-Specification.md
 */

import { EventBus } from "./event-bus.js";
import type { Event, EventHandler, EventSubscription } from "./event-bus.js";
import { LifecycleEngine } from "./lifecycle.js";
import type { LifecycleState } from "./lifecycle.js";
import { Container } from "./container.js";
import type { Token, Factory, Lifetime } from "./container.js";
import { Registry } from "./registry.js";
import type { ServiceDescriptor } from "./registry.js";
import { Config } from "./config.js";
import type { ConfigSchema, ConfigValidationRule } from "./config.js";
import { KernelError } from "./errors.js";

export interface KernelOptions {
  readonly config?: ConfigSchema;
  readonly validationRules?: ConfigValidationRule[];
}

export interface KernelStats {
  readonly state: LifecycleState;
  readonly uptime: number;
  readonly servicesRegistered: number;
  readonly eventTypes: number;
  readonly totalEvents: number;
  readonly eventErrors: number;
}

export class Kernel {
  private readonly lifecycle: LifecycleEngine;
  private readonly eventBus: EventBus;
  private readonly container: Container;
  private readonly registry: Registry;
  private config?: Config;
  private startTime?: number;

  constructor(options: KernelOptions = {}) {
    this.lifecycle = new LifecycleEngine("kernel", {
      onConfigure: (): Promise<void> => this.onConfigure(options),
      onInitialize: (): Promise<void> => this.onInitialize(),
      onReady: (): Promise<void> => this.onReady(),
      onStart: (): Promise<void> => this.onStart(),
      onStop: (): Promise<void> => this.onStop(),
      onError: (err): Promise<void> => this.onError(err),
    });

    this.eventBus = new EventBus({ errorIsolation: true });
    this.container = new Container();
    this.registry = new Registry();
  }

  /**
   * Get the current kernel state
   */
  getState(): LifecycleState {
    return this.lifecycle.getState();
  }

  /**
   * Get kernel statistics
   */
  getStats(): KernelStats {
    return {
      state: this.lifecycle.getState(),
      uptime: this.startTime ? Date.now() - this.startTime : 0,
      servicesRegistered: this.registry.getCount(),
      eventTypes: this.eventBus.eventTypes().length,
      totalEvents: this.eventBus.getEmitCount(),
      eventErrors: this.eventBus.getErrorCount(),
    };
  }

  /**
   * Get the lifecycle history
   */
  getLifecycleHistory(): ReturnType<LifecycleEngine["getHistory"]> {
    return this.lifecycle.getHistory();
  }

  // --- Lifecycle ---

  /**
   * Boot the kernel
   */
  async boot(): Promise<void> {
    await this.lifecycle.configure();
    await this.lifecycle.initialize();
    await this.lifecycle.ready();
  }

  /**
   * Start the kernel
   */
  async start(): Promise<void> {
    await this.lifecycle.start();
  }

  /**
   * Stop the kernel
   */
  async stop(): Promise<void> {
    await this.lifecycle.stop();
  }

  /**
   * Full boot and start sequence
   */
  async run(): Promise<void> {
    await this.boot();
    await this.start();
  }

  // --- Service Registration ---

  /**
   * Register a service with the kernel
   */
  registerService<T>(descriptor: ServiceDescriptor<T>): void {
    this.registry.register(descriptor);
  }

  /**
   * Register a service in the DI container
   */
  register<T>(token: Token<T>, factory: Factory<T>, lifetime: Lifetime = "singleton"): void {
    switch (lifetime) {
      case "singleton":
        this.container.registerSingleton(token, factory);
        break;
      case "scoped":
        this.container.registerScoped(token, factory);
        break;
      case "transient":
        this.container.registerTransient(token, factory);
        break;
    }
  }

  /**
   * Resolve a service from the DI container
   */
  async resolve<T>(token: Token<T>): Promise<T> {
    return this.container.resolve(token);
  }

  // --- Event Bus ---

  /**
   * Subscribe to an event
   */
  on<T = unknown>(eventType: string, handler: EventHandler<T>, priority?: number): EventSubscription {
    return this.eventBus.on(eventType, handler, priority);
  }

  /**
   * Publish an event
   */
  async emit<T = unknown>(event: Omit<Event<T>, "id" | "timestamp">): Promise<Event<T>> {
    return this.eventBus.emit(event);
  }

  // --- Configuration ---

  /**
   * Get the kernel configuration
   */
  getConfig(): Config | undefined {
    return this.config;
  }

  /**
   * Get a config value
   */
  getConfigValue(path: string): unknown {
    return this.config?.getByPath(path);
  }

  // --- Lifecycle Hooks ---

  private async onConfigure(options: KernelOptions): Promise<void> {
    if (options.config) {
      this.config = new Config(options.config, options.validationRules);
      if (!this.config.isValid()) {
        throw new KernelError({
          message: `Kernel configuration invalid: ${this.config.getValidationErrors().join(", ")}`,
          code: "KERNEL-001",
          category: "configuration",
        });
      }
    }
  }

  private async onInitialize(): Promise<void> {
    // Initialize is a pass-through; services are loaded during configuration
  }

  private async onReady(): Promise<void> {
    await this.eventBus.emit({
      type: "kernel.ready",
      source: "kernel",
      data: { timestamp: new Date().toISOString() },
    });
  }

  private async onStart(): Promise<void> {
    this.startTime = Date.now();
    await this.eventBus.emit({
      type: "kernel.started",
      source: "kernel",
      data: { timestamp: new Date().toISOString() },
    });
  }

  private async onStop(): Promise<void> {
    await this.eventBus.emit({
      type: "kernel.stopping",
      source: "kernel",
      data: { timestamp: new Date().toISOString() },
    });

    this.container.dispose();
    this.eventBus.clear();
    this.startTime = undefined;
  }

  private async onError(err: Error): Promise<void> {
    try {
      await this.eventBus.emit({
        type: "kernel.error",
        source: "kernel",
        data: {
          message: err.message,
          stack: err.stack,
          timestamp: new Date().toISOString(),
        },
      });
    } catch {
      // Error event failure is non-blocking
    }
  }
}
