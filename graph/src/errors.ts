/**
 * Knowledge Graph Error Hierarchy
 *
 * Unified error types for the Knowledge Graph subsystem.
 * Maps to error codes from Knowledge Graph API Specification (Document 7.4 §10).
 *
 * @see specs/Knowledge-Graph-API-Specification.md
 */

import { KernelError } from "@knowledgeos/kernel";
import type { KernelErrorOptions } from "@knowledgeos/kernel";

export type GraphErrorCode =
  | "GRAPH_NOT_ACTIVE"
  | "GRAPH_NOT_INITIALIZED"
  | "NO_TRANSACTION"
  | "TRANSACTION_ALREADY_OPEN"
  | "COMMIT_FAILED"
  | "PARTICIPANT_NOT_REGISTERED"
  | "PARTICIPANT_ALREADY_REGISTERED"
  | "PARTICIPANT_NOT_FOUND"
  | "NODE_NOT_FOUND"
  | "EDGE_NOT_FOUND"
  | "SOURCE_NOT_FOUND"
  | "TARGET_NOT_FOUND"
  | "OBJECT_NOT_FOUND"
  | "DUPLICATE_NODE"
  | "INVALID_LABEL"
  | "INVALID_DIRECTION"
  | "LABEL_ALREADY_EXISTS"
  | "LABEL_NOT_FOUND"
  | "CONSISTENCY_VIOLATION"
  | "INTERNAL_ERROR";

export type GraphErrorCategory =
  | "lifecycle"
  | "transaction"
  | "registration"
  | "entity"
  | "integrity"
  | "validation"
  | "system";

export interface GraphErrorDetail {
  readonly code: GraphErrorCode;
  readonly category: GraphErrorCategory;
  readonly retryable: boolean;
  readonly context?: Record<string, unknown>;
}

export class GraphError extends KernelError {
  readonly graphCode: GraphErrorCode;
  readonly graphCategory: GraphErrorCategory;
  readonly retryable: boolean;
  readonly errorContext?: Record<string, unknown>;

  constructor(
    message: string,
    detail: GraphErrorDetail,
    options?: Partial<KernelErrorOptions>,
  ) {
    super({
      code: detail.code,
      message,
      category: "service",
      severity: options?.severity ?? "error",
      cause: options?.cause,
    });
    this.name = "GraphError";
    this.graphCode = detail.code;
    this.graphCategory = detail.category;
    this.retryable = detail.retryable;
    this.errorContext = detail.context;
  }
}

const ERROR_CONFIG: Record<GraphErrorCode, { category: GraphErrorCategory; retryable: boolean }> = {
  GRAPH_NOT_ACTIVE:             { category: "lifecycle",      retryable: false },
  GRAPH_NOT_INITIALIZED:        { category: "lifecycle",      retryable: false },
  NO_TRANSACTION:               { category: "transaction",    retryable: false },
  TRANSACTION_ALREADY_OPEN:     { category: "transaction",    retryable: false },
  COMMIT_FAILED:                { category: "transaction",    retryable: true  },
  PARTICIPANT_NOT_REGISTERED:   { category: "registration",   retryable: false },
  PARTICIPANT_ALREADY_REGISTERED: { category: "registration", retryable: false },
  PARTICIPANT_NOT_FOUND:        { category: "registration",   retryable: false },
  NODE_NOT_FOUND:               { category: "entity",         retryable: false },
  EDGE_NOT_FOUND:               { category: "entity",         retryable: false },
  SOURCE_NOT_FOUND:             { category: "entity",         retryable: false },
  TARGET_NOT_FOUND:             { category: "entity",         retryable: false },
  OBJECT_NOT_FOUND:             { category: "entity",         retryable: false },
  DUPLICATE_NODE:               { category: "integrity",      retryable: false },
  INVALID_LABEL:                { category: "validation",     retryable: false },
  INVALID_DIRECTION:            { category: "validation",     retryable: false },
  LABEL_ALREADY_EXISTS:         { category: "integrity",      retryable: false },
  LABEL_NOT_FOUND:              { category: "integrity",      retryable: false },
  CONSISTENCY_VIOLATION:        { category: "integrity",      retryable: false },
  INTERNAL_ERROR:               { category: "system",         retryable: true  },
};

export function graphError(
  code: GraphErrorCode,
  message: string,
  context?: Record<string, unknown>,
): GraphError {
  const config = ERROR_CONFIG[code];
  return new GraphError(message, {
    code,
    category: config.category,
    retryable: config.retryable,
    context,
  });
}
