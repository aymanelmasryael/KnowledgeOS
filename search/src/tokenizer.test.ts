import { describe, it, expect } from "vitest";
import { StandardTokenizer, KeywordTokenizer } from "./tokenizer.js";

describe("StandardTokenizer", () => {
  const tok = new StandardTokenizer();

  it("tokenizes simple text", () => {
    const tokens = tok.tokenize("hello world");
    expect(tokens).toHaveLength(2);
    expect(tokens[0]!.text).toBe("hello");
    expect(tokens[1]!.text).toBe("world");
  });

  it("removes stop words by default", () => {
    const tokens = tok.tokenize("the quick brown fox");
    expect(tokens.map((t) => t.text)).toEqual(["quick", "brown", "fox"]);
  });

  it("lowercases tokens", () => {
    const tokens = tok.tokenize("Hello WORLD");
    expect(tokens[0]!.text).toBe("hello");
    expect(tokens[1]!.text).toBe("world");
  });

  it("handles empty string", () => {
    expect(tok.tokenize("")).toEqual([]);
  });

  it("handles punctuation", () => {
    const tokens = tok.tokenize("hello, world!");
    expect(tokens.map((t) => t.text)).toEqual(["hello", "world"]);
  });
});

describe("KeywordTokenizer", () => {
  const tok = new KeywordTokenizer();

  it("preserves exact case", () => {
    const tokens = tok.tokenize("CamelCase");
    expect(tokens[0]!.text).toBe("CamelCase");
  });

  it("does not split on spaces", () => {
    const tokens = tok.tokenize("hello world");
    expect(tokens).toHaveLength(1);
    expect(tokens[0]!.text).toBe("hello world");
  });
});
