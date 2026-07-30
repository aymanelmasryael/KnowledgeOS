/**
 * Search Validation
 *
 * Five-layer validation: Query, Index, Document, Result, Runtime.
 *
 * @see specs/Search-Validation-Specification.md
 */

import type {
  SearchQuery,
  SuggestQuery,
  CountQuery,
  SearchOptions,
  SearchIndex,
  SearchDocument,
  SearchResult,
  Suggestion,
  SearchMetadata,
  SearchRuntimeState,
  SearchIndexMetadata,
} from "./types.js";

// ─── Validation Result Model ─────────────────────────────────

export type ViolationSeverity = "Error" | "Warning";

export interface ValidationViolation {
  readonly ruleId: string;
  readonly severity: ViolationSeverity;
  readonly message: string;
  readonly context?: Record<string, unknown>;
}

export interface ValidationResult {
  readonly status: "Valid" | "Invalid";
  readonly violations: readonly ValidationViolation[];
  readonly summary: {
    readonly totalRules: number;
    readonly passed: number;
    readonly failed: number;
    readonly warnings: number;
  };
}

function ok(totalRules: number, warnings: number): ValidationResult {
  return {
    status: "Valid",
    violations: [],
    summary: { totalRules, passed: totalRules - warnings, failed: 0, warnings },
  };
}

function fail(violations: ValidationViolation[], totalRules: number): ValidationResult {
  const warnings = violations.filter((v) => v.severity === "Warning").length;
  const errors = violations.filter((v) => v.severity === "Error").length;
  return {
    status: errors > 0 ? "Invalid" : "Valid",
    violations,
    summary: { totalRules, passed: totalRules - errors - warnings, failed: errors, warnings },
  };
}

function err(ruleId: string, message: string, context?: Record<string, unknown>): ValidationViolation {
  return { ruleId, severity: "Error", message, context };
}

function warn(ruleId: string, message: string, context?: Record<string, unknown>): ValidationViolation {
  return { ruleId, severity: "Warning", message, context };
}

// ─── Query Validation (SqV) ─────────────────────────────────

const MAX_QUERY_LENGTH = 10_000;
const MAX_MAX_RESULTS = 1000;
const MAX_FUZZY_DISTANCE = 5;
const VALID_SORT_KEYS = ["score", "relevance", "freshness"];
const VALID_ORDER_DIRECTIONS = ["asc", "desc"];
const VALID_ENTITY_TYPES = ["Node", "Edge", "any"];

export function validateSearchQuery(query: SearchQuery): ValidationResult {
  const v: ValidationViolation[] = [];
  const total = 17;

  if (typeof query.query !== "string" || query.query.trim().length === 0) {
    v.push(err("SqV-001", "Query string must be a non-empty string"));
  }
  if (typeof query.query === "string" && query.query.length > MAX_QUERY_LENGTH) {
    v.push(err("SqV-002", `Query string exceeds maximum length of ${MAX_QUERY_LENGTH}`));
  }

  if (query.fields !== undefined) {
    const seen = new Set<string>();
    for (const f of query.fields) {
      if (typeof f !== "string" || f.length === 0) {
        v.push(err("SqV-003", "fields array must contain only non-empty strings"));
        break;
      }
      if (seen.has(f)) {
        v.push(err("SqV-003", `Duplicate field: "${f}"`));
        break;
      }
      seen.add(f);
    }
  }

  if (query.filters !== undefined) {
    if (query.filters.labels !== undefined) {
      const seen = new Set<string>();
      for (const l of query.filters.labels) {
        if (typeof l !== "string" || l.length === 0) {
          v.push(err("SqV-004", "labels must contain only non-empty strings"));
          break;
        }
        if (seen.has(l)) {
          v.push(err("SqV-004", `Duplicate label: "${l}"`));
          break;
        }
        seen.add(l);
      }
    }
    if (query.filters.entityType !== undefined) {
      if (!VALID_ENTITY_TYPES.includes(query.filters.entityType)) {
        v.push(err("SqV-005", `Invalid entityType: "${query.filters.entityType}"`));
      }
    }
    if (query.filters.properties !== undefined) {
      for (const key of Object.keys(query.filters.properties)) {
        if (key.length === 0) {
          v.push(err("SqV-017", "Filter property keys must be non-empty strings"));
          break;
        }
      }
    }
  }

  const opts = query.options as SearchOptions | undefined;
  if (opts !== undefined) {
    if (opts.maxResults !== undefined) {
      if (!Number.isInteger(opts.maxResults) || opts.maxResults <= 0) {
        v.push(err("SqV-006", "maxResults must be a positive integer"));
      }
      if (opts.maxResults > MAX_MAX_RESULTS) {
        v.push(err("SqV-007", `maxResults exceeds system maximum of ${MAX_MAX_RESULTS}`));
      }
    }
    if (opts.offset !== undefined) {
      if (!Number.isInteger(opts.offset) || opts.offset < 0) {
        v.push(err("SqV-008", "offset must be a non-negative integer"));
      }
    }
    if (opts.orderBy !== undefined) {
      if (!VALID_SORT_KEYS.includes(opts.orderBy)) {
        v.push(err("SqV-009", `Invalid orderBy: "${opts.orderBy}"`));
      }
    }
    if (opts.orderDirection !== undefined) {
      if (!VALID_ORDER_DIRECTIONS.includes(opts.orderDirection)) {
        v.push(err("SqV-010", `Invalid orderDirection: "${opts.orderDirection}"`));
      }
    }
    if (opts.fuzzyDistance !== undefined) {
      if (!Number.isInteger(opts.fuzzyDistance) || opts.fuzzyDistance <= 0) {
        v.push(err("SqV-011", "fuzzyDistance must be a positive integer"));
      }
      if (opts.fuzzyDistance > MAX_FUZZY_DISTANCE) {
        v.push(err("SqV-012", `fuzzyDistance exceeds system maximum of ${MAX_FUZZY_DISTANCE}`));
      }
    }
  }

  if (v.some((x) => x.severity === "Error")) return fail(v, total);
  return ok(total, v.length);
}

export function validateSuggestQuery(query: SuggestQuery): ValidationResult {
  const v: ValidationViolation[] = [];
  const total = 2;

  if (typeof query.prefix !== "string" || query.prefix.trim().length === 0) {
    v.push(err("SqV-013", "Suggest prefix must be a non-empty string"));
  }
  if (query.maxSuggestions !== undefined) {
    if (!Number.isInteger(query.maxSuggestions) || query.maxSuggestions <= 0) {
      v.push(warn("SqV-014", "maxSuggestions should be a positive integer"));
    }
  }

  if (v.some((x) => x.severity === "Error")) return fail(v, total);
  return ok(total, v.length);
}

export function validateCountQuery(query: CountQuery): ValidationResult {
  const v: ValidationViolation[] = [];
  const total = 1;

  if (typeof query.query !== "string" || query.query.trim().length === 0) {
    v.push(err("SqV-001", "Count query string must be a non-empty string"));
  }

  if (v.some((x) => x.severity === "Error")) return fail(v, total);
  return ok(total, v.length);
}

// ─── Index Validation (SiV) ─────────────────────────────────

export function validateIndex(
  index: SearchIndex,
  _metadata: SearchIndexMetadata | null,
  documentCount: number,
): ValidationResult {
  const v: ValidationViolation[] = [];
  const total = 12;

  const validStates = ["building", "ready", "updating", "stale", "error"];
  if (!validStates.includes(index.state)) {
    v.push(err("SiV-006", `Invalid index state: "${index.state}"`));
  }

  if (typeof index.id !== "string" || index.id.length === 0) {
    v.push(err("SiV-002", "Index id must be a valid UUID"));
  }
  if (typeof index.name !== "string" || index.name.length === 0) {
    v.push(err("SiV-003", "Index name must be a non-empty string"));
  }
  if (typeof index.graphId !== "string" || index.graphId.length === 0) {
    v.push(err("SiV-004", "Index graphId must be a valid UUID"));
  }
  if (index.documentCount !== documentCount) {
    v.push(err("SiV-005", `Index documentCount (${index.documentCount}) does not match actual (${documentCount})`));
  }
  if (typeof index.schemaVersion !== "string" || index.schemaVersion.length === 0) {
    v.push(err("SiV-007", "Index schemaVersion must be a valid semantic version"));
  }
  if (typeof index.createdAt !== "string" || isNaN(Date.parse(index.createdAt))) {
    v.push(err("SiV-008", "Index createdAt must be a valid ISO 8601 timestamp"));
  }
  if (typeof index.lastUpdatedAt !== "string" || isNaN(Date.parse(index.lastUpdatedAt))) {
    v.push(err("SiV-009", "Index lastUpdatedAt must be a valid ISO 8601 timestamp"));
  }
  if (index.lastUpdatedAt < index.createdAt) {
    v.push(err("SiV-009", "Index lastUpdatedAt must be >= createdAt"));
  }

  if (v.some((x) => x.severity === "Error")) return fail(v, total);
  return ok(total, v.length);
}

// ─── Document Validation (SdV) ──────────────────────────────

const VALID_FIELD_TYPES = ["text", "keyword", "number", "boolean", "date"];

export function validateDocument(doc: SearchDocument): ValidationResult {
  const v: ValidationViolation[] = [];
  const total = 14;

  if (typeof doc.id !== "string" || doc.id.length === 0) {
    v.push(err("SdV-001", "Document id must be a valid UUID"));
  }
  if (typeof doc.entityId !== "string" || doc.entityId.length === 0) {
    v.push(err("SdV-002", "Document entityId must be a valid UUID"));
  }
  if (doc.entityType !== "Node" && doc.entityType !== "Edge") {
    v.push(err("SdV-003", `Invalid entityType: "${doc.entityType}"`));
  }
  if (typeof doc.graphId !== "string" || doc.graphId.length === 0) {
    v.push(err("SdV-004", "Document graphId must be a valid UUID"));
  }
  if (!Number.isInteger(doc.version) || doc.version <= 0) {
    v.push(err("SdV-005", "Document version must be a positive integer"));
  }

  const labelSet = new Set<string>();
  for (const l of doc.labels) {
    if (typeof l !== "string" || l.length === 0) {
      v.push(err("SdV-006", "Labels must contain only non-empty strings"));
      break;
    }
    if (labelSet.has(l)) {
      v.push(err("SdV-006", `Duplicate label: "${l}"`));
      break;
    }
    labelSet.add(l);
  }

  for (const [fieldName, field] of Object.entries(doc.fields)) {
    if (fieldName.length === 0 || typeof field.name !== "string" || field.name.length === 0) {
      v.push(err("SdV-007", "Field name must be a non-empty string"));
    }
    if (!VALID_FIELD_TYPES.includes(field.type)) {
      v.push(err("SdV-008", `Invalid field type: "${field.type}"`));
    }
    if (field.type === "text" && field.tokens.length === 0) {
      v.push(err("SdV-009", `Text field "${fieldName}" must have non-empty token array`));
    }
    if (field.type !== "text" && field.tokens.length > 0) {
      v.push(err("SdV-010", `Non-text field "${fieldName}" must have empty token array`));
    }

    let prevPos = -1;
    for (const token of field.tokens) {
      if (typeof token.text !== "string" || token.text !== token.text.toLowerCase()) {
        v.push(err("SdV-011", `Token text must be lowercase and normalized`));
      }
      if (token.position <= prevPos) {
        v.push(err("SdV-012", `Tokens must be ordered by position in field "${fieldName}"`));
      }
      if (token.endOffset <= token.startOffset) {
        v.push(err("SdV-013", `Token endOffset must be > startOffset in field "${fieldName}"`));
      }
      prevPos = token.position;
    }

    if (typeof field.boost !== "number" || field.boost < 0) {
      v.push(err("SdV-014", `Field boost must be a non-negative number for "${fieldName}"`));
    }
  }

  if (v.some((x) => x.severity === "Error")) return fail(v, total);
  return ok(total, v.length);
}

// ─── Result Validation (SrV) ─────────────────────────────────

export function validateResults(
  results: SearchResult[],
  metadata: SearchMetadata,
  _indexedFieldNames: string[],
): ValidationResult {
  const v: ValidationViolation[] = [];
  const total = 12;

  for (let i = 0; i < results.length; i++) {
    const r = results[i]!;
    if (typeof r.score !== "number" || r.score < 0 || r.score > 1) {
      v.push(err("SrV-001", `Result score must be between 0.0 and 1.0 (got ${r.score})`));
    }
    for (const hlKey of Object.keys(r.highlights)) {
      if (!r.matchedFields.includes(hlKey)) {
        v.push(err("SrV-004", `Highlight key "${hlKey}" not in matchedFields`));
      }
    }
  }

  for (let i = 1; i < results.length; i++) {
    if (results[i]!.score > results[i - 1]!.score) {
      v.push(err("SrV-002", "Results must be ordered by score descending"));
      break;
    }
  }

  if (metadata.count !== results.length) {
    v.push(err("SrV-005", `metadata.count (${metadata.count}) does not match actual results (${results.length})`));
  }
  if (metadata.totalMatches < metadata.count) {
    v.push(err("SrV-006", "metadata.totalMatches must be >= count"));
  }
  if (metadata.truncated && metadata.count >= metadata.totalMatches) {
    v.push(err("SrV-007", "truncated should be false when all results are returned"));
  }

  if (v.some((x) => x.severity === "Error")) return fail(v, total);
  return ok(total, v.length);
}

export function validateSuggestions(suggestions: Suggestion[]): ValidationResult {
  const v: ValidationViolation[] = [];
  const total = 2;

  for (const s of suggestions) {
    if (typeof s.score !== "number" || s.score < 0 || s.score > 1) {
      v.push(err("SrV-010", `Suggestion score must be between 0.0 and 1.0`));
    }
  }

  for (let i = 1; i < suggestions.length; i++) {
    if (suggestions[i]!.score > suggestions[i - 1]!.score) {
      v.push(err("SrV-011", "Suggestions must be ordered by score descending"));
      break;
    }
  }

  if (v.some((x) => x.severity === "Error")) return fail(v, total);
  return ok(total, v.length);
}

export function validateCountResult(count: number): ValidationResult {
  const total = 1;
  if (!Number.isInteger(count) || count < 0) {
    return fail([err("SrV-012", "Count result must be a non-negative integer")], total);
  }
  return ok(total, 0);
}

// ─── Runtime Validation (SRT) ───────────────────────────────

export function validateRuntimeState(
  currentState: SearchRuntimeState,
  requiredState: SearchRuntimeState,
): ValidationResult {
  const total = 1;
  if (currentState !== requiredState) {
    return fail(
      [err("SRT-001", `Expected runtime state "${requiredState}", got "${currentState}"`)],
      total,
    );
  }
  return ok(total, 0);
}

export function validateRuntimeNotClosed(state: SearchRuntimeState): ValidationResult {
  const total = 1;
  if (state === "Closed") {
    return fail(
      [err("SRT-002", "No operations may be called after close()")],
      total,
    );
  }
  return ok(total, 0);
}
