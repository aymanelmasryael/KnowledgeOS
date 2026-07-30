/**
 * Fuzzy Matcher
 *
 * Approximate string matching using Levenshtein distance.
 *
 * @see specs/Search-Architecture-Specification.md §6
 */

// ─── Levenshtein Distance ────────────────────────────────────

export function levenshteinDistance(a: string, b: string): number {
  const aLen = a.length;
  const bLen = b.length;

  if (aLen === 0) return bLen;
  if (bLen === 0) return aLen;

  const matrix: number[][] = Array.from({ length: aLen + 1 }, () =>
    Array.from({ length: bLen + 1 }, () => 0),
  );

  for (let i = 0; i <= aLen; i++) matrix[i]![0] = i;
  for (let j = 0; j <= bLen; j++) matrix[0]![j] = j;

  for (let i = 1; i <= aLen; i++) {
    for (let j = 1; j <= bLen; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i]![j] = Math.min(
        matrix[i - 1]![j]! + 1,
        matrix[i]![j - 1]! + 1,
        matrix[i - 1]![j - 1]! + cost,
      );
    }
  }

  return matrix[aLen]![bLen]!;
}

// ─── Fuzzy Match ─────────────────────────────────────────────

export interface FuzzyMatchResult {
  readonly term: string;
  readonly distance: number;
  readonly similarity: number;
}

export function fuzzyMatch(
  query: string,
  candidates: string[],
  maxDistance: number = 2,
): FuzzyMatchResult[] {
  const queryLower = query.toLowerCase();
  const results: FuzzyMatchResult[] = [];

  for (const candidate of candidates) {
    const candidateLower = candidate.toLowerCase();
    const distance = levenshteinDistance(queryLower, candidateLower);
    const maxLen = Math.max(queryLower.length, candidateLower.length);
    const similarity = maxLen > 0 ? 1 - distance / maxLen : 1;

    if (distance <= maxDistance) {
      results.push({
        term: candidate,
        distance,
        similarity,
      });
    }
  }

  return results.sort((a, b) => b.similarity - a.similarity);
}

// ─── Prefix Match ────────────────────────────────────────────

export function prefixMatch(query: string, candidates: string[]): string[] {
  const queryLower = query.toLowerCase();
  return candidates
    .filter((c) => c.toLowerCase().startsWith(queryLower))
    .sort();
}
