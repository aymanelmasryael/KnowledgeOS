/**
 * Search & Indexing — Public Exports
 */

export type {
  UUID,
  ISOTimestamp,
  SearchToken,
  SearchFieldType,
  SearchField,
  EntityType,
  SearchDocument,
  InvertedIndexEntry,
  FieldIndexEntry,
  IndexState,
  SearchIndex,
  ConsistencyState,
  SearchIndexMetadata,
  SearchRelevanceMetadata,
  SearchResult,
  SearchFilters,
  SearchOptions,
  SearchQuery,
  SuggestQuery,
  Suggestion,
  CountQuery,
  SearchMetadata,
  SearchRuntimeState,
  SearchConfig,
  GraphEntity,
  GraphReadAdapter,
} from "./types.js";

export { createUUID } from "./types.js";

export type {
  SearchErrorCode,
  SearchErrorCategory,
  SearchErrorDetail,
} from "./errors.js";

export { SearchError, searchError } from "./errors.js";

export type {
  SearchEventType,
  SearchEvent,
} from "./events.js";

export { SEARCH_EVENT_TYPES } from "./events.js";

export type { Tokenizer } from "./tokenizer.js";
export { StandardTokenizer, KeywordTokenizer } from "./tokenizer.js";

export type { Scorer } from "./scorer.js";
export { TfIdfScorer, BM25Scorer } from "./scorer.js";

export { IndexStore } from "./index-store.js";

export { levenshteinDistance, fuzzyMatch, prefixMatch } from "./fuzzy.js";

export type {
  ViolationSeverity,
  ValidationViolation,
  ValidationResult,
} from "./validation.js";

export {
  validateSearchQuery,
  validateSuggestQuery,
  validateCountQuery,
  validateIndex,
  validateDocument,
  validateResults,
  validateSuggestions,
  validateCountResult,
  validateRuntimeState,
  validateRuntimeNotClosed,
} from "./validation.js";

export { SearchRuntime } from "./runtime.js";
export { SearchAPI } from "./api.js";
