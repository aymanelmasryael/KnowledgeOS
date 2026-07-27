/* ═══════════════════════════════════════════════════════════════
   AEL Mathematics Engine — Query Service v1.1
   
   Handles querying and searching mathematical objects.
   Fully integrated with Core Knowledge Object Runtime.
   
   Phase 6.4 — Query Implementation
   ═══════════════════════════════════════════════════════════════ */

import { MathObjectType, MathStatus, DifficultyLevel, ProofMethod } from '../types/index.js';

export class QueryService {
    #runtime;
    #logger;

    constructor(runtime, logger) {
        this.#runtime = runtime;
        this.#logger = logger;
    }

    // ─── queryByDomain ───────────────────────────────────

    queryByDomain(domain) {
        if (!domain || typeof domain !== 'string') {
            return [];
        }

        const results = this.#runtime.query({ 'classification.domain': domain });
        this.#logger.debug('QueryService', `queryByDomain(${domain}): ${results.length} results`);
        return results;
    }

    // ─── queryBySubdomain ────────────────────────────────

    queryBySubdomain(subdomain) {
        if (!subdomain || typeof subdomain !== 'string') {
            return [];
        }

        const results = this.#runtime.query({ 'classification.subdomain': subdomain });
        this.#logger.debug('QueryService', `queryBySubdomain(${subdomain}): ${results.length} results`);
        return results;
    }

    // ─── queryByType ─────────────────────────────────────

    queryByType(type) {
        if (!type) {
            return [];
        }

        const results = this.#runtime.query({ type });
        this.#logger.debug('QueryService', `queryByType(${type}): ${results.length} results`);
        return results;
    }

    // ─── queryByMethod ───────────────────────────────────

    queryByMethod(method) {
        if (!method) {
            return [];
        }

        const validMethods = Object.values(ProofMethod);
        if (!validMethods.includes(method)) {
            this.#logger.warn('QueryService', `Invalid proof method: ${method}`);
            return [];
        }

        const results = this.#runtime.query({ 'data.method': method });
        this.#logger.debug('QueryService', `queryByMethod(${method}): ${results.length} results`);
        return results;
    }

    // ─── queryByDependency ───────────────────────────────

    queryByDependency(theoremId) {
        if (!theoremId) {
            return [];
        }

        const object = this.#runtime.get(theoremId);
        if (!object) {
            this.#logger.warn('QueryService', `Object not found: ${theoremId}`);
            return [];
        }

        const deps = object.data.dependencies || [];
        const results = deps
            .map(id => this.#runtime.get(id))
            .filter(Boolean);

        this.#logger.debug('QueryService', `queryByDependency(${theoremId}): ${results.length} results`);
        return results;
    }

    // ─── queryByDependents ───────────────────────────────

    queryByDependents(theoremId) {
        if (!theoremId) {
            return [];
        }

        const object = this.#runtime.get(theoremId);
        if (!object) {
            this.#logger.warn('QueryService', `Object not found: ${theoremId}`);
            return [];
        }

        const all = this.#runtime.getAll();
        const results = all.filter(obj =>
            obj.data.dependencies && obj.data.dependencies.includes(theoremId)
        );

        this.#logger.debug('QueryService', `queryByDependents(${theoremId}): ${results.length} results`);
        return results;
    }

    // ─── queryConjectures ────────────────────────────────

    queryConjectures() {
        const results = this.#runtime.query({ 'identity.status': 'conjecture' });
        this.#logger.debug('QueryService', `queryConjectures(): ${results.length} results`);
        return results;
    }

    // ─── queryByDifficulty ───────────────────────────────

    queryByDifficulty(level) {
        if (!level) {
            return [];
        }

        const validLevels = Object.values(DifficultyLevel);
        if (!validLevels.includes(level)) {
            this.#logger.warn('QueryService', `Invalid difficulty level: ${level}`);
            return [];
        }

        const results = this.#runtime.query({ 'metadata.difficulty': level });
        this.#logger.debug('QueryService', `queryByDifficulty(${level}): ${results.length} results`);
        return results;
    }

    // ─── search ──────────────────────────────────────────

    search(query) {
        if (!query) {
            return [];
        }

        const searchQuery = typeof query === 'string' ? query : query.query || '';
        if (!searchQuery) {
            return [];
        }

        let results = this.#runtime.search(searchQuery);

        // Apply filters if provided
        if (typeof query === 'object') {
            if (query.domain) {
                results = results.filter(obj => obj.classification?.domain === query.domain);
            }
            if (query.subdomain) {
                results = results.filter(obj => obj.classification?.subdomain === query.subdomain);
            }
            if (query.type) {
                results = results.filter(obj => obj.type === query.type);
            }
            if (query.method) {
                results = results.filter(obj => obj.data?.method === query.method);
            }
            if (query.difficulty) {
                results = results.filter(obj => obj.metadata?.difficulty === query.difficulty);
            }
            if (query.status) {
                results = results.filter(obj => obj.identity?.status === query.status);
            }
        }

        // Apply pagination
        const limit = typeof query === 'object' ? (query.limit || 100) : 100;
        const offset = typeof query === 'object' ? (query.offset || 0) : 0;
        results = results.slice(offset, offset + limit);

        // Transform to MathSearchResult format
        const searchResults = results.map(result => ({
            object: result,
            score: this.#calculateScore(result, searchQuery),
            highlights: this.#generateHighlights(result, searchQuery),
            matchedFields: this.#findMatchedFields(result, searchQuery)
        }));

        this.#logger.debug('QueryService', `search(${searchQuery}): ${searchResults.length} results`);
        return searchResults;
    }

    // ─── query (generic) ────────────────────────────────

    query(filters = {}) {
        return this.#runtime.query(filters);
    }

    // ─── Internal Helpers ────────────────────────────────

    #calculateScore(object, query) {
        let score = 0;
        const lowerQuery = query.toLowerCase();

        // Check canonical name
        if (object.identity?.canonicalName?.toLowerCase().includes(lowerQuery)) {
            score += 10;
        }

        // Check statement
        if (object.data?.statement?.toLowerCase().includes(lowerQuery)) {
            score += 8;
        }

        // Check term
        if (object.data?.term?.toLowerCase().includes(lowerQuery)) {
            score += 8;
        }

        // Check expression
        if (object.data?.expression?.toLowerCase().includes(lowerQuery)) {
            score += 8;
        }

        // Check tags
        if (object.data?.tags?.some(tag => tag.toLowerCase().includes(lowerQuery))) {
            score += 5;
        }

        // Normalize score to 0-1 range
        return Math.min(score / 10, 1);
    }

    #generateHighlights(object, query) {
        const highlights = {};
        const lowerQuery = query.toLowerCase();

        // Highlight canonical name
        if (object.identity?.canonicalName?.toLowerCase().includes(lowerQuery)) {
            highlights.canonicalName = object.identity.canonicalName;
        }

        // Highlight statement
        if (object.data?.statement?.toLowerCase().includes(lowerQuery)) {
            highlights.statement = object.data.statement;
        }

        // Highlight term
        if (object.data?.term?.toLowerCase().includes(lowerQuery)) {
            highlights.term = object.data.term;
        }

        // Highlight expression
        if (object.data?.expression?.toLowerCase().includes(lowerQuery)) {
            highlights.expression = object.data.expression;
        }

        return highlights;
    }

    #findMatchedFields(object, query) {
        const matchedFields = [];
        const lowerQuery = query.toLowerCase();

        if (object.identity?.canonicalName?.toLowerCase().includes(lowerQuery)) {
            matchedFields.push('canonicalName');
        }

        if (object.data?.statement?.toLowerCase().includes(lowerQuery)) {
            matchedFields.push('statement');
        }

        if (object.data?.term?.toLowerCase().includes(lowerQuery)) {
            matchedFields.push('term');
        }

        if (object.data?.expression?.toLowerCase().includes(lowerQuery)) {
            matchedFields.push('expression');
        }

        if (object.data?.tags?.some(tag => tag.toLowerCase().includes(lowerQuery))) {
            matchedFields.push('tags');
        }

        return matchedFields;
    }
}
