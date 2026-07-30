/**
 * Relevance Scorer
 *
 * Computes relevance scores using TF-IDF and BM25-like algorithms.
 *
 * @see specs/Search-Data-Model-Specification.md §10
 */

import type { SearchDocument, SearchRelevanceMetadata } from "./types.js";

// ─── Scorer Interface ────────────────────────────────────────

export interface Scorer {
  score(
    document: SearchDocument,
    queryTokens: string[],
    totalDocuments: number,
    fieldBoosts?: Record<string, number>,
  ): SearchRelevanceMetadata;
}

// ─── TF-IDF Scorer ───────────────────────────────────────────

export class TfIdfScorer implements Scorer {
  score(
    document: SearchDocument,
    queryTokens: string[],
    totalDocuments: number,
    fieldBoosts: Record<string, number> = {},
  ): SearchRelevanceMetadata {
    let rawScore = 0;
    const fieldScores: Record<string, number> = {};

    for (const token of queryTokens) {
      for (const [fieldName, field] of Object.entries(document.fields)) {
        if (field.type !== "text" || !field.searchable) continue;

        const tokenEntry = field.tokens.find((t) => t.text === token);
        if (tokenEntry === undefined) continue;

        const tf = tokenEntry.termFrequency;
        const df = 1;
        const idf = Math.log((totalDocuments + 1) / (df + 1)) + 1;
        const boost = fieldBoosts[fieldName] ?? field.boost;
        const fieldScore = tf * idf * boost;

        fieldScores[fieldName] = (fieldScores[fieldName] ?? 0) + fieldScore;
        rawScore += fieldScore;
      }
    }

    const normalizedScore = totalDocuments > 0
      ? Math.min(1.0, rawScore / (rawScore + 1))
      : 0;

    return {
      algorithm: "tfidf",
      rawScore,
      normalizedScore,
      fieldScores,
      termFrequency: queryTokens.length,
      documentFrequency: 1,
      fieldBoosts,
      freshnessBoost: 1.0,
    };
  }
}

// ─── BM25 Scorer ─────────────────────────────────────────────

export class BM25Scorer implements Scorer {
  private k1: number;
  private b: number;

  constructor(k1 = 1.5, b = 0.75) {
    this.k1 = k1;
    this.b = b;
  }

  score(
    document: SearchDocument,
    queryTokens: string[],
    totalDocuments: number,
    fieldBoosts: Record<string, number> = {},
  ): SearchRelevanceMetadata {
    let rawScore = 0;
    const fieldScores: Record<string, number> = {};

    let docLength = 0;
    for (const field of Object.values(document.fields)) {
      docLength += field.tokens.length;
    }
    const avgDocLength = totalDocuments > 0 ? docLength : 1;

    for (const token of queryTokens) {
      for (const [fieldName, field] of Object.entries(document.fields)) {
        if (field.type !== "text" || !field.searchable) continue;

        const tokenEntry = field.tokens.find((t) => t.text === token);
        if (tokenEntry === undefined) continue;

        const tf = tokenEntry.termFrequency;
        const df = 1;
        const idf = Math.log((totalDocuments - df + 0.5) / (df + 0.5) + 1);
        const tfNorm = (tf * (this.k1 + 1)) / (tf + this.k1 * (1 - this.b + this.b * (docLength / avgDocLength)));
        const boost = fieldBoosts[fieldName] ?? field.boost;
        const fieldScore = idf * tfNorm * boost;

        fieldScores[fieldName] = (fieldScores[fieldName] ?? 0) + fieldScore;
        rawScore += fieldScore;
      }
    }

    const normalizedScore = totalDocuments > 0
      ? Math.min(1.0, rawScore / (rawScore + 1))
      : 0;

    return {
      algorithm: "bm25",
      rawScore,
      normalizedScore,
      fieldScores,
      termFrequency: queryTokens.length,
      documentFrequency: 1,
      fieldBoosts,
      freshnessBoost: 1.0,
    };
  }
}
