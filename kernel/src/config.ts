/**
 * Config — Configuration management for KnowledgeOS
 *
 * The Config module provides type-safe, validated configuration management.
 * Configuration is immutable after creation.
 *
 * @see specs/Kernel-Specification.md
 */

export type ConfigValue = string | number | boolean | null | ConfigValue[] | { [key: string]: ConfigValue };

export interface ConfigSchema {
  [key: string]: ConfigSchema | ConfigValue;
}

export class Config<T extends ConfigSchema = ConfigSchema> {
  private readonly data: Readonly<T>;

  constructor(data: T) {
    this.data = Object.freeze(structuredClone(data));
  }

  /**
   * Get a configuration value by path
   */
  get<K extends keyof T>(key: K): T[K] {
    return this.data[key];
  }

  /**
   * Get a nested configuration value by dot-separated path
   */
  getByPath(path: string): ConfigValue | undefined {
    const keys = path.split(".");
    let current: unknown = this.data;

    for (const key of keys) {
      if (current === null || current === undefined || typeof current !== "object") {
        return undefined;
      }
      current = (current as Record<string, unknown>)[key];
    }

    return current as ConfigValue | undefined;
  }

  /**
   * Get all configuration keys
   */
  keys(): string[] {
    return Object.keys(this.data);
  }

  /**
   * Get the full configuration data
   */
  toObject(): Readonly<T> {
    return this.data;
  }

  /**
   * Check if a key exists
   */
  has(key: string): boolean {
    return key in this.data;
  }
}
