import { describe, it, expect } from "vitest";
import { levenshteinDistance, fuzzyMatch, prefixMatch } from "./fuzzy.js";

describe("levenshteinDistance", () => {
  it("returns 0 for identical strings", () => {
    expect(levenshteinDistance("hello", "hello")).toBe(0);
  });

  it("computes correct distance", () => {
    expect(levenshteinDistance("kitten", "sitting")).toBe(3);
  });

  it("handles empty strings", () => {
    expect(levenshteinDistance("", "abc")).toBe(3);
    expect(levenshteinDistance("abc", "")).toBe(3);
  });
});

describe("fuzzyMatch", () => {
  it("finds matches within distance", () => {
    const results = fuzzyMatch("hellp", ["hello", "world", "help"], 2);
    expect(results.map((r) => r.term)).toContain("hello");
    expect(results.map((r) => r.term)).toContain("help");
  });

  it("returns empty for no matches", () => {
    const results = fuzzyMatch("xyz", ["hello", "world"], 1);
    expect(results).toHaveLength(0);
  });

  it("sorts by similarity descending", () => {
    const results = fuzzyMatch("helo", ["hello", "halo", "hell"], 2);
    expect(results[0]!.term).toBe("hello");
  });
});

describe("prefixMatch", () => {
  it("finds prefix matches", () => {
    const results = prefixMatch("hel", ["hello", "help", "world"]);
    expect(results).toEqual(["hello", "help"]);
  });

  it("returns empty for no matches", () => {
    const results = prefixMatch("xyz", ["hello", "world"]);
    expect(results).toHaveLength(0);
  });
});
