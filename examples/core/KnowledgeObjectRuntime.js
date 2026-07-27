/* ═══════════════════════════════════════════════════════════════
   AEL Knowledge Object Runtime — Core Infrastructure v1.0
   
   This is the core Runtime implementation that sits between
   the Kernel and Domain Engines. It is domain-agnostic and
   knows nothing about mathematics, physics, or any domain.
   
   Architecture:
   Kernel → Knowledge Object Runtime → Domain Engines
   
   Responsibilities:
   - Object creation and identity
   - Object storage (in-memory)
   - Object validation
   - Object lifecycle
   - Object querying
   - Object relations
   ═══════════════════════════════════════════════════════════════ */

export class KnowledgeObjectRuntime {
    #objects;
    #eventBus;
    #logger;
    #initialized;

    constructor(eventBus, logger) {
        this.#objects = new Map();
        this.#eventBus = eventBus;
        this.#logger = logger;
        this.#initialized = false;
    }

    // ─── Lifecycle ───────────────────────────────────────

    init() {
        this.#initialized = true;
        this.#logger.info('Runtime', 'Knowledge Object Runtime initialized');
    }

    // ─── Object Creation ─────────────────────────────────

    create(type, data) {
        this.#ensureInitialized();
        const id = crypto.randomUUID();
        const now = new Date().toISOString();

        const object = {
            id,
            type,
            identity: {
                id,
                canonicalName: data.canonicalName || '',
                slug: this.#generateSlug(data.canonicalName || ''),
                version: '1.0.0',
                status: data.status || 'draft',
                language: data.language || 'en'
            },
            metadata: {
                author: data.author || 'system',
                createdAt: now,
                modifiedAt: now,
                source: data.source || null,
                license: data.license || null
            },
            classification: {
                domain: data.domain || 'general',
                subdomain: data.subdomain || null,
                category: data.category || null,
                type
            },
            data: { ...data },
            relations: [],
            extensions: {}
        };

        this.#objects.set(id, object);
        this.#emit('runtime:object:created', { id, type });
        this.#logger.info('Runtime', `Object created: ${id} (${type})`);

        return object;
    }

    // ─── Object Retrieval ────────────────────────────────

    get(id) {
        this.#ensureInitialized();
        return this.#objects.get(id) || null;
    }

    getAll() {
        this.#ensureInitialized();
        return [...this.#objects.values()];
    }

    query(filters = {}) {
        this.#ensureInitialized();
        let results = [...this.#objects.values()];

        for (const [key, value] of Object.entries(filters)) {
            if (value === undefined || value === null) continue;
            results = results.filter(obj => {
                const fieldValue = this.#getNestedValue(obj, key);
                return fieldValue === value;
            });
        }

        return results;
    }

    search(query) {
        this.#ensureInitialized();
        const lowerQuery = query.toLowerCase();
        return [...this.#objects.values()].filter(obj => {
            const searchable = [
                obj.identity?.canonicalName,
                obj.data?.statement,
                obj.data?.term,
                obj.data?.expression,
                obj.data?.definition,
                ...(obj.data?.tags || [])
            ].filter(Boolean).join(' ').toLowerCase();
            return searchable.includes(lowerQuery);
        });
    }

    // ─── Object Update ───────────────────────────────────

    update(id, data) {
        this.#ensureInitialized();
        const object = this.#objects.get(id);
        if (!object) return null;

        const now = new Date().toISOString();
        object.data = { ...object.data, ...data };
        object.metadata.modifiedAt = now;

        this.#emit('runtime:object:updated', { id });
        return object;
    }

    // ─── Object Deletion ─────────────────────────────────

    delete(id) {
        this.#ensureInitialized();
        const object = this.#objects.get(id);
        if (!object) return false;

        this.#objects.delete(id);
        this.#emit('runtime:object:deleted', { id });
        return true;
    }

    // ─── Relations ───────────────────────────────────────

    relate(sourceId, targetId, type, metadata = {}) {
        this.#ensureInitialized();
        const source = this.#objects.get(sourceId);
        const target = this.#objects.get(targetId);
        if (!source || !target) return null;

        const relation = {
            id: crypto.randomUUID(),
            sourceId,
            targetId,
            type,
            metadata,
            createdAt: new Date().toISOString()
        };

        source.relations.push(relation);
        this.#emit('runtime:relation:added', { sourceId, targetId, type });
        return relation;
    }

    // ─── Validation ──────────────────────────────────────

    validate(object) {
        const errors = [];
        const warnings = [];

        if (!object.id) errors.push({ field: 'id', message: 'ID is required' });
        if (!object.type) errors.push({ field: 'type', message: 'Type is required' });
        if (!object.identity?.canonicalName) warnings.push({ field: 'canonicalName', message: 'Canonical name is recommended' });
        if (!object.metadata?.author) warnings.push({ field: 'author', message: 'Author is recommended' });

        return {
            valid: errors.length === 0,
            errors,
            warnings,
            timestamp: Date.now()
        };
    }

    // ─── Count ───────────────────────────────────────────

    count() {
        return this.#objects.size;
    }

    exists(id) {
        return this.#objects.has(id);
    }

    // ─── Internal Helpers ────────────────────────────────

    #generateSlug(name) {
        if (!name) return '';
        return name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
    }

    #getNestedValue(obj, path) {
        return path.split('.').reduce((current, key) => {
            return current && current[key] !== undefined ? current[key] : undefined;
        }, obj);
    }

    #emit(event, data) {
        if (this.#eventBus) {
            this.#eventBus.emit(event, data);
        }
    }

    #ensureInitialized() {
        if (!this.#initialized) {
            throw new Error('Runtime is not initialized. Call init() first.');
        }
    }
}
