/**
 * KnowledgeOS Public API — Error Hierarchy & Error Catalog
 *
 * Transport-agnostic errors extending the platform error hierarchy.
 * The Error Catalog provides stable error codes with severity, recoverability,
 * retry recommendations, and documentation links.
 *
 * @see specs/Public-API-Architecture-Specification.md
 */

import { KernelError } from "@knowledgeos/kernel";
import type { KernelErrorOptions } from "@knowledgeos/kernel";

// ─── API Error Categories ────────────────────────────────────

export type ApiErrorCategory =
  | "authentication"
  | "authorization"
  | "validation"
  | "not_found"
  | "conflict"
  | "rate_limit"
  | "timeout"
  | "internal"
  | "transport"
  | "contract";

// ─── Error Catalog Entry ─────────────────────────────────────

export interface ErrorCatalogEntry {
  readonly code: string;
  readonly name: string;
  readonly category: ApiErrorCategory;
  readonly severity: "error" | "warning" | "info";
  readonly recoverable: boolean;
  readonly retryable: boolean;
  readonly retryAfterMs: number | null;
  readonly documentationUrl: string;
  readonly description: string;
}

// ─── Error Catalog ───────────────────────────────────────────

export const ERROR_CATALOG: readonly ErrorCatalogEntry[] = [
  // Authentication
  { code: "API-AUTH-001", name: "AuthenticationRequired", category: "authentication", severity: "error", recoverable: false, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-AUTH-001", description: "Authentication credentials are required" },
  { code: "API-AUTH-002", name: "InvalidToken", category: "authentication", severity: "error", recoverable: true, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-AUTH-002", description: "The provided authentication token is invalid or expired" },
  { code: "API-AUTH-003", name: "AuthenticationFailed", category: "authentication", severity: "error", recoverable: true, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-AUTH-003", description: "Authentication failed" },

  // Authorization
  { code: "API-AUTHZ-001", name: "InsufficientPermissions", category: "authorization", severity: "error", recoverable: false, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-AUTHZ-001", description: "Insufficient permissions for this operation" },
  { code: "API-AUTHZ-002", name: "AccessDenied", category: "authorization", severity: "error", recoverable: false, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-AUTHZ-002", description: "Access denied to the requested resource" },
  { code: "API-AUTHZ-003", name: "ScopeViolation", category: "authorization", severity: "error", recoverable: false, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-AUTHZ-003", description: "Operation requires a scope not present in the token" },

  // Validation
  { code: "API-VAL-001", name: "RequestValidationFailed", category: "validation", severity: "error", recoverable: true, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-VAL-001", description: "The request failed validation" },
  { code: "API-VAL-002", name: "InvalidParameter", category: "validation", severity: "error", recoverable: true, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-VAL-002", description: "A request parameter is invalid" },
  { code: "API-VAL-003", name: "MissingRequiredField", category: "validation", severity: "error", recoverable: true, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-VAL-003", description: "A required field is missing from the request" },
  { code: "API-VAL-004", name: "TypeMismatch", category: "validation", severity: "error", recoverable: true, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-VAL-004", description: "A field value does not match the expected type" },
  { code: "API-VAL-005", name: "ConstraintViolation", category: "validation", severity: "error", recoverable: true, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-VAL-005", description: "A field value violates a constraint" },

  // Not Found
  { code: "API-NF-001", name: "OperationNotFound", category: "not_found", severity: "error", recoverable: false, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-NF-001", description: "The requested operation does not exist" },
  { code: "API-NF-002", name: "ResourceNotFound", category: "not_found", severity: "error", recoverable: false, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-NF-002", description: "The requested resource was not found" },
  { code: "API-NF-003", name: "VersionNotFound", category: "not_found", severity: "error", recoverable: false, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-NF-003", description: "The requested API version does not exist" },

  // Conflict
  { code: "API-CF-001", name: "Conflict", category: "conflict", severity: "error", recoverable: true, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-CF-001", description: "The request conflicts with the current state" },
  { code: "API-CF-002", name: "VersionConflict", category: "conflict", severity: "error", recoverable: true, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-CF-002", description: "Optimistic concurrency version conflict" },
  { code: "API-CF-003", name: "IdempotencyKeyReplay", category: "conflict", severity: "warning", recoverable: false, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-CF-003", description: "This idempotency key has already been used" },

  // Rate Limit
  { code: "API-RL-001", name: "RateLimitExceeded", category: "rate_limit", severity: "error", recoverable: true, retryable: true, retryAfterMs: 1000, documentationUrl: "/docs/errors/API-RL-001", description: "Rate limit exceeded" },
  { code: "API-RL-002", name: "QuotaExceeded", category: "rate_limit", severity: "error", recoverable: true, retryable: true, retryAfterMs: 60000, documentationUrl: "/docs/errors/API-RL-002", description: "Quota exceeded" },

  // Timeout
  { code: "API-TO-001", name: "RequestTimeout", category: "timeout", severity: "error", recoverable: true, retryable: true, retryAfterMs: 1000, documentationUrl: "/docs/errors/API-TO-001", description: "The request timed out" },
  { code: "API-TO-002", name: "OperationTimeout", category: "timeout", severity: "error", recoverable: true, retryable: true, retryAfterMs: 1000, documentationUrl: "/docs/errors/API-TO-002", description: "The operation execution timed out" },

  // Internal
  { code: "API-INT-001", name: "InternalServerError", category: "internal", severity: "error", recoverable: false, retryable: true, retryAfterMs: 1000, documentationUrl: "/docs/errors/API-INT-001", description: "An unexpected internal error occurred" },
  { code: "API-INT-002", name: "ServiceUnavailable", category: "internal", severity: "error", recoverable: true, retryable: true, retryAfterMs: 5000, documentationUrl: "/docs/errors/API-INT-002", description: "A required service is unavailable" },
  { code: "API-INT-003", name: "DependencyFailure", category: "internal", severity: "error", recoverable: true, retryable: true, retryAfterMs: 1000, documentationUrl: "/docs/errors/API-INT-003", description: "A downstream dependency failed" },

  // Transport
  { code: "API-TR-001", name: "UnsupportedTransport", category: "transport", severity: "error", recoverable: false, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-TR-001", description: "The requested transport is not supported" },
  { code: "API-TR-002", name: "SerializationError", category: "transport", severity: "error", recoverable: false, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-TR-002", description: "Failed to serialize or deserialize the message" },

  // Contract
  { code: "API-CT-001", name: "ContractViolation", category: "contract", severity: "error", recoverable: false, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-CT-001", description: "The request violates the operation contract" },
  { code: "API-CT-002", name: "DeprecatedOperation", category: "contract", severity: "warning", recoverable: true, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-CT-002", description: "This operation is deprecated" },
  { code: "API-CT-003", name: "ExperimentalOperation", category: "contract", severity: "info", recoverable: true, retryable: false, retryAfterMs: null, documentationUrl: "/docs/errors/API-CT-003", description: "This operation is experimental and may change" },
] as const;

// ─── Error Catalog Lookup ────────────────────────────────────

export function lookupError(code: string): ErrorCatalogEntry | undefined {
  return ERROR_CATALOG.find((e) => e.code === code);
}

export function getErrorsByCategory(category: ApiErrorCategory): ErrorCatalogEntry[] {
  return ERROR_CATALOG.filter((e) => e.category === category);
}

export function getRetryableErrors(): ErrorCatalogEntry[] {
  return ERROR_CATALOG.filter((e) => e.retryable);
}

export function getRecoverableErrors(): ErrorCatalogEntry[] {
  return ERROR_CATALOG.filter((e) => e.recoverable);
}

// ─── API Error Class ─────────────────────────────────────────

export interface ApiErrorOptions {
  readonly code: string;
  readonly message: string;
  readonly category: ApiErrorCategory;
  readonly severity?: "error" | "warning" | "info";
  readonly recoverable?: boolean;
  readonly retryable?: boolean;
  readonly retryAfterMs?: number | null;
  readonly details?: Array<{
    readonly field: string;
    readonly code: string;
    readonly message: string;
    readonly expected?: string;
    readonly received?: string;
  }>;
  readonly suggestion?: string;
  readonly documentationUrl?: string;
  readonly cause?: Error;
}

export class ApiError extends KernelError {
  readonly apiCategory: ApiErrorCategory;
  readonly recoverable: boolean;
  readonly retryable: boolean;
  readonly retryAfterMs: number | null;
  readonly apiDetails: ReadonlyArray<{
    readonly field: string;
    readonly code: string;
    readonly message: string;
    readonly expected: string | null;
    readonly received: string | null;
  }>;
  readonly suggestion: string | undefined;
  readonly documentationUrl: string | null;

  constructor(options: ApiErrorOptions) {
    const catalogEntry = lookupError(options.code);
    super({
      code: options.code,
      message: options.message,
      category: options.category as KernelErrorOptions["category"],
      severity: options.severity ?? catalogEntry?.severity ?? "error",
      details: options.details?.map((d) => ({
        field: d.field,
        code: d.code,
        message: d.message,
        expected: d.expected,
        received: d.received,
      })),
      suggestion: options.suggestion,
      cause: options.cause,
    });
    this.name = "ApiError";
    this.apiCategory = options.category;
    this.recoverable = options.recoverable ?? catalogEntry?.recoverable ?? false;
    this.retryable = options.retryable ?? catalogEntry?.retryable ?? false;
    this.retryAfterMs = options.retryAfterMs ?? catalogEntry?.retryAfterMs ?? null;
    this.apiDetails = (options.details ?? []).map((d) => ({
      field: d.field,
      code: d.code,
      message: d.message,
      expected: d.expected ?? null,
      received: d.received ?? null,
    }));
    this.suggestion = options.suggestion ?? catalogEntry?.description ?? undefined;
    this.documentationUrl = options.documentationUrl ?? catalogEntry?.documentationUrl ?? null;
  }

  toApiError(): import("./types.js").ApiError {
    return {
      code: this.code,
      message: this.message,
      category: this.apiCategory,
      severity: this.severity,
      recoverable: this.recoverable,
      retryable: this.retryable,
      retryAfter: this.retryAfterMs,
      details: this.apiDetails.map((d) => ({
        field: d.field,
        code: d.code,
        message: d.message,
        expected: d.expected,
        received: d.received,
      })),
      suggestion: this.suggestion ?? null,
      documentationUrl: this.documentationUrl,
      traceId: null,
    };
  }
}

// ─── Factory Helpers ─────────────────────────────────────────

export function apiError(code: string, message: string, extra?: Partial<ApiErrorOptions>): ApiError {
  const entry = lookupError(code);
  return new ApiError({
    code,
    message,
    category: extra?.category ?? entry?.category ?? "internal",
    ...extra,
  });
}

export function authenticationError(message: string, extra?: Partial<ApiErrorOptions>): ApiError {
  return new ApiError({ code: "API-AUTH-001", message, category: "authentication", ...extra });
}

export function authorizationError(message: string, extra?: Partial<ApiErrorOptions>): ApiError {
  return new ApiError({ code: "API-AUTHZ-001", message, category: "authorization", ...extra });
}

export function validationError(message: string, extra?: Partial<ApiErrorOptions>): ApiError {
  return new ApiError({ code: "API-VAL-001", message, category: "validation", ...extra });
}

export function notFoundError(message: string, extra?: Partial<ApiErrorOptions>): ApiError {
  return new ApiError({ code: "API-NF-002", message, category: "not_found", ...extra });
}

export function conflictError(message: string, extra?: Partial<ApiErrorOptions>): ApiError {
  return new ApiError({ code: "API-CF-001", message, category: "conflict", ...extra });
}

export function rateLimitError(message: string, extra?: Partial<ApiErrorOptions>): ApiError {
  return new ApiError({ code: "API-RL-001", message, category: "rate_limit", ...extra });
}

export function timeoutError(message: string, extra?: Partial<ApiErrorOptions>): ApiError {
  return new ApiError({ code: "API-TO-001", message, category: "timeout", ...extra });
}

export function internalError(message: string, extra?: Partial<ApiErrorOptions>): ApiError {
  return new ApiError({ code: "API-INT-001", message, category: "internal", ...extra });
}

export function contractError(message: string, extra?: Partial<ApiErrorOptions>): ApiError {
  return new ApiError({ code: "API-CT-001", message, category: "contract", ...extra });
}
