/**
 * KnowledgeOS TypeScript SDK — Pagination Tests
 */

import { describe, it, expect } from "vitest";
import {
  CursorIterator,
  paginate,
  decodeCursor,
  encodeCursor,
} from "../src/pagination";

describe("paginate", () => {
  it("splits items into pages", () => {
    const items = [1, 2, 3, 4, 5];
    const pages = paginate(items, 2);
    expect(pages).toHaveLength(3);
    expect(pages[0]!.items).toEqual([1, 2]);
    expect(pages[0]!.total).toBe(5);
    expect(pages[0]!.hasMore).toBe(true);
    expect(pages[0]!.cursor).not.toBeNull();
    expect(pages[2]!.items).toEqual([5]);
    expect(pages[2]!.hasMore).toBe(false);
    expect(pages[2]!.cursor).toBeNull();
  });

  it("handles empty array", () => {
    const pages = paginate([], 10);
    expect(pages).toHaveLength(0);
  });

  it("handles exact page size", () => {
    const pages = paginate([1, 2, 3], 3);
    expect(pages).toHaveLength(1);
    expect(pages[0]!.hasMore).toBe(false);
  });
});

describe("encodeCursor / decodeCursor", () => {
  it("round-trips cursor", () => {
    const cursor = { offset: 10, limit: 5 };
    const encoded = encodeCursor(cursor);
    const decoded = decodeCursor(encoded);
    expect(decoded).toEqual(cursor);
  });

  it("decodes invalid cursor to default", () => {
    const decoded = decodeCursor("invalid-base64");
    expect(decoded).toEqual({ offset: 0, limit: 20 });
  });
});

describe("CursorIterator", () => {
  it("fetches first page on initialize", async () => {
    let fetchCount = 0;
    const iterator = new CursorIterator(async (cursor) => {
      fetchCount++;
      if (cursor === null) {
        return { items: [1, 2], total: 4, hasMore: true, offset: 0, limit: 2, cursor: encodeCursor({ offset: 2, limit: 2 }) };
      }
      return { items: [3, 4], total: 4, hasMore: false, offset: 2, limit: 2, cursor: null };
    });

    await iterator.initialize();
    expect(fetchCount).toBe(1);
    expect(await iterator.hasNext()).toBe(true);
  });

  it("fetches all pages with all()", async () => {
    const iterator = new CursorIterator(async (cursor) => {
      if (cursor === null) {
        return { items: [1, 2], total: 4, hasMore: true, offset: 0, limit: 2, cursor: encodeCursor({ offset: 2, limit: 2 }) };
      }
      return { items: [3, 4], total: 4, hasMore: false, offset: 2, limit: 2, cursor: null };
    });

    const all = await iterator.all();
    expect(all).toEqual([1, 2, 3, 4]);
    expect(iterator.totalCount).toBe(4);
  });

  it("hasNext returns false when exhausted", async () => {
    const iterator = new CursorIterator(async () => ({
      items: [1],
      total: 1,
      hasMore: false,
      offset: 0,
      limit: 10,
      cursor: null,
    }));

    await iterator.initialize();
    const items = await iterator.next();
    expect(items).toEqual([1]);
    expect(await iterator.hasNext()).toBe(false);
  });

  it("returns empty array when no more items", async () => {
    const iterator = new CursorIterator(async () => ({
      items: [],
      total: 0,
      hasMore: false,
      offset: 0,
      limit: 10,
      cursor: null,
    }));

    await iterator.initialize();
    const items = await iterator.next();
    expect(items).toEqual([]);
  });
});
