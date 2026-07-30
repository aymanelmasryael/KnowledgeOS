/**
 * Registry — Service registry for KnowledgeOS
 *
 * The Registry provides a centralized catalog of all services in the platform.
 * It enables capability discovery and runtime introspection.
 *
 * Features:
 * - Service registration with metadata
 * - Version tracking
 * - Capability-based discovery
 * - Service lifecycle management
 *
 * @see specs/Kernel-Specification.md
 */

import { ServiceError } from "./errors.js";

export type ServiceFactory<T> = () => T | Promise<T>;

export interface ServiceMetadata {
  readonly author?: string;
  readonly description?: string;
  readonly tags?: string[];
  readonly [key: string]: unknown;
}

export interface ServiceDescriptor<T = unknown> {
  readonly name: string;
  readonly version: string;
  readonly description: string;
  readonly capabilities: string[];
  readonly factory: ServiceFactory<T>;
  readonly metadata?: ServiceMetadata;
}

interface RegisteredService {
  descriptor: ServiceDescriptor;
  instance?: unknown;
  registeredAt: string;
}

export class Registry {
  private readonly services = new Map<string, RegisteredService>();

  /**
   * Register a service
   */
  register<T>(descriptor: ServiceDescriptor<T>): void {
    if (this.services.has(descriptor.name)) {
      throw new ServiceError(
        `Service already registered: ${descriptor.name} v${descriptor.version}`,
      );
    }

    this.services.set(descriptor.name, {
      descriptor: descriptor as ServiceDescriptor,
      registeredAt: new Date().toISOString(),
    });
  }

  /**
   * Get a service descriptor by name
   */
  get(name: string): ServiceDescriptor | undefined {
    return this.services.get(name)?.descriptor;
  }

  /**
   * Get service registration info
   */
  getRegistration(name: string): {
    descriptor: ServiceDescriptor;
    registeredAt: string;
  } | undefined {
    const reg = this.services.get(name);
    if (!reg) {
      return undefined;
    }
    return {
      descriptor: reg.descriptor,
      registeredAt: reg.registeredAt,
    };
  }

  /**
   * Check if a service is registered
   */
  has(name: string): boolean {
    return this.services.has(name);
  }

  /**
   * Get all registered services
   */
  getAll(): ReadonlyArray<ServiceDescriptor> {
    return Array.from(this.services.values()).map((r) => r.descriptor);
  }

  /**
   * Get services by capability
   */
  getByCapability(capability: string): ReadonlyArray<ServiceDescriptor> {
    return this.getAll().filter((s) => s.capabilities.includes(capability));
  }

  /**
   * Get services by version
   */
  getByVersion(version: string): ReadonlyArray<ServiceDescriptor> {
    return this.getAll().filter((s) => s.version === version);
  }

  /**
   * Get service names
   */
  getNames(): string[] {
    return Array.from(this.services.keys());
  }

  /**
   * Get service count
   */
  getCount(): number {
    return this.services.size;
  }

  /**
   * Remove a service registration
   */
  unregister(name: string): boolean {
    return this.services.delete(name);
  }

  /**
   * Update a service instance (cached result)
   */
  setInstance<T>(name: string, instance: T): void {
    const reg = this.services.get(name);
    if (!reg) {
      throw new ServiceError(`Service not registered: ${name}`);
    }
    reg.instance = instance;
  }

  /**
   * Get cached service instance
   */
  getInstance<T>(name: string): T | undefined {
    return this.services.get(name)?.instance as T | undefined;
  }

  /**
   * Clear all registrations
   */
  clear(): void {
    this.services.clear();
  }

  /**
   * Get registry statistics
   */
  getStats(): {
    totalServices: number;
    capabilities: string[];
    versions: string[];
  } {
    const services = this.getAll();
    const capabilities = new Set<string>();
    const versions = new Set<string>();

    for (const s of services) {
      for (const c of s.capabilities) {
        capabilities.add(c);
      }
      versions.add(s.version);
    }

    return {
      totalServices: services.length,
      capabilities: Array.from(capabilities),
      versions: Array.from(versions),
    };
  }
}
