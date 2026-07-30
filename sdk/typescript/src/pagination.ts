/**
 * KnowledgeOS TypeScript SDK — Pagination Helpers
 *
 * Utilities for working with paginated results from the Public API.
 */

import type { PaginatedResponse } from "@knowledgeos/api";

// ─── Pagination Cursor ───────────────────────────────────────

export interface PaginationCursor {
  readonly offset: number;
  readonly limit: number;
}

// ─── Pagination Iterator ─────────────────────────────────────

export interface PaginatedIterator<T> {
  hasNext(): Promise<boolean>;
  next(): Promise<T[]>;
  all(): Promise<T[]>;
}

export class CursorIterator<T> implements PaginatedIterator<T> {
  private _fetcher: (cursor: string | null) => Promise<PaginatedResponse<T>>;
  private _currentPage: T[] = [];
  private _currentCursor: string | null = null;
  private _hasMore: boolean = true;
  private _allItems: T[] = [];
  private _initialized: boolean = false;

  constructor(fetcher: (cursor: string | null) => Promise<PaginatedResponse<T>>) {
    this._fetcher = fetcher;
  }

  async initialize(): Promise<void> {
    if (this._initialized) return;
    const response = await this._fetcher(null);
    this._currentPage = response.items;
    this._hasMore = response.hasMore;
    this._currentCursor = response.cursor;
    this._initialized = true;
  }

  async hasNext(): Promise<boolean> {
    if (!this._initialized) await this.initialize();
    return this._currentPage.length > 0 || this._hasMore;
  }

  async next(): Promise<T[]> {
    if (!this._initialized) await this.initialize();

    if (this._currentPage.length > 0) {
      const items = [...this._currentPage];
      this._allItems.push(...items);
      this._currentPage = [];
      return items;
    }

    if (this._hasMore && this._currentCursor) {
      const response = await this._fetcher(this._currentCursor);
      this._currentPage = response.items;
      this._hasMore = response.hasMore;
      this._currentCursor = response.cursor;

      const items = [...this._currentPage];
      this._allItems.push(...items);
      this._currentPage = [];
      return items;
    }

    return [];
  }

  async all(): Promise<T[]> {
    while (await this.hasNext()) {
      await this.next();
    }
    return this._allItems;
  }

  get totalCount(): number {
    return this._allItems.length;
  }
}

// ─── Pagination Helpers ──────────────────────────────────────

export function paginate<T>(
  items: T[],
  pageSize: number,
): PaginatedResponse<T>[] {
  const pages: PaginatedResponse<T>[] = [];
  for (let i = 0; i < items.length; i += pageSize) {
    const pageItems = items.slice(i, i + pageSize);
    const cursor: PaginationCursor = {
      offset: i,
      limit: pageSize,
    };
    pages.push({
      items: pageItems,
      total: items.length,
      hasMore: i + pageSize < items.length,
      offset: i,
      limit: pageSize,
      cursor: i + pageSize < items.length ? btoa(JSON.stringify(cursor)) : null,
    });
  }
  return pages;
}

export function decodeCursor(cursor: string): PaginationCursor {
  try {
    return JSON.parse(atob(cursor)) as PaginationCursor;
  } catch {
    return { offset: 0, limit: 20 };
  }
}

export function encodeCursor(cursor: PaginationCursor): string {
  return btoa(JSON.stringify(cursor));
}
