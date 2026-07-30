/**
 * Plugin System Error Hierarchy
 *
 * @see specs/Plugin-API-Specification.md §7
 */

import { KernelError } from "@knowledgeos/kernel";
import type { KernelErrorOptions } from "@knowledgeos/kernel";

export type PluginErrorCode =
  | "INVALID_MANIFEST"
  | "PLATFORM_INCOMPATIBLE"
  | "PLUGIN_ALREADY_INSTALLED"
  | "DEPENDENCY_UNRESOLVED"
  | "DEPENDENCY_VERSION_CONFLICT"
  | "CIRCULAR_DEPENDENCY"
  | "INSTALLATION_FAILED"
  | "LOAD_FAILED"
  | "INVALID_EXPORTS"
  | "INITIALIZATION_FAILED"
  | "ACTIVATION_FAILED"
  | "INSUFFICIENT_CAPABILITIES"
  | "CAPABILITY_DENIED"
  | "PLUGIN_NOT_FOUND"
  | "PLUGIN_NOT_ACTIVE"
  | "INVALID_STATE_TRANSITION"
  | "EVENT_DELIVERY_FAILED"
  | "STORAGE_FAILED"
  | "INTERNAL_ERROR";

export type PluginErrorCategory =
  | "installation"
  | "loading"
  | "activation"
  | "capability"
  | "lookup"
  | "runtime"
  | "lifecycle"
  | "event"
  | "storage"
  | "system";

export interface PluginErrorDetail {
  readonly code: PluginErrorCode;
  readonly category: PluginErrorCategory;
  readonly retryable: boolean;
  readonly context?: Record<string, unknown>;
}

export class PluginError extends KernelError {
  readonly pluginCode: PluginErrorCode;
  readonly pluginCategory: PluginErrorCategory;
  readonly retryable: boolean;
  readonly errorContext?: Record<string, unknown>;

  constructor(
    message: string,
    detail: PluginErrorDetail,
    options?: Partial<KernelErrorOptions>,
  ) {
    super({
      code: detail.code,
      message,
      category: "service",
      severity: options?.severity ?? "error",
      cause: options?.cause,
    });
    this.name = "PluginError";
    this.pluginCode = detail.code;
    this.pluginCategory = detail.category;
    this.retryable = detail.retryable;
    this.errorContext = detail.context;
  }
}

const ERROR_CONFIG: Record<PluginErrorCode, { category: PluginErrorCategory; retryable: boolean }> = {
  INVALID_MANIFEST:             { category: "installation", retryable: false },
  PLATFORM_INCOMPATIBLE:        { category: "installation", retryable: false },
  PLUGIN_ALREADY_INSTALLED:     { category: "installation", retryable: false },
  DEPENDENCY_UNRESOLVED:        { category: "installation", retryable: false },
  DEPENDENCY_VERSION_CONFLICT:  { category: "installation", retryable: false },
  CIRCULAR_DEPENDENCY:          { category: "installation", retryable: false },
  INSTALLATION_FAILED:          { category: "installation", retryable: false },
  LOAD_FAILED:                  { category: "loading",      retryable: false },
  INVALID_EXPORTS:              { category: "loading",      retryable: false },
  INITIALIZATION_FAILED:        { category: "activation",   retryable: false },
  ACTIVATION_FAILED:            { category: "activation",   retryable: false },
  INSUFFICIENT_CAPABILITIES:    { category: "capability",   retryable: false },
  CAPABILITY_DENIED:            { category: "capability",   retryable: false },
  PLUGIN_NOT_FOUND:             { category: "lookup",       retryable: false },
  PLUGIN_NOT_ACTIVE:            { category: "runtime",      retryable: false },
  INVALID_STATE_TRANSITION:     { category: "lifecycle",    retryable: false },
  EVENT_DELIVERY_FAILED:        { category: "event",        retryable: true  },
  STORAGE_FAILED:               { category: "storage",      retryable: true  },
  INTERNAL_ERROR:               { category: "system",       retryable: false },
};

export function pluginError(
  code: PluginErrorCode,
  message: string,
  context?: Record<string, unknown>,
): PluginError {
  const config = ERROR_CONFIG[code];
  return new PluginError(message, {
    code,
    category: config.category,
    retryable: config.retryable,
    context,
  });
}
