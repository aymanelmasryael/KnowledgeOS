/**
 * KnowledgeOS TypeScript SDK — Error Types
 *
 * SDK error types are thin wrappers over the Public API error model.
 * No error model duplication — SDK maps API errors into SDK-friendly shapes.
 */

import type { SDKError, SDKErrorDetail } from "./types";

// ─── SDK Error Class ─────────────────────────────────────────

export class KnowledgeSDKError extends Error implements SDKError {
  readonly code: string;
  readonly category: string;
  readonly recoverable: boolean;
  readonly retryable: boolean;
  readonly retryAfter: number | null;
  readonly details: SDKErrorDetail[];
  readonly suggestion: string | null;
  readonly documentationUrl: string | null;

  constructor(params: {
    code: string;
    message: string;
    category: string;
    recoverable?: boolean;
    retryable?: boolean;
    retryAfter?: number | null;
    details?: SDKErrorDetail[];
    suggestion?: string | null;
    documentationUrl?: string | null;
  }) {
    super(params.message);
    this.name = "KnowledgeSDKError";
    this.code = params.code;
    this.category = params.category;
    this.recoverable = params.recoverable ?? false;
    this.retryable = params.retryable ?? false;
    this.retryAfter = params.retryAfter ?? null;
    this.details = params.details ?? [];
    this.suggestion = params.suggestion ?? null;
    this.documentationUrl = params.documentationUrl ?? null;
  }

  toJSON(): SDKError {
    return {
      code: this.code,
      message: this.message,
      category: this.category,
      recoverable: this.recoverable,
      retryable: this.retryable,
      retryAfter: this.retryAfter,
      details: this.details,
      suggestion: this.suggestion,
      documentationUrl: this.documentationUrl,
    };
  }
}

// ─── Specific SDK Errors ─────────────────────────────────────

export class ConfigurationError extends KnowledgeSDKError {
  constructor(message: string, details?: SDKErrorDetail[]) {
    super({
      code: "SDK-CONFIG-001",
      message,
      category: "configuration",
      recoverable: false,
      retryable: false,
      details,
    });
    this.name = "ConfigurationError";
  }
}

export class TransportError extends KnowledgeSDKError {
  constructor(message: string, details?: SDKErrorDetail[]) {
    super({
      code: "SDK-TRANSPORT-001",
      message,
      category: "transport",
      recoverable: true,
      retryable: true,
      details,
    });
    this.name = "TransportError";
  }
}

export class AuthenticationError extends KnowledgeSDKError {
  constructor(message: string, details?: SDKErrorDetail[]) {
    super({
      code: "SDK-AUTH-001",
      message,
      category: "authentication",
      recoverable: false,
      retryable: false,
      details,
    });
    this.name = "AuthenticationError";
  }
}

export class OperationError extends KnowledgeSDKError {
  constructor(message: string, details?: SDKErrorDetail[]) {
    super({
      code: "SDK-OP-001",
      message,
      category: "operation",
      recoverable: true,
      retryable: false,
      details,
    });
    this.name = "OperationError";
  }
}

export class VersionError extends KnowledgeSDKError {
  constructor(message: string, details?: SDKErrorDetail[]) {
    super({
      code: "SDK-VERSION-001",
      message,
      category: "versioning",
      recoverable: true,
      retryable: false,
      details,
    });
    this.name = "VersionError";
  }
}

export class DiscoveryError extends KnowledgeSDKError {
  constructor(message: string, details?: SDKErrorDetail[]) {
    super({
      code: "SDK-DISCOVERY-001",
      message,
      category: "discovery",
      recoverable: true,
      retryable: true,
      details,
    });
    this.name = "DiscoveryError";
  }
}

// ─── Error Mapping ───────────────────────────────────────────

export function mapAPIError(apiError: {
  code: string;
  message: string;
  category?: string;
  recoverable?: boolean;
  retryable?: boolean;
  retryAfterMs?: number | null;
  fields?: Array<{ field: string; code: string; message: string }>;
  suggestion?: string | null;
  documentationUrl?: string | null;
}): KnowledgeSDKError {
  const details: SDKErrorDetail[] = (apiError.fields ?? []).map(
    (f) => ({ field: f.field, code: f.code, message: f.message })
  );

  return new KnowledgeSDKError({
    code: apiError.code,
    message: apiError.message,
    category: apiError.category ?? "unknown",
    recoverable: apiError.recoverable ?? false,
    retryable: apiError.retryable ?? false,
    retryAfter: apiError.retryAfterMs ?? null,
    details,
    suggestion: apiError.suggestion ?? null,
    documentationUrl: apiError.documentationUrl ?? null,
  });
}
