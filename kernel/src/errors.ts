/**
 * KnowledgeOS Kernel Error System
 *
 * Unified error hierarchy for the Kernel and all subsystems.
 * Every error has a code, message, category, and optional details.
 */

export type ErrorCategory =
  | "kernel"
  | "configuration"
  | "dependency"
  | "lifecycle"
  | "event"
  | "service"
  | "validation"
  | "transport"
  | "internal";

export type ErrorSeverity = "error" | "warning" | "info";

export interface ErrorDetail {
  readonly field?: string;
  readonly code: string;
  readonly message: string;
  readonly expected?: string;
  readonly received?: string;
}

export interface KernelErrorOptions {
  readonly code: string;
  readonly message: string;
  readonly category: ErrorCategory;
  readonly severity?: ErrorSeverity;
  readonly details?: ErrorDetail[];
  readonly suggestion?: string;
  readonly cause?: Error;
}

/**
 * Base error class for all KnowledgeOS errors
 */
export class KernelError extends Error {
  readonly code: string;
  readonly category: ErrorCategory;
  readonly severity: ErrorSeverity;
  readonly details: ReadonlyArray<ErrorDetail>;
  readonly suggestion?: string;
  readonly timestamp: string;

  constructor(options: KernelErrorOptions) {
    super(options.message);
    this.name = "KernelError";
    this.code = options.code;
    this.category = options.category;
    this.severity = options.severity ?? "error";
    this.details = options.details ?? [];
    this.suggestion = options.suggestion;
    this.timestamp = new Date().toISOString();

    if (options.cause) {
      (this as { cause: Error }).cause = options.cause;
    }
  }

  toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      category: this.category,
      severity: this.severity,
      details: this.details,
      suggestion: this.suggestion,
      timestamp: this.timestamp,
    };
  }
}

/**
 * Configuration errors
 */
export class ConfigurationError extends KernelError {
  constructor(message: string, options?: Partial<KernelErrorOptions>) {
    super({
      code: options?.code ?? "CONFIG-001",
      message,
      category: "configuration",
      severity: options?.severity ?? "error",
      details: options?.details,
      suggestion: options?.suggestion,
      cause: options?.cause,
    });
    this.name = "ConfigurationError";
  }
}

/**
 * Dependency injection errors
 */
export class DependencyError extends KernelError {
  constructor(message: string, options?: Partial<KernelErrorOptions>) {
    super({
      code: options?.code ?? "DEP-001",
      message,
      category: "dependency",
      severity: options?.severity ?? "error",
      details: options?.details,
      suggestion: options?.suggestion,
      cause: options?.cause,
    });
    this.name = "DependencyError";
  }
}

/**
 * Lifecycle errors
 */
export class LifecycleError extends KernelError {
  constructor(message: string, options?: Partial<KernelErrorOptions>) {
    super({
      code: options?.code ?? "LIFECYCLE-001",
      message,
      category: "lifecycle",
      severity: options?.severity ?? "error",
      details: options?.details,
      suggestion: options?.suggestion,
      cause: options?.cause,
    });
    this.name = "LifecycleError";
  }
}

/**
 * Event bus errors
 */
export class EventError extends KernelError {
  constructor(message: string, options?: Partial<KernelErrorOptions>) {
    super({
      code: options?.code ?? "EVENT-001",
      message,
      category: "event",
      severity: options?.severity ?? "error",
      details: options?.details,
      suggestion: options?.suggestion,
      cause: options?.cause,
    });
    this.name = "EventError";
  }
}

/**
 * Service registry errors
 */
export class ServiceError extends KernelError {
  constructor(message: string, options?: Partial<KernelErrorOptions>) {
    super({
      code: options?.code ?? "SERVICE-001",
      message,
      category: "service",
      severity: options?.severity ?? "error",
      details: options?.details,
      suggestion: options?.suggestion,
      cause: options?.cause,
    });
    this.name = "ServiceError";
  }
}

/**
 * Validation errors
 */
export class ValidationError extends KernelError {
  constructor(message: string, options?: Partial<KernelErrorOptions>) {
    super({
      code: options?.code ?? "VAL-001",
      message,
      category: "validation",
      severity: options?.severity ?? "error",
      details: options?.details,
      suggestion: options?.suggestion,
      cause: options?.cause,
    });
    this.name = "ValidationError";
  }
}
