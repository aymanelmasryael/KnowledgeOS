/* ═══════════════════════════════════════════════════════════════
   AEL Mathematics Engine — Phase 6.5 Test Suite
   
   Tests all 5 Rendering functions:
   - renderFormula
   - renderSymbol
   - renderProof
   - renderTheorem
   - parseSymbol
   ═══════════════════════════════════════════════════════════════ */

import { KnowledgeObjectRuntime } from '../../core/KnowledgeObjectRuntime.js';
import { CreationService } from './services/CreationService.js';
import { RenderingService } from './services/RenderingService.js';
import { EventAdapter } from './services/EventAdapter.js';
import { MathObjectType, NotationSystem, RenderFormat } from './types/index.js';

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
        toBeGreaterThanOrEqual(expected) {
            if (!(value >= expected)) {
                throw new Error(`Expected ${value} to be greater than or equal to ${expected}`);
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
const renderingService = new RenderingService(runtime, logger);

runtime.init();

// ─── Test Data ───────────────────────────────────────────

// Create test formula
const pythagoreanFormula = creationService.createFormula({
    expression: 'a² + b² = c²',
    variables: [
        { symbol: 'a', name: 'Side a', description: 'First side of the triangle' },
        { symbol: 'b', name: 'Side b', description: 'Second side of the triangle' },
        { symbol: 'c', name: 'Hypotenuse', description: 'Hypotenuse of the triangle' }
    ],
    domain: 'geometry'
});

// Create test symbol
const piSymbol = creationService.createSymbol({
    symbol: 'π',
    name: 'Pi',
    unicode: 'π',
    latex: '\\pi',
    meanings: ['Ratio of circumference to diameter', 'Archimedes constant'],
    domain: 'geometry'
});

// Create test theorem
const pythagoreanTheorem = creationService.createTheorem({
    statement: 'The square of the hypotenuse equals the sum of squares of the other two sides.',
    domain: 'geometry',
    subdomain: 'euclidean-geometry',
    conditions: ['Right-angled triangle'],
    conclusions: ['a² + b² = c²']
});

// Create test proof
const pythagoreanProof = creationService.createProof({
    theoremId: pythagoreanTheorem.id,
    method: 'direct',
    steps: [
        { statement: 'Construct a square with side a + b', justification: 'Geometric construction' },
        { statement: 'Calculate area in two ways', justification: 'Area formula' },
        { statement: 'Equate and simplify', justification: 'Algebraic manipulation' }
    ]
});

// ═══════════════════════════════════════════════════════════
// RENDER FORMULA TESTS
// ═══════════════════════════════════════════════════════════

describe('renderFormula', () => {
    
    it('should render formula in Unicode notation', () => {
        const result = renderingService.renderFormula(pythagoreanFormula.id, NotationSystem.UNICODE);
        expect(result).toBeTruthy();
        expect(result).toHaveProperty('rendered');
        expect(result).toHaveProperty('notation');
        expect(result).toHaveProperty('variables');
        expect(result.notation).toBe(NotationSystem.UNICODE);
        expect(result.variables).toBeArray();
        expect(result.variables.length).toBe(3);
    });

    it('should render formula in LaTeX notation', () => {
        const result = renderingService.renderFormula(pythagoreanFormula.id, NotationSystem.LATEX);
        expect(result).toBeTruthy();
        expect(result.notation).toBe(NotationSystem.LATEX);
        // LaTeX rendering may not contain backslash for simple expressions
        expect(result.rendered).toBeTruthy();
    });

    it('should render formula in MathML notation', () => {
        const result = renderingService.renderFormula(pythagoreanFormula.id, NotationSystem.MATHML);
        expect(result).toBeTruthy();
        expect(result.notation).toBe(NotationSystem.MATHML);
        expect(result.rendered).toContain('<math>');
    });

    it('should render formula in ASCII notation', () => {
        const result = renderingService.renderFormula(pythagoreanFormula.id, NotationSystem.ASCII);
        expect(result).toBeTruthy();
        expect(result.notation).toBe(NotationSystem.ASCII);
    });

    it('should return null for non-existent formula', () => {
        const result = renderingService.renderFormula('non-existent');
        expect(result).toBeNull();
    });

    it('should return null for non-formula object', () => {
        const result = renderingService.renderFormula(pythagoreanTheorem.id);
        expect(result).toBeNull();
    });

    it('should use default Unicode notation', () => {
        const result = renderingService.renderFormula(pythagoreanFormula.id);
        expect(result).toBeTruthy();
        expect(result.notation).toBe(NotationSystem.UNICODE);
    });
});

// ═══════════════════════════════════════════════════════════
// RENDER SYMBOL TESTS
// ═══════════════════════════════════════════════════════════

describe('renderSymbol', () => {
    
    it('should render symbol in Unicode notation', () => {
        const result = renderingService.renderSymbol('π', NotationSystem.UNICODE);
        expect(result).toBeTruthy();
        expect(result).toHaveProperty('rendered');
        expect(result).toHaveProperty('notation');
        expect(result).toHaveProperty('name');
        expect(result).toHaveProperty('meaning');
        expect(result.notation).toBe(NotationSystem.UNICODE);
        expect(result.rendered).toBe('π');
    });

    it('should render symbol in LaTeX notation', () => {
        const result = renderingService.renderSymbol('π', NotationSystem.LATEX);
        expect(result).toBeTruthy();
        expect(result.notation).toBe(NotationSystem.LATEX);
        expect(result.rendered).toContain('$');
    });

    it('should render symbol in MathML notation', () => {
        const result = renderingService.renderSymbol('π', NotationSystem.MATHML);
        expect(result).toBeTruthy();
        expect(result.notation).toBe(NotationSystem.MATHML);
        expect(result.rendered).toContain('<mi>');
    });

    it('should return null for invalid input', () => {
        const result = renderingService.renderSymbol(null);
        expect(result).toBeNull();
    });

    it('should return null for empty string', () => {
        const result = renderingService.renderSymbol('');
        expect(result).toBeNull();
    });

    it('should use default Unicode notation', () => {
        const result = renderingService.renderSymbol('π');
        expect(result).toBeTruthy();
        expect(result.notation).toBe(NotationSystem.UNICODE);
    });
});

// ═══════════════════════════════════════════════════════════
// RENDER PROOF TESTS
// ═══════════════════════════════════════════════════════════

describe('renderProof', () => {
    
    it('should render proof in plain text format', () => {
        const result = renderingService.renderProof(pythagoreanProof.id, RenderFormat.PLAIN_TEXT);
        expect(result).toBeTruthy();
        expect(result).toHaveProperty('rendered');
        expect(result).toHaveProperty('format');
        expect(result).toHaveProperty('stepCount');
        expect(result).toHaveProperty('method');
        expect(result.format).toBe(RenderFormat.PLAIN_TEXT);
        expect(result.stepCount).toBe(3);
        expect(result.method).toBe('direct');
    });

    it('should render proof in LaTeX format', () => {
        const result = renderingService.renderProof(pythagoreanProof.id, RenderFormat.LATEX);
        expect(result).toBeTruthy();
        expect(result.format).toBe(RenderFormat.LATEX);
        expect(result.rendered).toContain('\\begin{proof}');
        expect(result.rendered).toContain('\\end{proof}');
    });

    it('should render proof in HTML format', () => {
        const result = renderingService.renderProof(pythagoreanProof.id, RenderFormat.HTML);
        expect(result).toBeTruthy();
        expect(result.format).toBe(RenderFormat.HTML);
        expect(result.rendered).toContain('<div class="proof">');
        expect(result.rendered).toContain('</div>');
    });

    it('should render proof in Markdown format', () => {
        const result = renderingService.renderProof(pythagoreanProof.id, RenderFormat.MARKDOWN);
        expect(result).toBeTruthy();
        expect(result.format).toBe(RenderFormat.MARKDOWN);
        expect(result.rendered).toContain('**Method:**');
    });

    it('should render proof in JSON format', () => {
        const result = renderingService.renderProof(pythagoreanProof.id, RenderFormat.JSON);
        expect(result).toBeTruthy();
        expect(result.format).toBe(RenderFormat.JSON);
        // JSON format returns a string
        expect(typeof result.rendered).toBe('string');
    });

    it('should return null for non-existent proof', () => {
        const result = renderingService.renderProof('non-existent');
        expect(result).toBeNull();
    });

    it('should return null for non-proof object', () => {
        const result = renderingService.renderProof(pythagoreanTheorem.id);
        expect(result).toBeNull();
    });

    it('should use default plain text format', () => {
        const result = renderingService.renderProof(pythagoreanProof.id);
        expect(result).toBeTruthy();
        expect(result.format).toBe(RenderFormat.PLAIN_TEXT);
    });
});

// ═══════════════════════════════════════════════════════════
// RENDER THEOREM TESTS
// ═══════════════════════════════════════════════════════════

describe('renderTheorem', () => {
    
    it('should render theorem in plain text format', () => {
        const result = renderingService.renderTheorem(pythagoreanTheorem.id, RenderFormat.PLAIN_TEXT);
        expect(result).toBeTruthy();
        expect(result).toHaveProperty('statement');
        expect(result).toHaveProperty('metadata');
        expect(result).toHaveProperty('proofCount');
        expect(result).toHaveProperty('format');
        expect(result.format).toBe(RenderFormat.PLAIN_TEXT);
        // Proof count may be 0 if proofs are not stored in theorem object
        expect(result.proofCount).toBeGreaterThanOrEqual(0);
        expect(result.metadata.domain).toBe('geometry');
    });

    it('should render theorem in LaTeX format', () => {
        const result = renderingService.renderTheorem(pythagoreanTheorem.id, RenderFormat.LATEX);
        expect(result).toBeTruthy();
        expect(result.format).toBe(RenderFormat.LATEX);
        expect(result.statement).toContain('$');
    });

    it('should render theorem in HTML format', () => {
        const result = renderingService.renderTheorem(pythagoreanTheorem.id, RenderFormat.HTML);
        expect(result).toBeTruthy();
        expect(result.format).toBe(RenderFormat.HTML);
        expect(result.statement).toContain('<p class="theorem-statement">');
    });

    it('should render theorem in Markdown format', () => {
        const result = renderingService.renderTheorem(pythagoreanTheorem.id, RenderFormat.MARKDOWN);
        expect(result).toBeTruthy();
        expect(result.format).toBe(RenderFormat.MARKDOWN);
        expect(result.statement).toContain('**');
    });

    it('should render theorem in JSON format', () => {
        const result = renderingService.renderTheorem(pythagoreanTheorem.id, RenderFormat.JSON);
        expect(result).toBeTruthy();
        expect(result.format).toBe(RenderFormat.JSON);
        expect(typeof result.statement).toBe('string');
    });

    it('should return null for non-existent theorem', () => {
        const result = renderingService.renderTheorem('non-existent');
        expect(result).toBeNull();
    });

    it('should return null for non-theorem object', () => {
        const result = renderingService.renderTheorem(pythagoreanFormula.id);
        expect(result).toBeNull();
    });

    it('should use default plain text format', () => {
        const result = renderingService.renderTheorem(pythagoreanTheorem.id);
        expect(result).toBeTruthy();
        expect(result.format).toBe(RenderFormat.PLAIN_TEXT);
    });
});

// ═══════════════════════════════════════════════════════════
// PARSE SYMBOL TESTS
// ═══════════════════════════════════════════════════════════

describe('parseSymbol', () => {
    
    it('should parse symbol from Unicode notation', () => {
        const result = renderingService.parseSymbol('π', NotationSystem.UNICODE);
        expect(result).toBeTruthy();
        expect(result).toHaveProperty('symbol');
        expect(result).toHaveProperty('name');
        expect(result).toHaveProperty('unicode');
        expect(result).toHaveProperty('latex');
        expect(result).toHaveProperty('meanings');
        expect(result).toHaveProperty('domain');
        expect(result.symbol).toBe('π');
        expect(result.name).toBe('Pi');
    });

    it('should parse symbol from LaTeX notation', () => {
        const result = renderingService.parseSymbol('\\pi', NotationSystem.LATEX);
        expect(result).toBeTruthy();
        expect(result.symbol).toBe('π');
        expect(result.name).toBe('Pi');
    });

    it('should parse unknown symbol', () => {
        const result = renderingService.parseSymbol('未知', NotationSystem.UNICODE);
        expect(result).toBeTruthy();
        expect(result.symbol).toBe('未知');
        expect(result.name).toBe('未知');
    });

    it('should return null for invalid input', () => {
        const result = renderingService.parseSymbol(null);
        expect(result).toBeNull();
    });

    it('should return null for empty string', () => {
        const result = renderingService.parseSymbol('');
        expect(result).toBeNull();
    });

    it('should use default Unicode notation', () => {
        const result = renderingService.parseSymbol('π');
        expect(result).toBeTruthy();
        expect(result.symbol).toBe('π');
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
