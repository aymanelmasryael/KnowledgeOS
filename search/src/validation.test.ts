import { describe, it, expect } from "vitest";
import {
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
import type { SearchIndex, SearchDocument, SearchResult, Suggestion } from "./types.js";
import { createUUID } from "./types.js";

function makeIndex(state: string = "ready"): SearchIndex {
  return {
    id: createUUID(),
    name: "test",
    graphId: createUUID(),
    documentCount: 0,
    fieldNames: [],
    state: state as SearchIndex["state"],
    createdAt: new Date().toISOString(),
    lastUpdatedAt: new Date().toISOString(),
    schemaVersion: "1.0.0",
  };
}

function makeDoc(): SearchDocument {
  return {
    id: createUUID(),
    entityId: createUUID(),
    entityType: "Node",
    graphId: createUUID(),
    fields: {
      title: {
        name: "title",
        value: "hello world",
        tokens: [
          { text: "hello", position: 0, startOffset: 0, endOffset: 5, termFrequency: 1 },
          { text: "world", position: 1, startOffset: 6, endOffset: 11, termFrequency: 1 },
        ],
        type: "text",
        searchable: true,
        sortable: false,
        boost: 1.0,
      },
    },
    labels: [],
    version: 1,
  };
}

describe("validateSearchQuery", () => {
  it("rejects empty query", () => {
    const result = validateSearchQuery({ query: "" });
    expect(result.status).toBe("Invalid");
  });

  it("accepts valid query", () => {
    const result = validateSearchQuery({ query: "hello" });
    expect(result.status).toBe("Valid");
  });

  it("rejects invalid maxResults", () => {
    const result = validateSearchQuery({ query: "hello", options: { maxResults: -1 } });
    expect(result.status).toBe("Invalid");
  });

  it("rejects maxResults exceeding maximum", () => {
    const result = validateSearchQuery({ query: "hello", options: { maxResults: 5000 } });
    expect(result.status).toBe("Invalid");
  });

  it("rejects invalid offset", () => {
    const result = validateSearchQuery({ query: "hello", options: { offset: -1 } });
    expect(result.status).toBe("Invalid");
  });
});

describe("validateSuggestQuery", () => {
  it("rejects empty prefix", () => {
    const result = validateSuggestQuery({ prefix: "" });
    expect(result.status).toBe("Invalid");
  });

  it("accepts valid prefix", () => {
    const result = validateSuggestQuery({ prefix: "hel" });
    expect(result.status).toBe("Valid");
  });
});

describe("validateCountQuery", () => {
  it("rejects empty query", () => {
    const result = validateCountQuery({ query: "" });
    expect(result.status).toBe("Invalid");
  });

  it("accepts valid query", () => {
    const result = validateCountQuery({ query: "hello" });
    expect(result.status).toBe("Valid");
  });
});

describe("validateIndex", () => {
  it("accepts valid index", () => {
    const result = validateIndex(makeIndex(), null, 0);
    expect(result.status).toBe("Valid");
  });

  it("rejects invalid state", () => {
    const result = validateIndex(makeIndex("bogus"), null, 0);
    expect(result.status).toBe("Invalid");
  });
});

describe("validateDocument", () => {
  it("accepts valid document", () => {
    const result = validateDocument(makeDoc());
    expect(result.status).toBe("Valid");
  });

  it("rejects invalid entityType", () => {
    const doc = { ...makeDoc(), entityType: "Unknown" as never };
    const result = validateDocument(doc);
    expect(result.status).toBe("Invalid");
  });

  it("rejects invalid version", () => {
    const doc = { ...makeDoc(), version: 0 };
    const result = validateDocument(doc);
    expect(result.status).toBe("Invalid");
  });
});

describe("validateResults", () => {
  it("accepts valid results", () => {
    const result = validateResults([], { count: 0, totalMatches: 0, truncated: false, queryTimeMs: 0, indexState: "synchronized" }, []);
    expect(result.status).toBe("Valid");
  });

  it("rejects out-of-order results", () => {
    const results: SearchResult[] = [
      { documentId: "a", entityId: "a", entityType: "Node", score: 0.3, matchedFields: [], highlights: {}, relevanceMetadata: { algorithm: "tfidf", rawScore: 0, normalizedScore: 0.3, fieldScores: {}, termFrequency: 0, documentFrequency: 0, fieldBoosts: {}, freshnessBoost: 1 } },
      { documentId: "b", entityId: "b", entityType: "Node", score: 0.9, matchedFields: [], highlights: {}, relevanceMetadata: { algorithm: "tfidf", rawScore: 0, normalizedScore: 0.9, fieldScores: {}, termFrequency: 0, documentFrequency: 0, fieldBoosts: {}, freshnessBoost: 1 } },
    ];
    const result = validateResults(results, { count: 2, totalMatches: 2, truncated: false, queryTimeMs: 0, indexState: "synchronized" }, []);
    expect(result.status).toBe("Invalid");
  });
});

describe("validateSuggestions", () => {
  it("accepts empty suggestions", () => {
    const result = validateSuggestions([]);
    expect(result.status).toBe("Valid");
  });

  it("rejects out-of-order suggestions", () => {
    const suggestions: Suggestion[] = [
      { text: "a", field: "f", score: 0.2 },
      { text: "b", field: "f", score: 0.8 },
    ];
    const result = validateSuggestions(suggestions);
    expect(result.status).toBe("Invalid");
  });
});

describe("validateCountResult", () => {
  it("accepts non-negative integer", () => {
    expect(validateCountResult(0).status).toBe("Valid");
    expect(validateCountResult(5).status).toBe("Valid");
  });

  it("rejects negative", () => {
    expect(validateCountResult(-1).status).toBe("Invalid");
  });
});

describe("validateRuntimeState", () => {
  it("passes when state matches", () => {
    expect(validateRuntimeState("Ready", "Ready").status).toBe("Valid");
  });

  it("fails when state mismatches", () => {
    expect(validateRuntimeState("Closed", "Ready").status).toBe("Invalid");
  });
});

describe("validateRuntimeNotClosed", () => {
  it("passes when not closed", () => {
    expect(validateRuntimeNotClosed("Ready").status).toBe("Valid");
  });

  it("fails when closed", () => {
    expect(validateRuntimeNotClosed("Closed").status).toBe("Invalid");
  });
});
