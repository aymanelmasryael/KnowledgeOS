/**
 * Persistence Error Hierarchy
 *
 * Unified error types for the Persistence subsystem.
 * Maps to error codes from Persistence Architecture Spec §14.
 */

import { KernelError } from "@knowledgeos/kernel";
import type { KernelErrorOptions } from "@knowledgeos/kernel";

export type PersistenceErrorCode =
  | "BACKEND_UNAVAILABLE"
  | "BACKEND_NOT_INITIALIZED"
  | "BACKEND_CORRUPTED"
  | "BACKEND_TIMEOUT"
  | "STORAGE_QUOTA_EXCEEDED"
  | "SERIALIZATION_FAILED"
  | "DESERIALIZATION_FAILED"
  | "FORMAT_MISMATCH"
  | "VERSION_CONFLICT"
  | "RECOVERY_FAILED"
  | "INTEGRITY_VIOLATION"
  | "REFERENCE_VIOLATION"
  | "PERSIST_FAILED"
  | "PARTIAL_PERSIST"
  | "CLEAR_FAILED"
  | "PERSISTENCE_INTERNAL_ERROR"
  | "ALREADY_INITIALIZED"
  | "INVALID_CONFIGURATION";

export interface PersistenceErrorDetail {
  readonly code: PersistenceErrorCode;
  readonly retryable: boolean;
  readonly context?: Record<string, unknown>;
}

export class PersistenceError extends KernelError {
  readonly persistenceCode: PersistenceErrorCode;
  readonly retryable: boolean;
  readonly errorContext?: Record<string, unknown>;

  constructor(
    message: string,
    detail: PersistenceErrorDetail,
    options?: Partial<KernelErrorOptions>,
  ) {
    super({
      code: detail.code,
      message,
      category: "service",
      severity: options?.severity ?? "error",
      cause: options?.cause,
    });
    this.name = "PersistenceError";
    this.persistenceCode = detail.code;
    this.retryable = detail.retryable;
    this.errorContext = detail.context;
  }
}

export function persistenceError(
  code: PersistenceErrorCode,
  message: string,
  context?: Record<string, unknown>,
): PersistenceError {
  const retryableMap: Record<PersistenceErrorCode, boolean> = {
    BACKEND_UNAVAILABLE: true,
    BACKEND_NOT_INITIALIZED: false,
    BACKEND_CORRUPTED: false,
    BACKEND_TIMEOUT: true,
    STORAGE_QUOTA_EXCEEDED: false,
    SERIALIZATION_FAILED: false,
    DESERIALIZATION_FAILED: false,
    FORMAT_MISMATCH: false,
    VERSION_CONFLICT: false,
    RECOVERY_FAILED: false,
    INTEGRITY_VIOLATION: false,
    REFERENCE_VIOLATION: false,
    PERSIST_FAILED: true,
    PARTIAL_PERSIST: false,
    CLEAR_FAILED: true,
    PERSISTENCE_INTERNAL_ERROR: false,
    ALREADY_INITIALIZED: false,
    INVALID_CONFIGURATION: false,
  };

  return new PersistenceError(message, {
    code,
    retryable: retryableMap[code],
    context,
  });
}
