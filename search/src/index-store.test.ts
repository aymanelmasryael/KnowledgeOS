import { describe, it, expect } from "vitest";
import { IndexStore } from "./index-store.js";
import type { SearchDocument } from "./types.js";
import { createUUID } from "./types.js";

function makeDoc(entityId?: string): SearchDocument {
  const eid = entityId ?? createUUID();
  return {
    id: createUUID(),
    entityId: eid,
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
      status: {
        name: "status",
        value: "active",
        tokens: [],
        type: "keyword",
        searchable: true,
        sortable: true,
        boost: 1.0,
      },
    },
    labels: ["Article"],
    version: 1,
  };
}

describe("IndexStore", () => {
  it("adds and retrieves documents", () => {
    const store = new IndexStore();
    const doc = makeDoc();
    store.addDocument(doc);
    expect(store.getDocument(doc.id)).toBe(doc);
    expect(store.getDocumentCount()).toBe(1);
  });

  it("removes documents", () => {
    const store = new IndexStore();
    const doc = makeDoc();
    store.addDocument(doc);
    const removed = store.removeDocument(doc.id);
    expect(removed).toBe(doc);
    expect(store.getDocument(doc.id)).toBeUndefined();
    expect(store.getDocumentCount()).toBe(0);
  });

  it("tracks entity-to-doc mapping", () => {
    const store = new IndexStore();
    const doc = makeDoc("entity-1");
    store.addDocument(doc);
    expect(store.getDocumentByEntity("entity-1")).toBe(doc);
    expect(store.hasDocument(doc.id)).toBe(true);
  });

  it("indexes inverted entries", () => {
    const store = new IndexStore();
    store.addDocument(makeDoc());
    const entry = store.searchInverted("hello");
    expect(entry).toBeDefined();
    expect(entry!.documentIds).toHaveLength(1);
  });

  it("indexes field entries", () => {
    const store = new IndexStore();
    store.addDocument(makeDoc());
    const entry = store.searchField("status", "active");
    expect(entry).toBeDefined();
    expect(entry!.documentIds).toHaveLength(1);
  });

  it("clears all data", () => {
    const store = new IndexStore();
    store.addDocument(makeDoc());
    store.addDocument(makeDoc());
    const count = store.clear();
    expect(count).toBe(2);
    expect(store.getDocumentCount()).toBe(0);
  });

  it("returns all documents", () => {
    const store = new IndexStore();
    store.addDocument(makeDoc());
    store.addDocument(makeDoc());
    expect(store.getAllDocuments()).toHaveLength(2);
  });

  it("returns field names", () => {
    const store = new IndexStore();
    store.addDocument(makeDoc());
    const names = store.getFieldNames();
    expect(names).toContain("title");
    expect(names).toContain("status");
  });
});
