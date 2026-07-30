/**
 * Container — Dependency injection container for KnowledgeOS
 *
 * The Container manages service dependencies and lifecycle.
 * It ensures deterministic dependency resolution and prevents circular dependencies.
 *
 * Features:
 * - Singleton, Scoped, Transient lifetimes
 * - Lazy resolution
 * - Circular dependency detection
 * - Token-based registration
 * - Factory-based resolution
 *
 * @see specs/Kernel-Specification.md
 */

import { DependencyError } from "./errors.js";

export type Token<T = unknown> = string | symbol | { new (...args: unknown[]): T };

export type Factory<T> = (container: Container) => T | Promise<T>;

export type Lifetime = "singleton" | "scoped" | "transient";

export interface Provider<T> {
  token: Token<T>;
  factory: Factory<T>;
  lifetime?: Lifetime;
}

interface ResolvedProvider {
  factory: Factory<unknown>;
  lifetime: Lifetime;
  cache?: unknown;
}

export class Container {
  private readonly providers = new Map<symbol, ResolvedProvider>();
  private readonly scopedInstances = new Map<symbol, unknown>();
  private readonly resolutionStack: symbol[] = [];
  private disposed = false;

  /**
   * Register a service provider
   */
  register<T>(provider: Provider<T>): void {
    this.assertNotDisposed();
    const key = this.toKey(provider.token);

    if (this.providers.has(key)) {
      throw new DependencyError(
        `Service already registered: ${this.tokenToString(provider.token)}`,
      );
    }

    this.providers.set(key, {
      factory: provider.factory,
      lifetime: provider.lifetime ?? "singleton",
    });
  }

  /**
   * Register a singleton service
   */
  registerSingleton<T>(token: Token<T>, factory: Factory<T>): void {
    this.register({ token, factory, lifetime: "singleton" });
  }

  /**
   * Register a scoped service
   */
  registerScoped<T>(token: Token<T>, factory: Factory<T>): void {
    this.register({ token, factory, lifetime: "scoped" });
  }

  /**
   * Register a transient service
   */
  registerTransient<T>(token: Token<T>, factory: Factory<T>): void {
    this.register({ token, factory, lifetime: "transient" });
  }

  /**
   * Resolve a service by token
   */
  async resolve<T>(token: Token<T>): Promise<T> {
    this.assertNotDisposed();
    const key = this.toKey(token);

    // Check for circular dependencies
    if (this.resolutionStack.includes(key)) {
      const chain = [...this.resolutionStack, key]
        .map((s) => this.tokenToString(this.findTokenBySymbol(s) ?? s))
        .join(" → ");
      throw new DependencyError(`Circular dependency detected: ${chain}`);
    }

    const provider = this.providers.get(key);
    if (!provider) {
      throw new DependencyError(
        `Service not registered: ${this.tokenToString(token)}`,
      );
    }

    // Check lifetime cache
    if (provider.lifetime === "singleton" && provider.cache !== undefined) {
      return provider.cache as T;
    }

    if (provider.lifetime === "scoped") {
      const scoped = this.scopedInstances.get(key);
      if (scoped !== undefined) {
        return scoped as T;
      }
    }

    this.resolutionStack.push(key);
    try {
      const instance = (await provider.factory(this)) as T;

      if (provider.lifetime === "singleton") {
        provider.cache = instance;
      } else if (provider.lifetime === "scoped") {
        this.scopedInstances.set(key, instance);
      }

      return instance;
    } finally {
      this.resolutionStack.pop();
    }
  }

  /**
   * Check if a service is registered
   */
  has<T>(token: Token<T>): boolean {
    return this.providers.has(this.toKey(token));
  }

  /**
   * Get all registered tokens
   */
  getRegisteredTokens(): string[] {
    return Array.from(this.providers.keys()).map((s) => s.toString());
  }

  /**
   * Begin a new scope
   */
  createScope(): Container {
    this.assertNotDisposed();
    const scope = new Container();

    // Copy providers to scope
    for (const [key, provider] of this.providers) {
      scope.providers.set(key, { ...provider });
    }

    // Copy singleton caches
    for (const [key, provider] of this.providers) {
      if (provider.lifetime === "singleton" && provider.cache !== undefined) {
        const scopeProvider = scope.providers.get(key);
        if (scopeProvider) {
          scopeProvider.cache = provider.cache;
        }
      }
    }

    return scope;
  }

  /**
   * Dispose all scoped instances
   */
  disposeScope(): void {
    this.scopedInstances.clear();
  }

  /**
   * Dispose all instances and clear providers
   */
  dispose(): void {
    this.scopedInstances.clear();
    for (const provider of this.providers.values()) {
      provider.cache = undefined;
    }
    this.providers.clear();
    this.disposed = true;
  }

  /**
   * Check if container is disposed
   */
  isDisposed(): boolean {
    return this.disposed;
  }

  /**
   * Assert container is not disposed
   */
  private assertNotDisposed(): void {
    if (this.disposed) {
      throw new DependencyError("Container has been disposed");
    }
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

  /**
   * Convert a token to a readable string
   */
  private tokenToString(token: Token<unknown>): string {
    if (typeof token === "symbol") {
      return token.toString();
    }
    if (typeof token === "string") {
      return token;
    }
    return token.name;
  }

  /**
   * Find token by symbol key
   */
  private findTokenBySymbol(symbol: symbol): Token<unknown> | undefined {
    for (const [key] of this.providers) {
      if (key === symbol) {
        return key;
      }
    }
    return undefined;
  }
}
