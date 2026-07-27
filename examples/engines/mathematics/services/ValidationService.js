/* ═══════════════════════════════════════════════════════════════
   AEL Mathematics Engine — Validation Service v1.1
   
   Handles validation of mathematical objects against the specification.
   Fully integrated with Core Knowledge Object Runtime.
   
   Phase 6.3 — Validation Implementation
   ═══════════════════════════════════════════════════════════════ */

import { MathObjectType, MathStatus } from '../types/index.js';
import { MathErrorCode } from '../errors/index.js';

export class ValidationService {
    #runtime;
    #eventAdapter;
    #logger;

    constructor(runtime, eventAdapter, logger) {
        this.#runtime = runtime;
        this.#eventAdapter = eventAdapter;
        this.#logger = logger;
    }

    // ─── validateTheorem ─────────────────────────────────

    validateTheorem(id) {
        const object = this.#runtime.get(id);
        if (!object) {
            const result = this.#fail(MathErrorCode.THEOREM_NOT_FOUND, 'Theorem not found.');
            this.#eventAdapter.emitValidationFailed('theorem', { id, errors: result.errors });
            return result;
        }

        if (object.type !== MathObjectType.THEOREM) {
            const result = this.#fail(MathErrorCode.INVALID_TYPE, `Object ${id} is not a theorem.`);
            this.#eventAdapter.emitValidationFailed('theorem', { id, errors: result.errors });
            return result;
        }

        const errors = [];
        const warnings = [];

        // Statement validation
        if (!object.data.statement || typeof object.data.statement !== 'string' || object.data.statement.trim() === '') {
            errors.push({
                code: MathErrorCode.INVALID_THEOREM,
                field: 'statement',
                message: 'Theorem must have a non-empty statement.',
                severity: 'error'
            });
        }

        // Conditions validation
        if (object.data.conditions && !Array.isArray(object.data.conditions)) {
            errors.push({
                code: MathErrorCode.INVALID_THEOREM,
                field: 'conditions',
                message: 'Conditions must be an array.',
                severity: 'error'
            });
        }

        // Conclusions validation
        if (object.data.conclusions && !Array.isArray(object.data.conclusions)) {
            errors.push({
                code: MathErrorCode.INVALID_THEOREM,
                field: 'conclusions',
                message: 'Conclusions must be an array.',
                severity: 'error'
            });
        }

        // Proofs validation
        if (object.data.proofs && !Array.isArray(object.data.proofs)) {
            errors.push({
                code: MathErrorCode.INVALID_THEOREM,
                field: 'proofs',
                message: 'Proofs must be an array.',
                severity: 'error'
            });
        }

        // Status validation
        if (object.data.status === MathStatus.PUBLISHED || object.data.status === 'proven') {
            if (!object.data.proofs || object.data.proofs.length === 0) {
                errors.push({
                    code: MathErrorCode.INVALID_THEOREM,
                    field: 'proofs',
                    message: 'Proven theorems must have at least one proof.',
                    severity: 'error'
                });
            }
        }

        // Domain classification validation
        if (!object.classification?.domain) {
            warnings.push({
                code: MathErrorCode.INVALID_THEOREM,
                field: 'domain',
                message: 'Domain classification is recommended.',
                severity: 'warning'
            });
        }

        // Corollaries validation
        if (object.data.corollaries && !Array.isArray(object.data.corollaries)) {
            errors.push({
                code: MathErrorCode.INVALID_THEOREM,
                field: 'corollaries',
                message: 'Corollaries must be an array.',
                severity: 'error'
            });
        }

        // Dependencies validation
        if (object.data.dependencies && !Array.isArray(object.data.dependencies)) {
            errors.push({
                code: MathErrorCode.INVALID_THEOREM,
                field: 'dependencies',
                message: 'Dependencies must be an array.',
                severity: 'error'
            });
        }

        // Validate dependencies exist
        if (object.data.dependencies && Array.isArray(object.data.dependencies)) {
            for (const depId of object.data.dependencies) {
                if (!this.#runtime.get(depId)) {
                    errors.push({
                        code: MathErrorCode.MISSING_DEPENDENCY,
                        field: 'dependencies',
                        message: `Dependency ${depId} does not exist.`,
                        severity: 'error'
                    });
                }
            }
        }

        // Circular dependency check
        const circularChain = this.#detectCircular(id, new Set());
        if (circularChain.length > 0) {
            errors.push({
                code: MathErrorCode.CIRCULAR_DEPENDENCY,
                field: 'dependencies',
                message: `Circular dependency detected: ${circularChain.join(' → ')}`,
                severity: 'error'
            });
        }

        const result = {
            valid: errors.length === 0,
            errors,
            warnings,
            timestamp: Date.now()
        };

        if (result.valid) {
            this.#eventAdapter.emitValidated('theorem', { id, result });
        } else {
            this.#eventAdapter.emitValidationFailed('theorem', { id, errors });
        }

        this.#logger.debug('ValidationService', `Theorem ${id} validation: ${result.valid ? 'passed' : 'failed'}`);
        return result;
    }

    // ─── validateDefinition ──────────────────────────────

    validateDefinition(id) {
        const object = this.#runtime.get(id);
        if (!object) {
            const result = this.#fail(MathErrorCode.DEFINITION_NOT_FOUND, 'Definition not found.');
            this.#eventAdapter.emitValidationFailed('definition', { id, errors: result.errors });
            return result;
        }

        if (object.type !== MathObjectType.DEFINITION) {
            const result = this.#fail(MathErrorCode.INVALID_TYPE, `Object ${id} is not a definition.`);
            this.#eventAdapter.emitValidationFailed('definition', { id, errors: result.errors });
            return result;
        }

        const errors = [];
        const warnings = [];

        // Term validation
        if (!object.data.term || typeof object.data.term !== 'string' || object.data.term.trim() === '') {
            errors.push({
                code: MathErrorCode.INVALID_DEFINITION,
                field: 'term',
                message: 'Definition must have a non-empty term.',
                severity: 'error'
            });
        }

        // Statement validation
        if (!object.data.statement || typeof object.data.statement !== 'string' || object.data.statement.trim() === '') {
            errors.push({
                code: MathErrorCode.INVALID_DEFINITION,
                field: 'statement',
                message: 'Definition must have a non-empty statement.',
                severity: 'error'
            });
        }

        // Context validation
        if (!object.data.context) {
            warnings.push({
                code: MathErrorCode.INVALID_DEFINITION,
                field: 'context',
                message: 'Mathematical context is recommended.',
                severity: 'warning'
            });
        }

        // Examples validation
        if (object.data.examples && !Array.isArray(object.data.examples)) {
            errors.push({
                code: MathErrorCode.INVALID_DEFINITION,
                field: 'examples',
                message: 'Examples must be an array.',
                severity: 'error'
            });
        }

        // Non-examples validation
        if (object.data.nonExamples && !Array.isArray(object.data.nonExamples)) {
            errors.push({
                code: MathErrorCode.INVALID_DEFINITION,
                field: 'nonExamples',
                message: 'Non-examples must be an array.',
                severity: 'error'
            });
        }

        // Dependencies validation
        if (object.data.dependencies && !Array.isArray(object.data.dependencies)) {
            errors.push({
                code: MathErrorCode.INVALID_DEFINITION,
                field: 'dependencies',
                message: 'Dependencies must be an array.',
                severity: 'error'
            });
        }

        // Validate dependencies exist
        if (object.data.dependencies && Array.isArray(object.data.dependencies)) {
            for (const depId of object.data.dependencies) {
                if (!this.#runtime.get(depId)) {
                    errors.push({
                        code: MathErrorCode.MISSING_DEPENDENCY,
                        field: 'dependencies',
                        message: `Dependency ${depId} does not exist.`,
                        severity: 'error'
                    });
                }
            }
        }

        // Domain classification validation
        if (!object.classification?.domain) {
            warnings.push({
                code: MathErrorCode.INVALID_DEFINITION,
                field: 'domain',
                message: 'Domain classification is recommended.',
                severity: 'warning'
            });
        }

        const result = {
            valid: errors.length === 0,
            errors,
            warnings,
            timestamp: Date.now()
        };

        if (result.valid) {
            this.#eventAdapter.emitValidated('definition', { id, result });
        } else {
            this.#eventAdapter.emitValidationFailed('definition', { id, errors });
        }

        this.#logger.debug('ValidationService', `Definition ${id} validation: ${result.valid ? 'passed' : 'failed'}`);
        return result;
    }

    // ─── validateProof ───────────────────────────────────

    validateProof(proofId) {
        if (!proofId) {
            const result = this.#fail(MathErrorCode.INVALID_PROOF, 'Proof ID is required.');
            this.#eventAdapter.emitValidationFailed('proof', { id: null, errors: result.errors });
            return result;
        }

        const object = this.#runtime.get(proofId);
        if (!object) {
            const result = this.#fail(MathErrorCode.PROOF_NOT_FOUND, 'Proof not found.');
            this.#eventAdapter.emitValidationFailed('proof', { id: proofId, errors: result.errors });
            return result;
        }

        if (object.type !== MathObjectType.PROOF) {
            const result = this.#fail(MathErrorCode.INVALID_TYPE, `Object ${proofId} is not a proof.`);
            this.#eventAdapter.emitValidationFailed('proof', { id: proofId, errors: result.errors });
            return result;
        }

        const errors = [];
        const warnings = [];

        // Theorem reference validation
        if (!object.data.theoremId) {
            errors.push({
                code: MathErrorCode.INVALID_PROOF,
                field: 'theoremId',
                message: 'Proof must reference a theorem.',
                severity: 'error'
            });
        } else {
            const theorem = this.#runtime.get(object.data.theoremId);
            if (!theorem) {
                errors.push({
                    code: MathErrorCode.MISSING_DEPENDENCY,
                    field: 'theoremId',
                    message: `Referenced theorem ${object.data.theoremId} does not exist.`,
                    severity: 'error'
                });
            } else if (theorem.type !== MathObjectType.THEOREM) {
                errors.push({
                    code: MathErrorCode.INVALID_PROOF,
                    field: 'theoremId',
                    message: `Referenced object ${object.data.theoremId} is not a theorem.`,
                    severity: 'error'
                });
            }
        }

        // Method validation
        const validMethods = [
            'direct', 'contradiction', 'induction', 'strong-induction',
            'construction', 'non-constructive', 'contrapositive', 'exhaustion',
            'probabilistic', 'diagrammatic', 'algebraic', 'analytic',
            'combinatorial', 'category-theoretic', 'model-theoretic'
        ];

        if (!object.data.method) {
            errors.push({
                code: MathErrorCode.INVALID_PROOF,
                field: 'method',
                message: 'Proof must have a method.',
                severity: 'error'
            });
        } else if (!validMethods.includes(object.data.method)) {
            errors.push({
                code: MathErrorCode.INVALID_PROOF,
                field: 'method',
                message: `Invalid proof method: ${object.data.method}.`,
                severity: 'error'
            });
        }

        // Steps validation
        if (!object.data.steps || !Array.isArray(object.data.steps)) {
            errors.push({
                code: MathErrorCode.INVALID_PROOF,
                field: 'steps',
                message: 'Proof must have steps array.',
                severity: 'error'
            });
        } else if (object.data.steps.length === 0) {
            errors.push({
                code: MathErrorCode.INVALID_PROOF,
                field: 'steps',
                message: 'Proof must have at least one step.',
                severity: 'error'
            });
        } else {
            // Validate each step
            for (let i = 0; i < object.data.steps.length; i++) {
                const step = object.data.steps[i];
                if (!step.statement) {
                    errors.push({
                        code: MathErrorCode.INVALID_PROOF,
                        field: `steps[${i}].statement`,
                        message: `Step ${i + 1} must have a statement.`,
                        severity: 'error'
                    });
                }
                if (!step.justification) {
                    warnings.push({
                        code: MathErrorCode.INVALID_PROOF,
                        field: `steps[${i}].justification`,
                        message: `Step ${i + 1} should have a justification.`,
                        severity: 'warning'
                    });
                }
            }
        }

        // Assumptions validation
        if (object.data.assumptions && !Array.isArray(object.data.assumptions)) {
            errors.push({
                code: MathErrorCode.INVALID_PROOF,
                field: 'assumptions',
                message: 'Assumptions must be an array.',
                severity: 'error'
            });
        }

        // References validation
        if (object.data.references && !Array.isArray(object.data.references)) {
            errors.push({
                code: MathErrorCode.INVALID_PROOF,
                field: 'references',
                message: 'References must be an array.',
                severity: 'error'
            });
        }

        const result = {
            valid: errors.length === 0,
            errors,
            warnings,
            timestamp: Date.now()
        };

        if (result.valid) {
            this.#eventAdapter.emitValidated('proof', { id: proofId, result });
        } else {
            this.#eventAdapter.emitValidationFailed('proof', { id: proofId, errors });
        }

        this.#logger.debug('ValidationService', `Proof ${proofId} validation: ${result.valid ? 'passed' : 'failed'}`);
        return result;
    }

    // ─── validateDependencies ────────────────────────────

    validateDependencies(id) {
        const object = this.#runtime.get(id);
        if (!object) {
            return {
                valid: false,
                chain: null,
                missing: [],
                circular: false,
                circularChain: []
            };
        }

        const deps = object.data.dependencies || [];
        const missing = deps.filter(depId => !this.#runtime.get(depId));

        // Detect missing dependencies
        if (missing.length > 0) {
            for (const depId of missing) {
                this.#eventAdapter.emitDependencyDetected(id, depId);
            }
        }

        // Detect circular dependencies
        const circularChain = this.#detectCircular(id, new Set());
        if (circularChain.length > 0) {
            this.#eventAdapter.emitCircularDetected(circularChain);
        }

        // Build dependency chain
        const chain = this.#buildChain(id);

        const result = {
            valid: missing.length === 0 && circularChain.length === 0,
            chain,
            missing,
            circular: circularChain.length > 0,
            circularChain
        };

        this.#eventAdapter.emitValidated('dependencies', { id, result });
        this.#logger.debug('ValidationService', `Dependencies ${id} validation: ${result.valid ? 'passed' : 'failed'}`);

        return result;
    }

    // ─── validateFormula ─────────────────────────────────

    validateFormula(id) {
        const object = this.#runtime.get(id);
        if (!object) {
            const result = this.#fail(MathErrorCode.FORMULA_NOT_FOUND, 'Formula not found.');
            this.#eventAdapter.emitValidationFailed('formula', { id, errors: result.errors });
            return result;
        }

        if (object.type !== MathObjectType.FORMULA) {
            const result = this.#fail(MathErrorCode.INVALID_TYPE, `Object ${id} is not a formula.`);
            this.#eventAdapter.emitValidationFailed('formula', { id, errors: result.errors });
            return result;
        }

        const errors = [];
        const warnings = [];

        // Expression validation
        if (!object.data.expression || typeof object.data.expression !== 'string' || object.data.expression.trim() === '') {
            errors.push({
                code: MathErrorCode.INVALID_FORMULA,
                field: 'expression',
                message: 'Formula must have a non-empty expression.',
                severity: 'error'
            });
        }

        // Variables validation
        if (!object.data.variables || !Array.isArray(object.data.variables)) {
            errors.push({
                code: MathErrorCode.INVALID_FORMULA,
                field: 'variables',
                message: 'Formula must have a variables array.',
                severity: 'error'
            });
        } else if (object.data.variables.length === 0) {
            warnings.push({
                code: MathErrorCode.INVALID_FORMULA,
                field: 'variables',
                message: 'At least one variable is recommended.',
                severity: 'warning'
            });
        } else {
            // Validate each variable
            for (let i = 0; i < object.data.variables.length; i++) {
                const variable = object.data.variables[i];
                if (!variable.symbol) {
                    errors.push({
                        code: MathErrorCode.INVALID_FORMULA,
                        field: `variables[${i}].symbol`,
                        message: `Variable ${i + 1} must have a symbol.`,
                        severity: 'error'
                    });
                }
                if (!variable.name) {
                    warnings.push({
                        code: MathErrorCode.INVALID_FORMULA,
                        field: `variables[${i}].name`,
                        message: `Variable ${i + 1} should have a name.`,
                        severity: 'warning'
                    });
                }
            }
        }

        // Domain validation
        if (!object.classification?.domain) {
            warnings.push({
                code: MathErrorCode.INVALID_FORMULA,
                field: 'domain',
                message: 'Domain classification is recommended.',
                severity: 'warning'
            });
        }

        // Conditions validation
        if (object.data.conditions && !Array.isArray(object.data.conditions)) {
            errors.push({
                code: MathErrorCode.INVALID_FORMULA,
                field: 'conditions',
                message: 'Conditions must be an array.',
                severity: 'error'
            });
        }

        // Equivalent forms validation
        if (object.data.equivalentForms && !Array.isArray(object.data.equivalentForms)) {
            errors.push({
                code: MathErrorCode.INVALID_FORMULA,
                field: 'equivalentForms',
                message: 'Equivalent forms must be an array.',
                severity: 'error'
            });
        }

        // Units validation
        if (object.data.units && typeof object.data.units !== 'object') {
            errors.push({
                code: MathErrorCode.INVALID_FORMULA,
                field: 'units',
                message: 'Units must be an object.',
                severity: 'error'
            });
        }

        const result = {
            valid: errors.length === 0,
            errors,
            warnings,
            timestamp: Date.now()
        };

        if (result.valid) {
            this.#eventAdapter.emitValidated('formula', { id, result });
        } else {
            this.#eventAdapter.emitValidationFailed('formula', { id, errors });
        }

        this.#logger.debug('ValidationService', `Formula ${id} validation: ${result.valid ? 'passed' : 'failed'}`);
        return result;
    }

    // ─── Internal Helpers ────────────────────────────────

    #fail(code, message) {
        return {
            valid: false,
            errors: [{ code, message, severity: 'error' }],
            warnings: [],
            timestamp: Date.now()
        };
    }

    #detectCircular(id, visited) {
        const object = this.#runtime.get(id);
        if (!object) return [];

        const deps = object.data.dependencies || [];
        for (const depId of deps) {
            if (depId === id) return [id];
            if (visited.has(depId)) return [depId];

            visited.add(depId);
            const chain = this.#detectCircular(depId, new Set(visited));
            if (chain.length > 0) return [id, ...chain];
        }

        return [];
    }

    #buildChain(id) {
        const object = this.#runtime.get(id);
        if (!object) return null;

        const nodes = [];
        const edges = [];
        this.#traverseChain(id, 0, nodes, edges, new Set());

        const depth = nodes.reduce((max, node) => Math.max(max, node.level), 0);

        return {
            root: id,
            depth,
            nodes,
            edges
        };
    }

    #traverseChain(id, level, nodes, edges, visited) {
        if (visited.has(id)) return;
        visited.add(id);

        const object = this.#runtime.get(id);
        if (!object) return;

        nodes.push({
            id,
            level,
            type: object.type
        });

        const deps = object.data.dependencies || [];
        for (const depId of deps) {
            edges.push({
                from: id,
                to: depId,
                type: 'depends-on'
            });
            this.#traverseChain(depId, level + 1, nodes, edges, visited);
        }
    }
}
