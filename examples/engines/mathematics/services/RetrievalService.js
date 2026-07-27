/* ═══════════════════════════════════════════════════════════════
   AEL Mathematics Engine — Retrieval Service v1.1
   
   Handles retrieval of mathematical objects.
   Fully integrated with Core Knowledge Object Runtime.
   ═══════════════════════════════════════════════════════════════ */

import { MathObjectType } from '../types/index.js';
import { MathEngineError, MathErrorCode } from '../errors/index.js';

export class RetrievalService {
    #runtime;
    #eventAdapter;
    #logger;

    constructor(runtime, eventAdapter, logger) {
        this.#runtime = runtime;
        this.#eventAdapter = eventAdapter;
        this.#logger = logger;
    }

    // ─── Get Theorem ─────────────────────────────────────

    getTheorem(id) {
        if (!id) {
            throw new MathEngineError(MathErrorCode.THEOREM_NOT_FOUND, 'Theorem ID is required.');
        }

        const object = this.#runtime.get(id);
        if (!object) {
            throw new MathEngineError(MathErrorCode.THEOREM_NOT_FOUND, `Theorem not found: ${id}`);
        }

        if (object.type !== MathObjectType.THEOREM) {
            throw new MathEngineError(MathErrorCode.INVALID_TYPE, `Object ${id} is not a theorem.`);
        }

        this.#eventAdapter.emitRetrieved('theorem', { id });
        this.#logger.debug('MathRetrievalService', `Theorem retrieved: ${id}`);
        return object;
    }

    // ─── Get Definition ──────────────────────────────────

    getDefinition(term, domain = null) {
        if (!term || typeof term !== 'string') {
            throw new MathEngineError(MathErrorCode.INVALID_DEFINITION, 'Term is required and must be a string.');
        }

        const filters = {
            type: MathObjectType.DEFINITION,
            'data.term': term
        };

        if (domain) {
            filters['classification.domain'] = domain;
        }

        const results = this.#runtime.query(filters);
        if (results.length === 0) {
            throw new MathEngineError(MathErrorCode.DEFINITION_NOT_FOUND, `Definition not found: ${term}`);
        }

        const definition = results[0];
        this.#eventAdapter.emitRetrieved('definition', { id: definition.id, term });
        this.#logger.debug('MathRetrievalService', `Definition retrieved: ${term}`);
        return definition;
    }

    // ─── Get Proofs ──────────────────────────────────────

    getProofs(theoremId) {
        if (!theoremId) {
            throw new MathEngineError(MathErrorCode.THEOREM_NOT_FOUND, 'Theorem ID is required.');
        }

        const theorem = this.#runtime.get(theoremId);
        if (!theorem) {
            throw new MathEngineError(MathErrorCode.THEOREM_NOT_FOUND, `Theorem not found: ${theoremId}`);
        }

        if (theorem.type !== MathObjectType.THEOREM) {
            throw new MathEngineError(MathErrorCode.INVALID_TYPE, `Object ${theoremId} is not a theorem.`);
        }

        const proofs = theorem.data.proofs || [];
        this.#eventAdapter.emitRetrieved('proofs', { theoremId, count: proofs.length });
        this.#logger.debug('MathRetrievalService', `Proofs retrieved for theorem: ${theoremId}`);
        return proofs;
    }

    // ─── Get Formula ─────────────────────────────────────

    getFormula(expression) {
        if (!expression || typeof expression !== 'string') {
            throw new MathEngineError(MathErrorCode.INVALID_FORMULA, 'Expression is required and must be a string.');
        }

        const results = this.#runtime.query({
            type: MathObjectType.FORMULA,
            'data.expression': expression
        });

        if (results.length === 0) {
            throw new MathEngineError(MathErrorCode.FORMULA_NOT_FOUND, `Formula not found: ${expression}`);
        }

        const formula = results[0];
        this.#eventAdapter.emitRetrieved('formula', { id: formula.id, expression });
        this.#logger.debug('MathRetrievalService', `Formula retrieved: ${expression}`);
        return formula;
    }

    // ─── Get Symbol ──────────────────────────────────────

    getSymbol(symbol) {
        if (!symbol || typeof symbol !== 'string') {
            throw new MathEngineError(MathErrorCode.INVALID_SYMBOL, 'Symbol is required and must be a string.');
        }

        const results = this.#runtime.query({
            type: MathObjectType.SYMBOL,
            'data.symbol': symbol
        });

        if (results.length === 0) {
            throw new MathEngineError(MathErrorCode.SYMBOL_NOT_FOUND, `Symbol not found: ${symbol}`);
        }

        const symbolObj = results[0];
        this.#eventAdapter.emitRetrieved('symbol', { id: symbolObj.id, symbol });
        this.#logger.debug('MathRetrievalService', `Symbol retrieved: ${symbol}`);
        return symbolObj;
    }

    // ─── Get Structure ───────────────────────────────────

    getStructure(type, domain = null) {
        if (!type || typeof type !== 'string') {
            throw new MathEngineError(MathErrorCode.INVALID_STRUCTURE, 'Structure type is required and must be a string.');
        }

        const filters = {
            type: MathObjectType.ALGEBRAIC_STRUCTURE,
            'data.structureType': type
        };

        if (domain) {
            filters['classification.domain'] = domain;
        }

        const results = this.#runtime.query(filters);
        this.#eventAdapter.emitRetrieved('structures', { type, count: results.length });
        this.#logger.debug('MathRetrievalService', `Structures retrieved: ${type}`);
        return results;
    }

    // ─── Get By ID ───────────────────────────────────────

    getById(id) {
        if (!id) {
            throw new MathEngineError(MathErrorCode.INVALID_REQUEST, 'ID is required.');
        }

        const object = this.#runtime.get(id);
        if (!object) {
            throw new MathEngineError(MathErrorCode.OBJECT_NOT_FOUND, `Object not found: ${id}`);
        }

        this.#eventAdapter.emitRetrieved(object.type, { id });
        this.#logger.debug('MathRetrievalService', `Object retrieved: ${id}`);
        return object;
    }

    // ─── Get All ─────────────────────────────────────────

    getAll() {
        const objects = this.#runtime.getAll();
        this.#eventAdapter.emitRetrieved('all', { count: objects.length });
        this.#logger.debug('MathRetrievalService', `All objects retrieved: ${objects.length}`);
        return objects;
    }
}
