/**
 * Registry — Service registry for KnowledgeOS
 *
 * The Registry provides a centralized catalog of all services in the platform.
 * It enables capability discovery and runtime introspection.
 *
 * @see specs/Kernel-Specification.md
 */

export type ServiceFactory<T> = () => T | Promise<T>;

export interface ServiceDescriptor<T = unknown> {
  readonly name: string;
  readonly version: string;
  readonly description: string;
  readonly capabilities: string[];
  readonly factory: ServiceFactory<T>;
}

export class Registry {
  private readonly services = new Map<string, ServiceDescriptor>();

  /**
   * Register a service
   */
  register<T>(descriptor: ServiceDescriptor<T>): void {
    if (this.services.has(descriptor.name)) {
      throw new Error(`Service already registered: ${descriptor.name}`);
    }
    this.services.set(descriptor.name, descriptor as ServiceDescriptor);
  }

  /**
   * Get a service descriptor by name
   */
  get(name: string): ServiceDescriptor | undefined {
    return this.services.get(name);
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
    return Array.from(this.services.values());
  }

  /**
   * Get services by capability
   */
  getByCapability(capability: string): ReadonlyArray<ServiceDescriptor> {
    return this.getAll().filter((s) => s.capabilities.includes(capability));
  }

  /**
   * Get service names
   */
  getNames(): string[] {
    return Array.from(this.services.keys());
  }

  /**
   * Remove a service registration
   */
  unregister(name: string): boolean {
    return this.services.delete(name);
  }

  /**
   * Clear all registrations
   */
  clear(): void {
    this.services.clear();
  }
}
