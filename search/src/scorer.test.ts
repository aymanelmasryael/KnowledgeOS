import { describe, it, expect } from "vitest";
import { TfIdfScorer, BM25Scorer } from "./scorer.js";
import type { SearchDocument } from "./types.js";
import { createUUID } from "./types.js";

function makeDoc(titleTokens: string[]): SearchDocument {
  return {
    id: createUUID(),
    entityId: createUUID(),
    entityType: "Node",
    graphId: createUUID(),
    fields: {
      title: {
        name: "title",
        value: titleTokens.join(" "),
        tokens: titleTokens.map((t, i) => ({
          text: t,
          position: i,
          startOffset: i * 6,
          endOffset: i * 6 + 5,
          termFrequency: 1,
        })),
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

describe("TfIdfScorer", () => {
  it("scores matching documents above zero", () => {
    const scorer = new TfIdfScorer();
    const doc = makeDoc(["hello", "world"]);
    const result = scorer.score(doc, ["hello"], 10);
    expect(result.normalizedScore).toBeGreaterThan(0);
  });

  it("returns zero for non-matching queries", () => {
    const scorer = new TfIdfScorer();
    const doc = makeDoc(["hello", "world"]);
    const result = scorer.score(doc, ["xyz"], 10);
    expect(result.rawScore).toBe(0);
  });

  it("uses tfidf algorithm", () => {
    const scorer = new TfIdfScorer();
    const doc = makeDoc(["hello"]);
    const result = scorer.score(doc, ["hello"], 10);
    expect(result.algorithm).toBe("tfidf");
  });
});

describe("BM25Scorer", () => {
  it("scores matching documents above zero", () => {
    const scorer = new BM25Scorer();
    const doc = makeDoc(["hello", "world"]);
    const result = scorer.score(doc, ["hello"], 10);
    expect(result.normalizedScore).toBeGreaterThan(0);
  });

  it("uses bm25 algorithm", () => {
    const scorer = new BM25Scorer();
    const doc = makeDoc(["hello"]);
    const result = scorer.score(doc, ["hello"], 10);
    expect(result.algorithm).toBe("bm25");
  });
});
