/* ═══════════════════════════════════════════════════════════════
   AEL Mathematics Engine — Phase 6.6 Test Suite
   
   Tests all 6 Modification functions:
   - addProof
   - addRelation
   - removeRelation
   - updateStatus
   - addCorollary
   - addDependency
   ═══════════════════════════════════════════════════════════════ */

import { KnowledgeObjectRuntime } from '../../core/KnowledgeObjectRuntime.js';
import { CreationService } from './services/CreationService.js';
import { ModificationService } from './services/ModificationService.js';
import { EventAdapter } from './services/EventAdapter.js';
import { MathObjectType, MathStatus, RelationType, ProofMethod } from './types/index.js';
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
        toHaveLength(expected) {
            if (value.length !== expected) {
                throw new Error(`Expected length ${expected}, got ${value.length}`);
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
        toBeArray() {
            if (!Array.isArray(value)) {
                throw new Error(`Expected array, got ${typeof value}`);
            }
        },
        toHaveProperty(prop) {
            if (!(prop in value)) {
                throw new Error(`Expected object to have property '${prop}'`);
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
        toBeInstanceOf(cls) {
            if (!(value instanceof cls)) {
                throw new Error(`Expected instance of ${cls.name}, got ${typeof value}`);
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
const modificationService = new ModificationService(runtime, eventAdapter, logger);

runtime.init();

// ─── Test Data ───────────────────────────────────────────

// Create test theorems
const theoremA = creationService.createTheorem({
    statement: 'Theorem A for modification tests',
    domain: 'algebra',
    status: MathStatus.DRAFT
});

const theoremB = creationService.createTheorem({
    statement: 'Theorem B for modification tests',
    domain: 'algebra',
    status: MathStatus.DRAFT
});

const theoremC = creationService.createTheorem({
    statement: 'Theorem C for modification tests',
    domain: 'geometry',
    status: MathStatus.DRAFT
});

// Create test definitions
const definitionA = creationService.createDefinition({
    term: 'Definition A',
    statement: 'Definition for modification tests',
    domain: 'algebra'
});

// ═══════════════════════════════════════════════════════════
// ADD PROOF TESTS
// ═══════════════════════════════════════════════════════════

describe('addProof', () => {
    
    it('should add a proof to a theorem', () => {
        const proofData = {
            method: ProofMethod.DIRECT,
            steps: [
                { statement: 'Step 1', justification: 'Justification 1' },
                { statement: 'Step 2', justification: 'Justification 2' }
            ],
            author: 'Test Author',
            year: 2026
        };

        const proof = modificationService.addProof(theoremA.id, proofData);
        expect(proof).toBeTruthy();
        expect(proof).toHaveProperty('id');
        expect(proof.type).toBe(MathObjectType.PROOF);
        expect(proof.data.theoremId).toBe(theoremA.id);
        expect(proof.data.method).toBe(ProofMethod.DIRECT);
        expect(proof.data.steps).toHaveLength(2);
    });

    it('should emit proof:created event', () => {
        eventBus.events = [];
        const proofData = {
            method: ProofMethod.CONTRADICTION,
            steps: [{ statement: 'Assume negation', justification: 'Assumption' }]
        };

        modificationService.addProof(theoremB.id, proofData);
        const events = eventBus.getEvents('proof:created');
        expect(events.length).toBeGreaterThan(0);
    });

    it('should throw MathEngineError for non-existent theorem', () => {
        const proofData = {
            method: ProofMethod.DIRECT,
            steps: []
        };

        try {
            modificationService.addProof('non-existent', proofData);
            throw new Error('Should have thrown');
        } catch (e) {
            expect(e).toBeInstanceOf(MathEngineError);
            expect(e.code).toBe(MathErrorCode.THEOREM_NOT_FOUND);
        }
    });

    it('should throw MathEngineError for invalid proof method', () => {
        const proofData = {
            method: 'invalid-method',
            steps: []
        };

        try {
            modificationService.addProof(theoremA.id, proofData);
            throw new Error('Should have thrown');
        } catch (e) {
            expect(e).toBeInstanceOf(MathEngineError);
            expect(e.code).toBe(MathErrorCode.INVALID_PROOF);
        }
    });

    it('should throw MathEngineError for missing proof data', () => {
        try {
            modificationService.addProof(theoremA.id, null);
            throw new Error('Should have thrown');
        } catch (e) {
            expect(e).toBeInstanceOf(MathEngineError);
        }
    });
});

// ═══════════════════════════════════════════════════════════
// ADD RELATION TESTS
// ═══════════════════════════════════════════════════════════

describe('addRelation', () => {
    
    it('should add a relation between two objects', () => {
        const relation = modificationService.addRelation(
            theoremA.id,
            theoremB.id,
            RelationType.DEPENDS_ON
        );

        expect(relation).toBeTruthy();
        expect(relation).toHaveProperty('id');
        expect(relation.sourceId).toBe(theoremA.id);
        expect(relation.targetId).toBe(theoremB.id);
        expect(relation.type).toBe(RelationType.DEPENDS_ON);
    });

    it('should emit relation:added event', () => {
        eventBus.events = [];
        modificationService.addRelation(
            theoremB.id,
            theoremC.id,
            RelationType.GENERALIZES
        );
        const events = eventBus.getEvents('relation:added');
        expect(events.length).toBeGreaterThan(0);
    });

    it('should throw MathEngineError for invalid relation type', () => {
        try {
            modificationService.addRelation(theoremA.id, theoremB.id, 'invalid-type');
            throw new Error('Should have thrown');
        } catch (e) {
            expect(e).toBeInstanceOf(MathEngineError);
            expect(e.code).toBe(MathErrorCode.INVALID_REQUEST);
        }
    });

    it('should throw MathEngineError for non-existent source', () => {
        try {
            modificationService.addRelation('non-existent', theoremB.id, RelationType.DEPENDS_ON);
            throw new Error('Should have thrown');
        } catch (e) {
            expect(e).toBeInstanceOf(MathEngineError);
            expect(e.code).toBe(MathErrorCode.OBJECT_NOT_FOUND);
        }
    });

    it('should throw MathEngineError for non-existent target', () => {
        try {
            modificationService.addRelation(theoremA.id, 'non-existent', RelationType.DEPENDS_ON);
            throw new Error('Should have thrown');
        } catch (e) {
            expect(e).toBeInstanceOf(MathEngineError);
            expect(e.code).toBe(MathErrorCode.OBJECT_NOT_FOUND);
        }
    });

    it('should not add duplicate relation', () => {
        const relation1 = modificationService.addRelation(
            theoremA.id,
            theoremC.id,
            RelationType.DEPENDS_ON
        );
        const relation2 = modificationService.addRelation(
            theoremA.id,
            theoremC.id,
            RelationType.DEPENDS_ON
        );
        expect(relation1.id).toBe(relation2.id);
    });
});

// ═══════════════════════════════════════════════════════════
// REMOVE RELATION TESTS
// ═══════════════════════════════════════════════════════════

describe('removeRelation', () => {
    
    it('should remove a relation', () => {
        // First add a relation
        const relation = modificationService.addRelation(
            theoremA.id,
            theoremB.id,
            RelationType.EQUIVALENT_TO
        );

        const result = modificationService.removeRelation(relation.id);
        expect(result).toBe(true);
    });

    it('should emit relation:removed event', () => {
        eventBus.events = [];
        const relation = modificationService.addRelation(
            theoremB.id,
            theoremC.id,
            RelationType.PROVED_BY
        );
        modificationService.removeRelation(relation.id);
        const events = eventBus.getEvents('relation:removed');
        expect(events.length).toBeGreaterThan(0);
    });

    it('should return false for non-existent relation', () => {
        const result = modificationService.removeRelation('non-existent');
        expect(result).toBe(false);
    });

    it('should throw MathEngineError for null relation ID', () => {
        try {
            modificationService.removeRelation(null);
            throw new Error('Should have thrown');
        } catch (e) {
            expect(e).toBeInstanceOf(MathEngineError);
        }
    });
});

// ═══════════════════════════════════════════════════════════
// UPDATE STATUS TESTS
// ═══════════════════════════════════════════════════════════

describe('updateStatus', () => {
    
    it('should update object status', () => {
        const updated = modificationService.updateStatus(theoremA.id, MathStatus.REVIEW);
        expect(updated).toBeTruthy();
        expect(updated.identity.status).toBe(MathStatus.REVIEW);
    });

    it('should emit status:changed event', () => {
        eventBus.events = [];
        modificationService.updateStatus(theoremA.id, MathStatus.VERIFIED);
        const events = eventBus.getEvents('status:changed');
        expect(events.length).toBeGreaterThan(0);
    });

    it('should throw MathEngineError for invalid status', () => {
        try {
            modificationService.updateStatus(theoremA.id, 'invalid-status');
            throw new Error('Should have thrown');
        } catch (e) {
            expect(e).toBeInstanceOf(MathEngineError);
            expect(e.code).toBe(MathErrorCode.INVALID_REQUEST);
        }
    });

    it('should throw MathEngineError for non-existent object', () => {
        try {
            modificationService.updateStatus('non-existent', MathStatus.DRAFT);
            throw new Error('Should have thrown');
        } catch (e) {
            expect(e).toBeInstanceOf(MathEngineError);
            expect(e.code).toBe(MathErrorCode.OBJECT_NOT_FOUND);
        }
    });

    it('should allow valid status transitions (DRAFT→REVIEW)', () => {
        // theoremC is still DRAFT from test data
        const updated = modificationService.updateStatus(theoremC.id, MathStatus.REVIEW);
        expect(updated.identity.status).toBe(MathStatus.REVIEW);
    });

    it('should allow valid status transitions (REVIEW→VERIFIED→PUBLISHED)', () => {
        const updated1 = modificationService.updateStatus(theoremC.id, MathStatus.VERIFIED);
        expect(updated1.identity.status).toBe(MathStatus.VERIFIED);
        const updated2 = modificationService.updateStatus(theoremC.id, MathStatus.PUBLISHED);
        expect(updated2.identity.status).toBe(MathStatus.PUBLISHED);
    });

    it('should reject invalid transition (VERIFIED→DRAFT)', () => {
        // theoremA is VERIFIED from earlier test
        try {
            modificationService.updateStatus(theoremA.id, MathStatus.DRAFT);
            throw new Error('Should have thrown');
        } catch (e) {
            expect(e).toBeInstanceOf(MathEngineError);
        }
    });
});

// ═══════════════════════════════════════════════════════════
// ADD COROLLARY TESTS
// ═══════════════════════════════════════════════════════════

describe('addCorollary', () => {
    
    it('should add a corollary to a theorem', () => {
        modificationService.addCorollary(theoremA.id, theoremB.id);
        const theorem = runtime.get(theoremA.id);
        expect(theorem.data.corollaries).toContain(theoremB.id);
    });

    it('should emit corollary:found event', () => {
        eventBus.events = [];
        modificationService.addCorollary(theoremB.id, theoremC.id);
        const events = eventBus.getEvents('corollary:found');
        expect(events.length).toBeGreaterThan(0);
    });

    it('should throw MathEngineError for non-existent theorem', () => {
        try {
            modificationService.addCorollary('non-existent', theoremB.id);
            throw new Error('Should have thrown');
        } catch (e) {
            expect(e).toBeInstanceOf(MathEngineError);
            expect(e.code).toBe(MathErrorCode.THEOREM_NOT_FOUND);
        }
    });

    it('should throw MathEngineError for non-existent corollary', () => {
        try {
            modificationService.addCorollary(theoremA.id, 'non-existent');
            throw new Error('Should have thrown');
        } catch (e) {
            expect(e).toBeInstanceOf(MathEngineError);
            expect(e.code).toBe(MathErrorCode.OBJECT_NOT_FOUND);
        }
    });

    it('should not add duplicate corollary', () => {
        modificationService.addCorollary(theoremA.id, theoremB.id);
        const theorem = runtime.get(theoremA.id);
        const count = theorem.data.corollaries.filter(id => id === theoremB.id).length;
        expect(count).toBe(1);
    });
});

// ═══════════════════════════════════════════════════════════
// ADD DEPENDENCY TESTS
// ═══════════════════════════════════════════════════════════

describe('addDependency', () => {
    
    it('should add a dependency', () => {
        modificationService.addDependency(theoremA.id, definitionA.id);
        const theorem = runtime.get(theoremA.id);
        expect(theorem.data.dependencies).toContain(definitionA.id);
    });

    it('should emit dependency:detected event', () => {
        eventBus.events = [];
        modificationService.addDependency(theoremB.id, theoremC.id);
        const events = eventBus.getEvents('dependency:detected');
        expect(events.length).toBeGreaterThan(0);
    });

    it('should throw MathEngineError for non-existent object', () => {
        try {
            modificationService.addDependency('non-existent', theoremB.id);
            throw new Error('Should have thrown');
        } catch (e) {
            expect(e).toBeInstanceOf(MathEngineError);
            expect(e.code).toBe(MathErrorCode.OBJECT_NOT_FOUND);
        }
    });

    it('should throw MathEngineError for non-existent dependency', () => {
        try {
            modificationService.addDependency(theoremA.id, 'non-existent');
            throw new Error('Should have thrown');
        } catch (e) {
            expect(e).toBeInstanceOf(MathEngineError);
            expect(e.code).toBe(MathErrorCode.MISSING_DEPENDENCY);
        }
    });

    it('should throw MathEngineError for self-dependency', () => {
        try {
            modificationService.addDependency(theoremA.id, theoremA.id);
            throw new Error('Should have thrown');
        } catch (e) {
            expect(e).toBeInstanceOf(MathEngineError);
            expect(e.code).toBe(MathErrorCode.CIRCULAR_DEPENDENCY);
        }
    });

    it('should detect circular dependency', () => {
        // Create fresh theorems for circular test
        const theoremX = creationService.createTheorem({
            statement: 'Theorem X',
            domain: 'algebra'
        });
        const theoremY = creationService.createTheorem({
            statement: 'Theorem Y',
            domain: 'algebra'
        });

        // Add dependency X → Y
        modificationService.addDependency(theoremX.id, theoremY.id);

        // Try to add dependency Y → X (would create cycle)
        try {
            modificationService.addDependency(theoremY.id, theoremX.id);
            throw new Error('Should have thrown');
        } catch (e) {
            expect(e).toBeInstanceOf(MathEngineError);
            expect(e.code).toBe(MathErrorCode.CIRCULAR_DEPENDENCY);
        }
    });

    it('should not add duplicate dependency', () => {
        modificationService.addDependency(theoremA.id, theoremC.id);
        const theorem = runtime.get(theoremA.id);
        const count = theorem.data.dependencies.filter(id => id === theoremC.id).length;
        expect(count).toBe(1);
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
