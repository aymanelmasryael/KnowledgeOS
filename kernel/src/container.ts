/**
 * Container — Dependency injection container for KnowledgeOS
 *
 * The Container manages service dependencies and lifecycle.
 * It ensures deterministic dependency resolution and prevents circular dependencies.
 *
 * @see specs/Kernel-Specification.md
 */

export type Token<T = unknown> = string | symbol | { new (...args: unknown[]): T };

export type Factory<T> = (container: Container) => T | Promise<T>;

export interface Provider<T> {
  token: Token<T>;
  factory: Factory<T>;
  singleton?: boolean;
}

export class Container {
  private readonly singletons = new Map<symbol, unknown>();
  private readonly factories = new Map<symbol, Factory<unknown>>();
  private readonly tokens = new Map<symbol, Token<unknown>>();
  private readonly resolutionStack: symbol[] = [];

  /**
   * Register a service provider
   */
  register<T>(provider: Provider<T>): void {
    const key = this.toKey(provider.token);
    if (this.factories.has(key)) {
      throw new Error(`Service already registered: ${String(provider.token)}`);
    }
    this.factories.set(key, provider.factory as Factory<unknown>);
    this.tokens.set(key, provider.token);
  }

  /**
   * Resolve a service by token
   */
  async resolve<T>(token: Token<T>): Promise<T> {
    const key = this.toKey(token);

    // Check for circular dependencies
    if (this.resolutionStack.includes(key)) {
      throw new Error(
        `Circular dependency detected: ${this.resolutionStack.map((s) => String(this.tokens.get(s))).join(" → ")} → ${String(token)}`,
      );
    }

    // Check singleton cache
    if (this.singletons.has(key)) {
      return this.singletons.get(key) as T;
    }

    const factory = this.factories.get(key);
    if (!factory) {
      throw new Error(`Service not registered: ${String(token)}`);
    }

    this.resolutionStack.push(key);
    try {
      const instance = await factory(this);
      this.singletons.set(key, instance);
      return instance;
    } finally {
      this.resolutionStack.pop();
    }
  }

  /**
   * Check if a service is registered
   */
  has<T>(token: Token<T>): boolean {
    return this.factories.has(this.toKey(token));
  }

  /**
   * Clear all registrations and singletons
   */
  clear(): void {
    this.singletons.clear();
    this.factories.clear();
    this.tokens.clear();
  }

  /**
   * Convert a token to a unique key
   */
  private toKey(token: Token<unknown>): symbol {
    if (typeof token === "symbol") {
      return token;
    }
    if (typeof token === "string") {
      return Symbol.for(token);
    }
    return Symbol.for(token.name);
  }
}
