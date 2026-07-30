/**
 * In-Memory Index Store
 *
 * Stores inverted indexes, field indexes, and search documents.
 *
 * @see specs/Search-Data-Model-Specification.md §6–8
 */

import type {
  UUID,
  SearchDocument,
  SearchField,
  InvertedIndexEntry,
  FieldIndexEntry,
} from "./types.js";

// ─── Index Store ─────────────────────────────────────────────

export class IndexStore {
  private _documents = new Map<UUID, SearchDocument>();
  private _invertedIndex = new Map<string, InvertedIndexEntry>();
  private _fieldIndex = new Map<string, FieldIndexEntry>();
  private _entityToDoc = new Map<UUID, UUID>();
  private _fieldNames = new Set<string>();

  // ── Document Operations ──────────────────────────────────

  addDocument(doc: SearchDocument): void {
    this._documents.set(doc.id, doc);
    this._entityToDoc.set(doc.entityId, doc.id);

    for (const fieldName of Object.keys(doc.fields)) {
      this._fieldNames.add(fieldName);
      const field = doc.fields[fieldName]!;
      this.indexField(doc.id, field);
    }

    for (const label of doc.labels) {
      const key = `__label:${label}`;
      this.addToFieldIndex(key, "__label", label, doc.id);
    }
  }

  removeDocument(docId: UUID): SearchDocument | undefined {
    const doc = this._documents.get(docId);
    if (doc === undefined) return undefined;

    for (const fieldName of Object.keys(doc.fields)) {
      const field = doc.fields[fieldName]!;
      this.removeFieldFromIndex(docId, field);
    }

    for (const label of doc.labels) {
      const key = `__label:${label}`;
      this.removeFromFieldIndex(key, docId);
    }

    this._entityToDoc.delete(doc.entityId);
    this._documents.delete(docId);
    return doc;
  }

  getDocument(docId: UUID): SearchDocument | undefined {
    return this._documents.get(docId);
  }

  getDocumentByEntity(entityId: UUID): SearchDocument | undefined {
    const docId = this._entityToDoc.get(entityId);
    return docId !== undefined ? this._documents.get(docId) : undefined;
  }

  hasDocument(docId: UUID): boolean {
    return this._documents.has(docId);
  }

  getDocumentCount(): number {
    return this._documents.size;
  }

  getAllDocuments(): SearchDocument[] {
    return Array.from(this._documents.values());
  }

  // ── Inverted Index Operations ────────────────────────────

  searchInverted(tokenText: string): InvertedIndexEntry | undefined {
    return this._invertedIndex.get(tokenText);
  }

  getInvertedEntries(): InvertedIndexEntry[] {
    return Array.from(this._invertedIndex.values());
  }

  getInvertedIndexSize(): number {
    return this._invertedIndex.size;
  }

  // ── Field Index Operations ───────────────────────────────

  searchField(fieldName: string, fieldValue: string): FieldIndexEntry | undefined {
    const key = `${fieldName}:${fieldValue}`;
    return this._fieldIndex.get(key);
  }

  getFieldEntries(): FieldIndexEntry[] {
    return Array.from(this._fieldIndex.values());
  }

  getFieldIndexSize(): number {
    return this._fieldIndex.size;
  }

  // ── Field Names ──────────────────────────────────────────

  getFieldNames(): string[] {
    return Array.from(this._fieldNames);
  }

  // ── Clear ────────────────────────────────────────────────

  clear(): number {
    const count = this._documents.size;
    this._documents.clear();
    this._invertedIndex.clear();
    this._fieldIndex.clear();
    this._entityToDoc.clear();
    this._fieldNames.clear();
    return count;
  }

  // ── Internal Helpers ─────────────────────────────────────

  private indexField(docId: UUID, field: SearchField): void {
    if (field.type === "text" && field.searchable) {
      for (const token of field.tokens) {
        this.addToInvertedIndex(token.text, docId, token.termFrequency);
      }
    }

    if (field.searchable && field.value !== null && field.value !== undefined) {
      const strValue = String(field.value);
      if (strValue.length > 0) {
        this.addToFieldIndex(`${field.name}:${strValue}`, field.name, strValue, docId);
      }
    }
  }

  private removeFieldFromIndex(docId: UUID, field: SearchField): void {
    if (field.type === "text") {
      for (const token of field.tokens) {
        this.removeFromInvertedIndex(token.text, docId);
      }
    }

    if (field.value !== null && field.value !== undefined) {
      const strValue = String(field.value);
      if (strValue.length > 0) {
        this.removeFromFieldIndex(`${field.name}:${strValue}`, docId);
      }
    }
  }

  private addToInvertedIndex(tokenText: string, docId: UUID, termFrequency: number): void {
    const existing = this._invertedIndex.get(tokenText);
    if (existing !== undefined) {
      if (!existing.documentIds.includes(docId)) {
        const newDocIds = [...existing.documentIds, docId];
        this._invertedIndex.set(tokenText, {
          tokenText,
          documentIds: newDocIds,
          documentFrequency: newDocIds.length,
          totalTermFrequency: existing.totalTermFrequency + termFrequency,
        });
      } else {
        this._invertedIndex.set(tokenText, {
          ...existing,
          totalTermFrequency: existing.totalTermFrequency + termFrequency,
        });
      }
    } else {
      this._invertedIndex.set(tokenText, {
        tokenText,
        documentIds: [docId],
        documentFrequency: 1,
        totalTermFrequency: termFrequency,
      });
    }
  }

  private removeFromInvertedIndex(tokenText: string, docId: UUID): void {
    const existing = this._invertedIndex.get(tokenText);
    if (existing === undefined) return;

    const newDocIds = existing.documentIds.filter((id) => id !== docId);
    if (newDocIds.length === 0) {
      this._invertedIndex.delete(tokenText);
    } else {
      this._invertedIndex.set(tokenText, {
        ...existing,
        documentIds: newDocIds,
        documentFrequency: newDocIds.length,
      });
    }
  }

  private addToFieldIndex(key: string, fieldName: string, fieldValue: string, docId: UUID): void {
    const existing = this._fieldIndex.get(key);
    if (existing !== undefined) {
      if (!existing.documentIds.includes(docId)) {
        const newDocIds = [...existing.documentIds, docId];
        this._fieldIndex.set(key, {
          fieldName,
          fieldValue,
          documentIds: newDocIds,
          documentFrequency: newDocIds.length,
        });
      }
    } else {
      this._fieldIndex.set(key, {
        fieldName,
        fieldValue,
        documentIds: [docId],
        documentFrequency: 1,
      });
    }
  }

  private removeFromFieldIndex(key: string, docId: UUID): void {
    const existing = this._fieldIndex.get(key);
    if (existing === undefined) return;

    const newDocIds = existing.documentIds.filter((id) => id !== docId);
    if (newDocIds.length === 0) {
      this._fieldIndex.delete(key);
    } else {
      this._fieldIndex.set(key, {
        ...existing,
        documentIds: newDocIds,
        documentFrequency: newDocIds.length,
      });
    }
  }
}
