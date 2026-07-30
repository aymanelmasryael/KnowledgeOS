/**
 * Standard Tokenizer
 *
 * Tokenizes text content into normalized tokens for full-text indexing.
 *
 * @see specs/Search-Data-Model-Specification.md §5
 */

import type { SearchToken } from "./types.js";

// ─── Stop Words ──────────────────────────────────────────────

const STOP_WORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
  "have", "has", "had", "do", "does", "did", "will", "would", "could",
  "should", "may", "might", "shall", "can", "need", "dare", "ought",
  "used", "to", "of", "in", "for", "on", "with", "at", "by", "from",
  "as", "into", "through", "during", "before", "after", "above", "below",
  "between", "out", "off", "over", "under", "again", "further", "then",
  "once", "and", "but", "or", "nor", "not", "so", "yet", "both",
  "either", "neither", "each", "every", "all", "any", "few", "more",
  "most", "other", "some", "such", "no", "only", "own", "same",
  "than", "too", "very", "just", "because", "if", "when", "while",
  "that", "this", "these", "those", "it", "its",
]);

// ─── Tokenizer Interface ─────────────────────────────────────

export interface Tokenizer {
  tokenize(text: string): SearchToken[];
}

// ─── Standard Tokenizer ──────────────────────────────────────

export class StandardTokenizer implements Tokenizer {
  private removeStopWords: boolean;

  constructor(removeStopWords = true) {
    this.removeStopWords = removeStopWords;
  }

  tokenize(text: string): SearchToken[] {
    if (!text || text.length === 0) return [];

    const tokens: SearchToken[] = [];
    const words = text.split(/[\s\p{P}]+/u).filter((w) => w.length > 0);
    let position = 0;
    let searchOffset = 0;

    for (const word of words) {
      const lower = word.toLowerCase();
      const startIdx = text.indexOf(word, searchOffset);
      const endIdx = startIdx + word.length;

      if (this.removeStopWords && STOP_WORDS.has(lower)) {
        searchOffset = endIdx;
        continue;
      }

      if (lower.length === 0) {
        searchOffset = endIdx;
        continue;
      }

      tokens.push({
        text: lower,
        position,
        startOffset: startIdx >= 0 ? startIdx : searchOffset,
        endOffset: endIdx,
        termFrequency: 1.0,
      });

      position++;
      searchOffset = endIdx;
    }

    return tokens;
  }
}

// ─── Keyword Tokenizer ───────────────────────────────────────

export class KeywordTokenizer implements Tokenizer {
  tokenize(text: string): SearchToken[] {
    if (!text || text.length === 0) return [];
    const trimmed = text.trim();
    return [{
      text: trimmed,
      position: 0,
      startOffset: 0,
      endOffset: trimmed.length,
      termFrequency: 1.0,
    }];
  }
}
