/* ═══════════════════════════════════════════════════════════════
   AEL Mathematics Engine — Phase 6.2 Test Suite
   
   Tests all 12 Creation & Retrieval functions:
   - 6 Creation: createTheorem, createDefinition, createProof, 
                 createFormula, createStructure, createSymbol
   - 6 Retrieval: getTheorem, getDefinition, getProofs, getFormula,
                  getSymbol, getStructure
   ═══════════════════════════════════════════════════════════════ */

import { KnowledgeObjectRuntime } from '../../core/KnowledgeObjectRuntime.js';
import { CreationService } from './services/CreationService.js';
import { RetrievalService } from './services/RetrievalService.js';
import { EventAdapter } from './services/EventAdapter.js';
import { MathObjectType, MathStatus } from './types/index.js';
import { MathEngineError, MathErrorCode } from './errors/index.js';

// ─── Test Infrastructure ─────────────────────────────────

let passed = 0;
let failed = 0;
let total = 0;

function describe(name, fn) {
    console.log(`\n${'═'.repeat(60)}`);
    console.log(`  ${name}`);
    console.log(`${'═'.repeat(60)}`);
    fn();
}

function it(name, fn) {
    total++;
    try {
        fn();
        passed++;
        console.log(`  ✅ ${name}`);
    } catch (error) {
        failed++;
        console.log(`  ❌ ${name}`);
        console.log(`     Error: ${error.message}`);
    }
}

function expect(value) {
    return {
        toBe(expected) {
            if (value !== expected) {
                throw new Error(`Expected ${expected}, got ${value}`);
            }
        },
        toEqual(expected) {
            if (JSON.stringify(value) !== JSON.stringify(expected)) {
                throw new Error(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(value)}`);
            }
        },
        toBeTruthy() {
            if (!value) {
                throw new Error(`Expected truthy value, got ${value}`);
            }
        },
        toBeFalsy() {
            if (value) {
                throw new Error(`Expected falsy value, got ${value}`);
            }
        },
        toContain(expected) {
            if (!value.includes(expected)) {
                throw new Error(`Expected ${value} to contain ${expected}`);
            }
        },
        toThrow() {
            if (typeof value !== 'function') {
                throw new Error('Expected a function');
            }
            let threw = false;
            try {
                value();
            } catch (e) {
                threw = true;
            }
            if (!threw) {
                throw new Error('Expected function to throw');
            }
        },
        toHaveProperty(prop) {
            if (!(prop in value)) {
                throw new Error(`Expected object to have property '${prop}'`);
            }
        },
        toBeInstanceOf(Class) {
            if (!(value instanceof Class)) {
                throw new Error(`Expected instance of ${Class.name}`);
            }
        },
        toBeGreaterThan(expected) {
            if (!(value > expected)) {
                throw new Error(`Expected ${value} to be greater than ${expected}`);
            }
        }
    };
}

// ─── Mock EventBus ───────────────────────────────────────

class MockEventBus {
    constructor() {
        this.events = [];
    }

    emit(event, data) {
        this.events.push({ event, data });
    }

    on(event, handler) {
        return () => this.off(event, handler);
    }

    once(event, handler) {
        return () => this.off(event, handler);
    }

    off(event, handler) {}

    getEvents(type) {
        return this.events.filter(e => e.event.includes(type));
    }
}

// ─── Mock Logger ─────────────────────────────────────────

class MockLogger {
    info() {}
    debug() {}
    warn() {}
    error() {}
}

// ─── Setup ───────────────────────────────────────────────

const eventBus = new MockEventBus();
const logger = new MockLogger();
const runtime = new KnowledgeObjectRuntime(eventBus, logger);
const eventAdapter = new EventAdapter(eventBus, logger);
const creationService = new CreationService(runtime, eventAdapter, logger);
const retrievalService = new RetrievalService(runtime, eventAdapter, logger);

runtime.init();

// ─── Test Data ───────────────────────────────────────────

const testTheorem = {
    statement: 'The sum of angles in a triangle is 180 degrees.',
    conditions: ['Euclidean geometry'],
    conclusions: ['A + B + C = 180°'],
    proofs: [{ method: 'direct', steps: ['Draw parallel line', 'Use alternate interior angles'] }],
    domain: 'geometry',
    subdomain: 'euclidean'
};

const testDefinition = {
    term: 'Group',
    statement: 'A set with a binary operation satisfying closure, associativity, identity, and invertibility.',
    context: 'Abstract Algebra',
    domain: 'algebra',
    subdomain: 'abstract-algebra'
};

const testProof = {
    theoremId: 'test-theorem-123',
    method: 'direct',
    steps: [
        { type: 'assumption', statement: 'Let ABC be a triangle' },
        { type: 'construction', statement: 'Draw line through A parallel to BC' },
        { type: 'application', statement: 'Apply alternate interior angles theorem' }
    ],
    assumptions: ['Euclidean geometry']
};

const testFormula = {
    expression: 'E = mc²',
    variables: ['E', 'm', 'c'],
    domain: 'physics',
    conditions: ['Special relativity'],
    units: { E: 'joules', m: 'kilograms', c: 'meters per second' }
};

const testStructure = {
    structureType: 'group',
    underlyingSet: 'Integers',
    operations: [{ name: '+', arity: 2, symbol: '+' }],
    axioms: ['Closure', 'Associativity', 'Identity', 'Inverses'],
    identityElements: [0]
};

const testSymbol = {
    symbol: '∫',
    name: 'Integral',
    unicode: '∫',
    latex: '\\int',
    meanings: ['Integration', 'Antiderivative'],
    domain: 'calculus'
};

// ═══════════════════════════════════════════════════════════
// CREATION TESTS
// ═══════════════════════════════════════════════════════════

describe('Creation Service — 6 Functions', () => {
    
    describe('createTheorem', () => {
        it('should create a theorem with valid data', () => {
            const theorem = creationService.createTheorem(testTheorem);
            expect(theorem).toBeTruthy();
            expect(theorem.type).toBe(MathObjectType.THEOREM);
            expect(theorem.data.statement).toBe(testTheorem.statement);
            expect(theorem.identity.status).toBe(MathStatus.DRAFT);
        });

        it('should emit theorem:created event', () => {
            const eventCount = eventBus.getEvents('theorem:created').length;
            creationService.createTheorem({ statement: 'Test theorem' });
            expect(eventBus.getEvents('theorem:created').length).toBe(eventCount + 1);
        });

        it('should throw error for missing statement', () => {
            try {
                creationService.createTheorem({});
                throw new Error('Should have thrown');
            } catch (e) {
                expect(e).toBeInstanceOf(MathEngineError);
            }
        });
    });

    describe('createDefinition', () => {
        it('should create a definition with valid data', () => {
            const definition = creationService.createDefinition(testDefinition);
            expect(definition).toBeTruthy();
            expect(definition.type).toBe(MathObjectType.DEFINITION);
            expect(definition.data.term).toBe(testDefinition.term);
        });

        it('should emit definition:created event', () => {
            const eventCount = eventBus.getEvents('definition:created').length;
            creationService.createDefinition({ term: 'Test', statement: 'Test statement' });
            expect(eventBus.getEvents('definition:created').length).toBe(eventCount + 1);
        });

        it('should throw error for missing term', () => {
            try {
                creationService.createDefinition({ statement: 'Test' });
                throw new Error('Should have thrown');
            } catch (e) {
                expect(e).toBeInstanceOf(MathEngineError);
            }
        });
    });

    describe('createProof', () => {
        it('should create a proof with valid data', () => {
            const proof = creationService.createProof(testProof);
            expect(proof).toBeTruthy();
            expect(proof.type).toBe(MathObjectType.PROOF);
            expect(proof.data.method).toBe('direct');
        });

        it('should emit proof:created event', () => {
            const eventCount = eventBus.getEvents('proof:created').length;
            creationService.createProof({ theoremId: 'test', method: 'direct' });
            expect(eventBus.getEvents('proof:created').length).toBe(eventCount + 1);
        });

        it('should throw error for invalid method', () => {
            try {
                creationService.createProof({ theoremId: 'test', method: 'invalid' });
                throw new Error('Should have thrown');
            } catch (e) {
                expect(e).toBeInstanceOf(MathEngineError);
            }
        });
    });

    describe('createFormula', () => {
        it('should create a formula with valid data', () => {
            const formula = creationService.createFormula(testFormula);
            expect(formula).toBeTruthy();
            expect(formula.type).toBe(MathObjectType.FORMULA);
            expect(formula.data.expression).toBe(testFormula.expression);
        });

        it('should emit formula:created event', () => {
            const eventCount = eventBus.getEvents('formula:created').length;
            creationService.createFormula({ expression: 'F = ma' });
            expect(eventBus.getEvents('formula:created').length).toBe(eventCount + 1);
        });

        it('should throw error for missing expression', () => {
            try {
                creationService.createFormula({});
                throw new Error('Should have thrown');
            } catch (e) {
                expect(e).toBeInstanceOf(MathEngineError);
            }
        });
    });

    describe('createStructure', () => {
        it('should create a structure with valid data', () => {
            const structure = creationService.createStructure(testStructure);
            expect(structure).toBeTruthy();
            expect(structure.type).toBe(MathObjectType.ALGEBRAIC_STRUCTURE);
            expect(structure.data.structureType).toBe('group');
        });

        it('should emit structure:created event', () => {
            const eventCount = eventBus.getEvents('structure:created').length;
            creationService.createStructure({ structureType: 'group' });
            expect(eventBus.getEvents('structure:created').length).toBe(eventCount + 1);
        });

        it('should throw error for invalid structureType', () => {
            try {
                creationService.createStructure({ structureType: 'invalid' });
                throw new Error('Should have thrown');
            } catch (e) {
                expect(e).toBeInstanceOf(MathEngineError);
            }
        });
    });

    describe('createSymbol', () => {
        it('should create a symbol with valid data', () => {
            const symbol = creationService.createSymbol(testSymbol);
            expect(symbol).toBeTruthy();
            expect(symbol.type).toBe(MathObjectType.SYMBOL);
            expect(symbol.data.symbol).toBe('∫');
        });

        it('should emit symbol:created event', () => {
            const eventCount = eventBus.getEvents('symbol:created').length;
            creationService.createSymbol({ symbol: 'π', name: 'Pi' });
            expect(eventBus.getEvents('symbol:created').length).toBe(eventCount + 1);
        });

        it('should throw error for missing symbol', () => {
            try {
                creationService.createSymbol({ name: 'Test' });
                throw new Error('Should have thrown');
            } catch (e) {
                expect(e).toBeInstanceOf(MathEngineError);
            }
        });
    });
});

// ═══════════════════════════════════════════════════════════
// RETRIEVAL TESTS
// ═══════════════════════════════════════════════════════════

describe('Retrieval Service — 6 Functions', () => {
    
    // First, create test objects
    const theorem = creationService.createTheorem({ statement: 'Test theorem for retrieval' });
    const definition = creationService.createDefinition({ term: 'RetrievalTest', statement: 'Test definition' });
    const formula = creationService.createFormula({ expression: 'x² + y² = r²' });
    const symbol = creationService.createSymbol({ symbol: 'π', name: 'Pi' });
    const structure = creationService.createStructure({ structureType: 'group', underlyingSet: 'Integers' });

    describe('getTheorem', () => {
        it('should retrieve a theorem by ID', () => {
            const retrieved = retrievalService.getTheorem(theorem.id);
            expect(retrieved).toBeTruthy();
            expect(retrieved.type).toBe(MathObjectType.THEOREM);
            expect(retrieved.data.statement).toBe('Test theorem for retrieval');
        });

        it('should emit theorem:retrieved event', () => {
            const eventCount = eventBus.getEvents('theorem:retrieved').length;
            retrievalService.getTheorem(theorem.id);
            expect(eventBus.getEvents('theorem:retrieved').length).toBe(eventCount + 1);
        });

        it('should throw error for non-existent theorem', () => {
            try {
                retrievalService.getTheorem('non-existent-id');
                throw new Error('Should have thrown');
            } catch (e) {
                expect(e).toBeInstanceOf(MathEngineError);
            }
        });
    });

    describe('getDefinition', () => {
        it('should retrieve a definition by term', () => {
            const retrieved = retrievalService.getDefinition('RetrievalTest');
            expect(retrieved).toBeTruthy();
            expect(retrieved.type).toBe(MathObjectType.DEFINITION);
            expect(retrieved.data.term).toBe('RetrievalTest');
        });

        it('should emit definition:retrieved event', () => {
            const eventCount = eventBus.getEvents('definition:retrieved').length;
            retrievalService.getDefinition('RetrievalTest');
            expect(eventBus.getEvents('definition:retrieved').length).toBe(eventCount + 1);
        });

        it('should throw error for non-existent term', () => {
            try {
                retrievalService.getDefinition('NonExistent');
                throw new Error('Should have thrown');
            } catch (e) {
                expect(e).toBeInstanceOf(MathEngineError);
            }
        });
    });

    describe('getProofs', () => {
        it('should retrieve proofs for a theorem', () => {
            const proofs = retrievalService.getProofs(theorem.id);
            expect(proofs).toBeTruthy();
            expect(Array.isArray(proofs)).toBe(true);
        });

        it('should emit proofs:retrieved event', () => {
            const eventCount = eventBus.getEvents('proofs:retrieved').length;
            retrievalService.getProofs(theorem.id);
            expect(eventBus.getEvents('proofs:retrieved').length).toBe(eventCount + 1);
        });
    });

    describe('getFormula', () => {
        it('should retrieve a formula by expression', () => {
            const retrieved = retrievalService.getFormula('x² + y² = r²');
            expect(retrieved).toBeTruthy();
            expect(retrieved.type).toBe(MathObjectType.FORMULA);
            expect(retrieved.data.expression).toBe('x² + y² = r²');
        });

        it('should emit formula:retrieved event', () => {
            const eventCount = eventBus.getEvents('formula:retrieved').length;
            retrievalService.getFormula('x² + y² = r²');
            expect(eventBus.getEvents('formula:retrieved').length).toBe(eventCount + 1);
        });

        it('should throw error for non-existent formula', () => {
            try {
                retrievalService.getFormula('NonExistent');
                throw new Error('Should have thrown');
            } catch (e) {
                expect(e).toBeInstanceOf(MathEngineError);
            }
        });
    });

    describe('getSymbol', () => {
        it('should retrieve a symbol by character', () => {
            const retrieved = retrievalService.getSymbol('π');
            expect(retrieved).toBeTruthy();
            expect(retrieved.type).toBe(MathObjectType.SYMBOL);
            expect(retrieved.data.symbol).toBe('π');
        });

        it('should emit symbol:retrieved event', () => {
            const eventCount = eventBus.getEvents('symbol:retrieved').length;
            retrievalService.getSymbol('π');
            expect(eventBus.getEvents('symbol:retrieved').length).toBe(eventCount + 1);
        });

        it('should throw error for non-existent symbol', () => {
            try {
                retrievalService.getSymbol('Ω');
                throw new Error('Should have thrown');
            } catch (e) {
                expect(e).toBeInstanceOf(MathEngineError);
            }
        });
    });

    describe('getStructure', () => {
        it('should retrieve structures by type', () => {
            const results = retrievalService.getStructure('group');
            expect(results).toBeTruthy();
            expect(Array.isArray(results)).toBe(true);
            expect(results.length).toBeGreaterThan(0);
        });

        it('should emit structures:retrieved event', () => {
            const eventCount = eventBus.getEvents('structures:retrieved').length;
            retrievalService.getStructure('group');
            expect(eventBus.getEvents('structures:retrieved').length).toBe(eventCount + 1);
        });
    });
});

// ═══════════════════════════════════════════════════════════
// RESULTS
// ═══════════════════════════════════════════════════════════

console.log(`\n${'═'.repeat(60)}`);
console.log(`  RESULTS: ${passed} passed, ${failed} failed, ${total} total`);
console.log(`${'═'.repeat(60)}\n`);

if (failed > 0) {
    process.exit(1);
}
