# Search & Indexing

The Search subsystem (Layer 1) provides full-text search across all knowledge objects.

## Search Features

| Feature | Description |
|---------|-------------|
| **Full Text Search** | Search across all text fields in knowledge objects |
| **BM25 Ranking** | Industry-standard relevance scoring |
| **TF-IDF** | Term frequency-inverse document frequency weighting |
| **Fuzzy Search** | Typo-tolerant matching with configurable distance |
| **Suggestions** | Prefix-based autocomplete suggestions |
| **Field Filtering** | Search within specific fields only |
| **Phrase Search** | Exact phrase matching |

## Runtime

The `SearchRuntime` manages the search lifecycle:

- Index building and rebuilding
- Query execution with BM25 scoring
- Fuzzy matching with Levenshtein distance
- Result ranking and truncation

## API

The Search API provides:

- `search(request)` — Execute a search query with filters and options
- `suggest(prefix)` — Get autocomplete suggestions
- `buildIndex(graphId)` — Build or rebuild search index
- `clearIndex(graphId)` — Clear search index

## Types

- `SearchResult` — matched entity with score, highlights, and properties
- `SearchFilter` — filter by labels, properties, entity type
- `SearchOptions` — fuzzy, phrase, operator, order, pagination

## Tests

73 tests.

## Specifications

- [Search Architecture](../specs/Search-Architecture-Specification.md)
- [Search Data Model](../specs/Search-Data-Model-Specification.md)
- [Search Runtime](../specs/Search-Runtime-Specification.md)
- [Search API](../specs/Search-API-Specification.md)
- [Search Validation](../specs/Search-Validation-Specification.md)
