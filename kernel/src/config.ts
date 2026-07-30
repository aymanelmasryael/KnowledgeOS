/**
 * Config — Configuration management for KnowledgeOS
 *
 * The Config module provides type-safe, validated configuration management.
 * Configuration is immutable after creation.
 *
 * Features:
 * - Type-safe access
 * - Dot-notation path access
 * - Validation
 * - Environment variable support
 * - Immutability
 *
 * @see specs/Kernel-Specification.md
 */

import { ConfigurationError } from "./errors.js";

export type ConfigValue =
  | string
  | number
  | boolean
  | null
  | ConfigValue[]
  | { [key: string]: ConfigValue };

export interface ConfigSchema {
  [key: string]: ConfigSchema | ConfigValue;
}

export interface ConfigValidationRule {
  readonly field: string;
  readonly required?: boolean;
  readonly type?: "string" | "number" | "boolean" | "object" | "array";
  readonly min?: number;
  readonly max?: number;
  readonly pattern?: RegExp;
  readonly validate?: (value: ConfigValue) => boolean;
  readonly message?: string;
}

export class Config<T extends ConfigSchema = ConfigSchema> {
  private readonly data: Readonly<T>;
  private readonly validationErrors: string[] = [];

  constructor(data: T, validationRules?: ConfigValidationRule[]) {
    this.data = Object.freeze(structuredClone(data));

    if (validationRules) {
      this.validationErrors = this.validate(validationRules);
    }
  }

  /**
   * Get a configuration value by key
   */
  get<K extends keyof T>(key: K): T[K] {
    return this.data[key];
  }

  /**
   * Get a configuration value with type assertion
   */
  getAs<K extends keyof T, R>(key: K): R {
    return this.data[key] as unknown as R;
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
   * Get a nested configuration value with default
   */
  getOrDefault<K extends keyof T>(key: K, defaultValue: T[K]): T[K] {
    const value = this.data[key];
    return value === undefined ? defaultValue : value;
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

  /**
   * Check if validation passed
   */
  isValid(): boolean {
    return this.validationErrors.length === 0;
  }

  /**
   * Get validation errors
   */
  getValidationErrors(): string[] {
    return [...this.validationErrors];
  }

  /**
   * Create a new Config from environment variables
   */
  static fromEnv<T extends ConfigSchema>(
    prefix: string,
    schema: T,
  ): Config<T> {
    const data = structuredClone(schema) as Record<string, unknown>;

    for (const key of Object.keys(schema)) {
      const envKey = `${prefix}_${key.toUpperCase()}`;
      const envValue = process.env[envKey];

      if (envValue !== undefined) {
        const original = schema[key];
        if (typeof original === "number") {
          data[key] = Number(envValue);
        } else if (typeof original === "boolean") {
          data[key] = envValue === "true" || envValue === "1";
        } else {
          data[key] = envValue;
        }
      }
    }

    return new Config(data as T);
  }

  /**
   * Merge two configurations (second overrides first)
   */
  merge<U extends ConfigSchema>(other: Config<U>): Config<T & U> {
    const merged = {
      ...structuredClone(this.data),
      ...structuredClone(other.data),
    };
    return new Config(merged as T & U);
  }

  /**
   * Validate configuration against rules
   */
  private validate(rules: ConfigValidationRule[]): string[] {
    const errors: string[] = [];

    for (const rule of rules) {
      const value = this.getByPath(rule.field);

      if (rule.required && (value === undefined || value === null)) {
        errors.push(rule.message ?? `Field "${rule.field}" is required`);
        continue;
      }

      if (value === undefined || value === null) {
        continue;
      }

      if (rule.type && typeof value !== rule.type) {
        errors.push(
          rule.message ?? `Field "${rule.field}" must be of type ${rule.type}, got ${typeof value}`,
        );
        continue;
      }

      if (rule.min !== undefined && typeof value === "number" && value < rule.min) {
        errors.push(
          rule.message ?? `Field "${rule.field}" must be >= ${rule.min}, got ${value}`,
        );
      }

      if (rule.max !== undefined && typeof value === "number" && value > rule.max) {
        errors.push(
          rule.message ?? `Field "${rule.field}" must be <= ${rule.max}, got ${value}`,
        );
      }

      if (rule.pattern && typeof value === "string" && !rule.pattern.test(value)) {
        errors.push(
          rule.message ?? `Field "${rule.field}" does not match pattern ${rule.pattern}`,
        );
      }

      if (rule.validate && !rule.validate(value)) {
        errors.push(rule.message ?? `Field "${rule.field}" failed custom validation`);
      }
    }

    return errors;
  }

  /**
   * Create Config with validation, throw on invalid
   */
  static create<T extends ConfigSchema>(
    data: T,
    rules?: ConfigValidationRule[],
  ): Config<T> {
    const config = new Config(data, rules);

    if (!config.isValid()) {
      throw new ConfigurationError(
        `Configuration validation failed: ${config.getValidationErrors().join(", ")}`,
      );
    }

    return config;
  }
}
