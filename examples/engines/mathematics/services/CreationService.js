/* ═══════════════════════════════════════════════════════════════
   AEL Mathematics Engine — Creation Service v1.1
   
   Handles creation of mathematical objects.
   Fully integrated with Core Knowledge Object Runtime.
   ═══════════════════════════════════════════════════════════════ */

import { MathObjectType, MathStatus } from '../types/index.js';
import { MathEngineError, MathErrorCode } from '../errors/index.js';

export class CreationService {
    #runtime;
    #eventAdapter;
    #logger;

    constructor(runtime, eventAdapter, logger) {
        this.#runtime = runtime;
        this.#eventAdapter = eventAdapter;
        this.#logger = logger;
    }

    // ─── Create Theorem ──────────────────────────────────

    createTheorem(data) {
        this.#validateTheoremData(data);

        const object = this.#runtime.create(MathObjectType.THEOREM, {
            canonicalName: data.name || data.statement?.substring(0, 50),
            statement: data.statement,
            conditions: data.conditions || [],
            conclusions: data.conclusions || [],
            informalStatement: data.informalStatement || null,
            intuition: data.intuition || null,
            significance: data.significance || null,
            namedAfter: data.namedAfter || null,
            firstProvedBy: data.firstProvedBy || null,
            firstProvedYear: data.firstProvedYear || null,
            proofs: data.proofs || [],
            corollaries: data.corollaries || [],
            generalizations: data.generalizations || [],
            specializations: data.specializations || [],
            equivalentStatements: data.equivalentStatements || [],
            counterexamples: data.counterexamples || [],
            conditionsOfFailure: data.conditionsOfFailure || [],
            applications: data.applications || [],
            dependencies: data.dependencies || [],
            status: data.status || MathStatus.DRAFT,
            domain: data.domain || 'mathematics',
            subdomain: data.subdomain || null
        });

        this.#eventAdapter.emitCreated('theorem', { id: object.id, data: { statement: data.statement } });
        this.#logger.info('MathCreationService', `Theorem created: ${object.id}`);
        return object;
    }

    // ─── Create Definition ───────────────────────────────

    createDefinition(data) {
        this.#validateDefinitionData(data);

        const object = this.#runtime.create(MathObjectType.DEFINITION, {
            canonicalName: data.term,
            term: data.term,
            statement: data.statement,
            formalStatement: data.formalStatement || null,
            context: data.context || null,
            motivation: data.motivation || null,
            equivalentDefinitions: data.equivalentDefinitions || [],
            nonExamples: data.nonExamples || [],
            examples: data.examples || [],
            properties: data.properties || [],
            dependencies: data.dependencies || [],
            generalizations: data.generalizations || [],
            history: data.history || null,
            status: data.status || MathStatus.DRAFT,
            domain: data.domain || 'mathematics',
            subdomain: data.subdomain || null
        });

        this.#eventAdapter.emitCreated('definition', { id: object.id, data: { term: data.term } });
        this.#logger.info('MathCreationService', `Definition created: ${object.id}`);
        return object;
    }

    // ─── Create Proof ────────────────────────────────────

    createProof(data) {
        this.#validateProofData(data);

        const object = this.#runtime.create(MathObjectType.PROOF, {
            canonicalName: `Proof of ${data.theoremId}`,
            theoremId: data.theoremId,
            method: data.method,
            steps: data.steps || [],
            assumptions: data.assumptions || [],
            references: data.references || [],
            status: data.status || 'informal',
            elegance: data.elegance || null,
            length: data.length || null,
            author: data.author || null,
            year: data.year || null
        });

        this.#eventAdapter.emitCreated('proof', {
            id: object.id,
            theoremId: data.theoremId,
            method: data.method
        });
        this.#logger.info('MathCreationService', `Proof created: ${object.id}`);
        return object;
    }

    // ─── Create Formula ──────────────────────────────────

    createFormula(data) {
        this.#validateFormulaData(data);

        const object = this.#runtime.create(MathObjectType.FORMULA, {
            canonicalName: data.expression,
            expression: data.expression,
            variables: data.variables || [],
            domain: data.domain || 'mathematics',
            conditions: data.conditions || [],
            units: data.units || [],
            dimensions: data.dimensions || null,
            equivalentForms: data.equivalentForms || [],
            specialCases: data.specialCases || [],
            derivations: data.derivations || [],
            approximations: data.approximations || [],
            status: data.status || MathStatus.DRAFT,
            subdomain: data.subdomain || null
        });

        this.#eventAdapter.emitCreated('formula', { id: object.id, expression: data.expression });
        this.#logger.info('MathCreationService', `Formula created: ${object.id}`);
        return object;
    }

    // ─── Create Structure ────────────────────────────────

    createStructure(data) {
        this.#validateStructureData(data);

        const object = this.#runtime.create(MathObjectType.ALGEBRAIC_STRUCTURE, {
            canonicalName: `${data.structureType} structure`,
            structureType: data.structureType,
            underlyingSet: data.underlyingSet || null,
            operations: data.operations || [],
            axioms: data.axioms || [],
            identityElements: data.identityElements || [],
            inverseElements: data.inverseElements || null,
            substructures: data.substructures || [],
            quotientStructures: data.quotientStructures || [],
            homomorphisms: data.homomorphisms || [],
            isomorphisms: data.isomorphisms || [],
            automorphisms: data.automorphisms || [],
            examples: data.examples || [],
            nonExamples: data.nonExamples || [],
            status: data.status || MathStatus.DRAFT,
            domain: data.domain || 'mathematics',
            subdomain: data.subdomain || 'algebra'
        });

        this.#eventAdapter.emitCreated('structure', { id: object.id, type: data.structureType });
        this.#logger.info('MathCreationService', `Structure created: ${object.id}`);
        return object;
    }

    // ─── Create Symbol ───────────────────────────────────

    createSymbol(data) {
        this.#validateSymbolData(data);

        const object = this.#runtime.create(MathObjectType.SYMBOL, {
            canonicalName: data.name,
            symbol: data.symbol,
            name: data.name,
            unicode: data.unicode || null,
            latex: data.latex || null,
            html: data.html || null,
            meanings: data.meanings || [],
            domain: data.domain || null,
            relatedSymbols: data.relatedSymbols || [],
            variants: data.variants || [],
            status: MathStatus.PUBLISHED
        });

        this.#eventAdapter.emitCreated('symbol', { symbol: data.symbol, name: data.name });
        this.#logger.info('MathCreationService', `Symbol registered: ${data.symbol}`);
        return object;
    }

    // ─── Validation Helpers ──────────────────────────────

    #validateTheoremData(data) {
        if (!data) {
            throw new MathEngineError(MathErrorCode.INVALID_THEOREM, 'Theorem data is required.');
        }
        if (!data.statement || typeof data.statement !== 'string' || data.statement.trim() === '') {
            throw new MathEngineError(MathErrorCode.INVALID_THEOREM, 'Theorem must have a non-empty statement.');
        }
    }

    #validateDefinitionData(data) {
        if (!data) {
            throw new MathEngineError(MathErrorCode.INVALID_DEFINITION, 'Definition data is required.');
        }
        if (!data.term || typeof data.term !== 'string' || data.term.trim() === '') {
            throw new MathEngineError(MathErrorCode.INVALID_DEFINITION, 'Definition must have a non-empty term.');
        }
        if (!data.statement || typeof data.statement !== 'string' || data.statement.trim() === '') {
            throw new MathEngineError(MathErrorCode.INVALID_DEFINITION, 'Definition must have a non-empty statement.');
        }
    }

    #validateProofData(data) {
        if (!data) {
            throw new MathEngineError(MathErrorCode.INVALID_PROOF, 'Proof data is required.');
        }
        if (!data.theoremId) {
            throw new MathEngineError(MathErrorCode.INVALID_PROOF, 'Proof must have a theoremId.');
        }
        if (!data.method) {
            throw new MathEngineError(MathErrorCode.INVALID_PROOF, 'Proof must have a method.');
        }
        const validMethods = [
            'direct', 'contradiction', 'induction', 'strong-induction',
            'construction', 'non-constructive', 'contrapositive', 'exhaustion',
            'probabilistic', 'diagrammatic', 'algebraic', 'analytic',
            'combinatorial', 'category-theoretic', 'model-theoretic'
        ];
        if (!validMethods.includes(data.method)) {
            throw new MathEngineError(MathErrorCode.INVALID_PROOF, `Invalid proof method: ${data.method}`);
        }
    }

    #validateFormulaData(data) {
        if (!data) {
            throw new MathEngineError(MathErrorCode.INVALID_FORMULA, 'Formula data is required.');
        }
        if (!data.expression || typeof data.expression !== 'string' || data.expression.trim() === '') {
            throw new MathEngineError(MathErrorCode.INVALID_FORMULA, 'Formula must have a non-empty expression.');
        }
    }

    #validateStructureData(data) {
        if (!data) {
            throw new MathEngineError(MathErrorCode.INVALID_STRUCTURE, 'Structure data is required.');
        }
        if (!data.structureType) {
            throw new MathEngineError(MathErrorCode.INVALID_STRUCTURE, 'Structure must have a structureType.');
        }
        const validTypes = [
            'magma', 'semigroup', 'monoid', 'group', 'abelian-group',
            'ring', 'field', 'vector-space', 'module', 'algebra',
            'lattice', 'boolean-algebra'
        ];
        if (!validTypes.includes(data.structureType)) {
            throw new MathEngineError(MathErrorCode.INVALID_STRUCTURE, `Invalid structure type: ${data.structureType}`);
        }
    }

    #validateSymbolData(data) {
        if (!data) {
            throw new MathEngineError(MathErrorCode.INVALID_SYMBOL, 'Symbol data is required.');
        }
        if (!data.symbol || typeof data.symbol !== 'string' || data.symbol.trim() === '') {
            throw new MathEngineError(MathErrorCode.INVALID_SYMBOL, 'Symbol must have a non-empty symbol character.');
        }
        if (!data.name || typeof data.name !== 'string' || data.name.trim() === '') {
            throw new MathEngineError(MathErrorCode.INVALID_SYMBOL, 'Symbol must have a non-empty name.');
        }
    }
}
