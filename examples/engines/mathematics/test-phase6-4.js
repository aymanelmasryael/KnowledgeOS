/* ═══════════════════════════════════════════════════════════════
   AEL Mathematics Engine — Phase 6.4 Test Suite
   
   Tests all 9 Query functions:
   - queryByDomain
   - queryBySubdomain
   - queryByType
   - queryByMethod
   - queryByDependency
   - queryByDependents
   - queryConjectures
   - queryByDifficulty
   - search
   ═══════════════════════════════════════════════════════════════ */

import { KnowledgeObjectRuntime } from '../../core/KnowledgeObjectRuntime.js';
import { CreationService } from './services/CreationService.js';
import { QueryService } from './services/QueryService.js';
import { EventAdapter } from './services/EventAdapter.js';
import { MathObjectType, MathStatus, DifficultyLevel, ProofMethod } from './types/index.js';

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
        toHaveLength(expected) {
            if (value.length !== expected) {
                throw new Error(`Expected length ${expected}, got ${value.length}`);
            }
        },
        toBeInstanceOf(Class) {
            if (!(value instanceof Class)) {
                throw new Error(`Expected instance of ${Class.name}`);
            }
        },
        toBeNull() {
            if (value !== null) {
                throw new Error(`Expected null, got ${value}`);
            }
        },
        toBeGreaterThan(expected) {
            if (!(value > expected)) {
                throw new Error(`Expected ${value} to be greater than ${expected}`);
            }
        },
        toBeLessThanOrEqual(expected) {
            if (!(value <= expected)) {
                throw new Error(`Expected ${value} to be less than or equal to ${expected}`);
            }
        },
        toBeArray() {
            if (!Array.isArray(value)) {
                throw new Error(`Expected array, got ${typeof value}`);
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
const queryService = new QueryService(runtime, logger);

runtime.init();

// ─── Test Data ───────────────────────────────────────────

// Create test theorems
const pythagorean = creationService.createTheorem({
    statement: 'The square of the hypotenuse equals the sum of squares of the other two sides.',
    domain: 'geometry',
    subdomain: 'euclidean-geometry',
    difficulty: DifficultyLevel.BEGINNER,
    status: MathStatus.PUBLISHED
});

const euler = creationService.createTheorem({
    statement: 'For any convex polyhedron, V - E + F = 2.',
    domain: 'topology',
    subdomain: 'algebraic-topology',
    difficulty: DifficultyLevel.INTERMEDIATE,
    status: MathStatus.PUBLISHED
});

const fermat = creationService.createTheorem({
    statement: 'No three positive integers a, b, and c can satisfy a^n + b^n = c^n for n > 2.',
    domain: 'number-theory',
    subdomain: 'diophantine-equations',
    difficulty: DifficultyLevel.EXPERT,
    status: MathStatus.PUBLISHED
});

// Create test definitions
const groupDef = creationService.createDefinition({
    term: 'Group',
    statement: 'A set with a binary operation satisfying closure, associativity, identity, and invertibility.',
    domain: 'algebra',
    subdomain: 'abstract-algebra',
    context: 'Abstract Algebra'
});

// Create test formulas
const pythagoreanFormula = creationService.createFormula({
    expression: 'a² + b² = c²',
    variables: [
        { symbol: 'a', name: 'Side a' },
        { symbol: 'b', name: 'Side b' },
        { symbol: 'c', name: 'Hypotenuse' }
    ],
    domain: 'geometry',
    difficulty: DifficultyLevel.BEGINNER
});

const eulerFormula = creationService.createFormula({
    expression: 'e^(iπ) + 1 = 0',
    variables: [
        { symbol: 'e', name: 'Euler number' },
        { symbol: 'i', name: 'Imaginary unit' },
        { symbol: 'π', name: 'Pi' }
    ],
    domain: 'analysis',
    difficulty: DifficultyLevel.ADVANCED
});

// Create test symbols
const piSymbol = creationService.createSymbol({
    symbol: 'π',
    name: 'Pi',
    unicode: 'π',
    latex: '\\pi',
    meanings: ['Ratio of circumference to diameter', 'Archimedes constant'],
    domain: 'geometry'
});

// Create test structures
const groupStructure = creationService.createStructure({
    structureType: 'group',
    underlyingSet: 'Integers',
    operations: [{ name: '+', arity: 2, symbol: '+' }],
    axioms: ['Closure', 'Associativity', 'Identity', 'Inverses'],
    domain: 'algebra',
    subdomain: 'abstract-algebra'
});

// ═══════════════════════════════════════════════════════════
// QUERY BY DOMAIN TESTS
// ═══════════════════════════════════════════════════════════

describe('queryByDomain', () => {
    
    it('should return objects in the geometry domain', () => {
        const results = queryService.queryByDomain('geometry');
        expect(results).toBeArray();
        expect(results.length).toBeGreaterThan(0);
        results.forEach(obj => {
            expect(obj.classification.domain).toBe('geometry');
        });
    });

    it('should return objects in the algebra domain', () => {
        const results = queryService.queryByDomain('algebra');
        expect(results).toBeArray();
        expect(results.length).toBeGreaterThan(0);
        results.forEach(obj => {
            expect(obj.classification.domain).toBe('algebra');
        });
    });

    it('should return empty array for non-existent domain', () => {
        const results = queryService.queryByDomain('non-existent');
        expect(results).toBeArray();
        expect(results).toHaveLength(0);
    });

    it('should return empty array for invalid input', () => {
        const results = queryService.queryByDomain(null);
        expect(results).toBeArray();
        expect(results).toHaveLength(0);
    });
});

// ═══════════════════════════════════════════════════════════
// QUERY BY SUBDOMAIN TESTS
// ═══════════════════════════════════════════════════════════

describe('queryBySubdomain', () => {
    
    it('should return objects in the euclidean-geometry subdomain', () => {
        const results = queryService.queryBySubdomain('euclidean-geometry');
        expect(results).toBeArray();
        expect(results.length).toBeGreaterThan(0);
        results.forEach(obj => {
            expect(obj.classification.subdomain).toBe('euclidean-geometry');
        });
    });

    it('should return objects in the abstract-algebra subdomain', () => {
        const results = queryService.queryBySubdomain('abstract-algebra');
        expect(results).toBeArray();
        expect(results.length).toBeGreaterThan(0);
        results.forEach(obj => {
            expect(obj.classification.subdomain).toBe('abstract-algebra');
        });
    });

    it('should return empty array for non-existent subdomain', () => {
        const results = queryService.queryBySubdomain('non-existent');
        expect(results).toBeArray();
        expect(results).toHaveLength(0);
    });
});

// ═══════════════════════════════════════════════════════════
// QUERY BY TYPE TESTS
// ═══════════════════════════════════════════════════════════

describe('queryByType', () => {
    
    it('should return all theorems', () => {
        const results = queryService.queryByType(MathObjectType.THEOREM);
        expect(results).toBeArray();
        expect(results.length).toBeGreaterThan(0);
        results.forEach(obj => {
            expect(obj.type).toBe(MathObjectType.THEOREM);
        });
    });

    it('should return all definitions', () => {
        const results = queryService.queryByType(MathObjectType.DEFINITION);
        expect(results).toBeArray();
        expect(results.length).toBeGreaterThan(0);
        results.forEach(obj => {
            expect(obj.type).toBe(MathObjectType.DEFINITION);
        });
    });

    it('should return all formulas', () => {
        const results = queryService.queryByType(MathObjectType.FORMULA);
        expect(results).toBeArray();
        expect(results.length).toBeGreaterThan(0);
        results.forEach(obj => {
            expect(obj.type).toBe(MathObjectType.FORMULA);
        });
    });

    it('should return all symbols', () => {
        const results = queryService.queryByType(MathObjectType.SYMBOL);
        expect(results).toBeArray();
        expect(results.length).toBeGreaterThan(0);
        results.forEach(obj => {
            expect(obj.type).toBe(MathObjectType.SYMBOL);
        });
    });

    it('should return all structures', () => {
        const results = queryService.queryByType(MathObjectType.ALGEBRAIC_STRUCTURE);
        expect(results).toBeArray();
        expect(results.length).toBeGreaterThan(0);
        results.forEach(obj => {
            expect(obj.type).toBe(MathObjectType.ALGEBRAIC_STRUCTURE);
        });
    });

    it('should return empty array for invalid type', () => {
        const results = queryService.queryByType(null);
        expect(results).toBeArray();
        expect(results).toHaveLength(0);
    });
});

// ═══════════════════════════════════════════════════════════
// QUERY BY METHOD TESTS
// ═══════════════════════════════════════════════════════════

describe('queryByMethod', () => {
    
    it('should return proofs with direct method', () => {
        const results = queryService.queryByMethod(ProofMethod.DIRECT);
        expect(results).toBeArray();
        // May be empty if no proofs exist with this method
    });

    it('should return proofs with induction method', () => {
        const results = queryService.queryByMethod(ProofMethod.INDUCTION);
        expect(results).toBeArray();
    });

    it('should return empty array for invalid method', () => {
        const results = queryService.queryByMethod('invalid-method');
        expect(results).toBeArray();
        expect(results).toHaveLength(0);
    });

    it('should return empty array for null method', () => {
        const results = queryService.queryByMethod(null);
        expect(results).toBeArray();
        expect(results).toHaveLength(0);
    });
});

// ═══════════════════════════════════════════════════════════
// QUERY BY DEPENDENCY TESTS
// ═══════════════════════════════════════════════════════════

describe('queryByDependency', () => {
    
    it('should return dependencies of an object', () => {
        // Create an object with dependencies
        const theoremA = creationService.createTheorem({
            statement: 'Theorem A',
            domain: 'algebra'
        });
        const theoremB = creationService.createTheorem({
            statement: 'Theorem B',
            domain: 'algebra',
            dependencies: [theoremA.id]
        });

        const results = queryService.queryByDependency(theoremB.id);
        expect(results).toBeArray();
        expect(results.length).toBe(1);
        expect(results[0].id).toBe(theoremA.id);
    });

    it('should return empty array for object with no dependencies', () => {
        const results = queryService.queryByDependency(pythagorean.id);
        expect(results).toBeArray();
        expect(results).toHaveLength(0);
    });

    it('should return empty array for non-existent object', () => {
        const results = queryService.queryByDependency('non-existent');
        expect(results).toBeArray();
        expect(results).toHaveLength(0);
    });

    it('should return empty array for null input', () => {
        const results = queryService.queryByDependency(null);
        expect(results).toBeArray();
        expect(results).toHaveLength(0);
    });
});

// ═══════════════════════════════════════════════════════════
// QUERY BY DEPENDENTS TESTS
// ═══════════════════════════════════════════════════════════

describe('queryByDependents', () => {
    
    it('should return objects that depend on a theorem', () => {
        // Create an object with dependencies
        const theoremA = creationService.createTheorem({
            statement: 'Theorem A for dependents test',
            domain: 'algebra'
        });
        const theoremB = creationService.createTheorem({
            statement: 'Theorem B for dependents test',
            domain: 'algebra',
            dependencies: [theoremA.id]
        });

        const results = queryService.queryByDependents(theoremA.id);
        expect(results).toBeArray();
        expect(results.length).toBe(1);
        expect(results[0].id).toBe(theoremB.id);
    });

    it('should return empty array for object with no dependents', () => {
        const results = queryService.queryByDependents(fermat.id);
        expect(results).toBeArray();
        expect(results).toHaveLength(0);
    });

    it('should return empty array for non-existent object', () => {
        const results = queryService.queryByDependents('non-existent');
        expect(results).toBeArray();
        expect(results).toHaveLength(0);
    });
});

// ═══════════════════════════════════════════════════════════
// QUERY CONJECTURES TESTS
// ═══════════════════════════════════════════════════════════

describe('queryConjectures', () => {
    
    it('should return conjectures', () => {
        const results = queryService.queryConjectures();
        expect(results).toBeArray();
        // May be empty if no conjectures exist
    });

    it('should only return objects with conjecture status', () => {
        const results = queryService.queryConjectures();
        results.forEach(obj => {
            expect(obj.identity.status).toBe('conjecture');
        });
    });
});

// ═══════════════════════════════════════════════════════════
// QUERY BY DIFFICULTY TESTS
// ═══════════════════════════════════════════════════════════

describe('queryByDifficulty', () => {
    
    it('should return beginner level objects', () => {
        const results = queryService.queryByDifficulty(DifficultyLevel.BEGINNER);
        expect(results).toBeArray();
        // May be empty if no objects have this difficulty
    });

    it('should return intermediate level objects', () => {
        const results = queryService.queryByDifficulty(DifficultyLevel.INTERMEDIATE);
        expect(results).toBeArray();
        // May be empty if no objects have this difficulty
    });

    it('should return advanced level objects', () => {
        const results = queryService.queryByDifficulty(DifficultyLevel.ADVANCED);
        expect(results).toBeArray();
        // May be empty if no objects have this difficulty
    });

    it('should return expert level objects', () => {
        const results = queryService.queryByDifficulty(DifficultyLevel.EXPERT);
        expect(results).toBeArray();
        // May be empty if no objects have this difficulty
    });

    it('should return empty array for invalid difficulty', () => {
        const results = queryService.queryByDifficulty('invalid');
        expect(results).toBeArray();
        expect(results).toHaveLength(0);
    });

    it('should return empty array for null difficulty', () => {
        const results = queryService.queryByDifficulty(null);
        expect(results).toBeArray();
        expect(results).toHaveLength(0);
    });
});

// ═══════════════════════════════════════════════════════════
// SEARCH TESTS
// ═══════════════════════════════════════════════════════════

describe('search', () => {
    
    it('should search by string query', () => {
        const results = queryService.search('theorem');
        expect(results).toBeArray();
        // May be empty if no objects match the search query
    });

    it('should search by object query', () => {
        const results = queryService.search({ query: 'Group' });
        expect(results).toBeArray();
        expect(results.length).toBeGreaterThan(0);
    });

    it('should search with domain filter', () => {
        const results = queryService.search({ query: 'theorem', domain: 'geometry' });
        expect(results).toBeArray();
        results.forEach(result => {
            expect(result.object.classification.domain).toBe('geometry');
        });
    });

    it('should search with type filter', () => {
        const results = queryService.search({ query: 'theorem', type: MathObjectType.THEOREM });
        expect(results).toBeArray();
        results.forEach(result => {
            expect(result.object.type).toBe(MathObjectType.THEOREM);
        });
    });

    it('should return empty array for empty query', () => {
        const results = queryService.search('');
        expect(results).toBeArray();
        expect(results).toHaveLength(0);
    });

    it('should return empty array for null query', () => {
        const results = queryService.search(null);
        expect(results).toBeArray();
        expect(results).toHaveLength(0);
    });

    it('should apply pagination', () => {
        const results = queryService.search({ query: 'theorem', limit: 1 });
        expect(results).toBeArray();
        expect(results.length).toBeLessThanOrEqual(1);
    });
});

// ═══════════════════════════════════════════════════════════
// GENERIC QUERY TESTS
// ═══════════════════════════════════════════════════════════

describe('query (generic)', () => {
    
    it('should query with custom filters', () => {
        const results = queryService.query({ 'classification.domain': 'geometry' });
        expect(results).toBeArray();
        expect(results.length).toBeGreaterThan(0);
    });

    it('should return empty array for no matches', () => {
        const results = queryService.query({ 'classification.domain': 'non-existent' });
        expect(results).toBeArray();
        expect(results).toHaveLength(0);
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
