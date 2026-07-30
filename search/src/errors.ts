/**
 * Search & Indexing Error Hierarchy
 *
 * @see specs/Search-API-Specification.md §10
 */

import { KernelError } from "@knowledgeos/kernel";
import type { KernelErrorOptions } from "@knowledgeos/kernel";

export type SearchErrorCode =
  | "NOT_INITIALIZED"
  | "ALREADY_INITIALIZED"
  | "INVALID_CONFIGURATION"
  | "GRAPH_UNAVAILABLE"
  | "INDEX_NOT_FOUND"
  | "INDEX_ALREADY_EXISTS"
  | "INDEX_BUSY"
  | "INDEX_UNAVAILABLE"
  | "INDEX_CORRUPTED"
  | "INVALID_QUERY"
  | "QUERY_TIMEOUT"
  | "CLEAR_FAILED"
  | "SEARCH_INTERNAL_ERROR";

export type SearchErrorCategory =
  | "lifecycle"
  | "configuration"
  | "graph"
  | "index"
  | "query"
  | "maintenance"
  | "system";

export interface SearchErrorDetail {
  readonly code: SearchErrorCode;
  readonly category: SearchErrorCategory;
  readonly retryable: boolean;
  readonly context?: Record<string, unknown>;
}

export class SearchError extends KernelError {
  readonly searchCode: SearchErrorCode;
  readonly searchCategory: SearchErrorCategory;
  readonly retryable: boolean;
  readonly errorContext?: Record<string, unknown>;

  constructor(
    message: string,
    detail: SearchErrorDetail,
    options?: Partial<KernelErrorOptions>,
  ) {
    super({
      code: detail.code,
      message,
      category: "service",
      severity: options?.severity ?? "error",
      cause: options?.cause,
    });
    this.name = "SearchError";
    this.searchCode = detail.code;
    this.searchCategory = detail.category;
    this.retryable = detail.retryable;
    this.errorContext = detail.context;
  }
}

const ERROR_CONFIG: Record<SearchErrorCode, { category: SearchErrorCategory; retryable: boolean }> = {
  NOT_INITIALIZED:        { category: "lifecycle",      retryable: false },
  ALREADY_INITIALIZED:    { category: "lifecycle",      retryable: false },
  INVALID_CONFIGURATION:  { category: "configuration",  retryable: false },
  GRAPH_UNAVAILABLE:      { category: "graph",          retryable: true  },
  INDEX_NOT_FOUND:        { category: "index",          retryable: false },
  INDEX_ALREADY_EXISTS:   { category: "index",          retryable: false },
  INDEX_BUSY:             { category: "index",          retryable: false },
  INDEX_UNAVAILABLE:      { category: "index",          retryable: true  },
  INDEX_CORRUPTED:        { category: "index",          retryable: false },
  INVALID_QUERY:          { category: "query",          retryable: false },
  QUERY_TIMEOUT:          { category: "query",          retryable: true  },
  CLEAR_FAILED:           { category: "maintenance",    retryable: true  },
  SEARCH_INTERNAL_ERROR:  { category: "system",         retryable: false },
};

export function searchError(
  code: SearchErrorCode,
  message: string,
  context?: Record<string, unknown>,
): SearchError {
  const config = ERROR_CONFIG[code];
  return new SearchError(message, {
    code,
    category: config.category,
    retryable: config.retryable,
    context,
  });
}
