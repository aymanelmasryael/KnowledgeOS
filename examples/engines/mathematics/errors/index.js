/* ═══════════════════════════════════════════════════════════════
   AEL Mathematics Engine — Error Types v1.0
   ═══════════════════════════════════════════════════════════════ */

export class MathEngineError extends Error {
    constructor(code, message, details = null) {
        super(message);
        this.name = 'MathEngineError';
        this.code = code;
        this.details = details;
        this.timestamp = Date.now();
    }
}

export const MathErrorCode = Object.freeze({
    INVALID_THEOREM: 'MATH_INVALID_THEOREM',
    INVALID_DEFINITION: 'MATH_INVALID_DEFINITION',
    INVALID_PROOF: 'MATH_INVALID_PROOF',
    INVALID_FORMULA: 'MATH_INVALID_FORMULA',
    INVALID_STRUCTURE: 'MATH_INVALID_STRUCTURE',
    INVALID_SYMBOL: 'MATH_INVALID_SYMBOL',
    THEOREM_NOT_FOUND: 'MATH_THEOREM_NOT_FOUND',
    DEFINITION_NOT_FOUND: 'MATH_DEFINITION_NOT_FOUND',
    PROOF_NOT_FOUND: 'MATH_PROOF_NOT_FOUND',
    FORMULA_NOT_FOUND: 'MATH_FORMULA_NOT_FOUND',
    SYMBOL_NOT_FOUND: 'MATH_SYMBOL_NOT_FOUND',
    OBJECT_NOT_FOUND: 'MATH_OBJECT_NOT_FOUND',
    INVALID_TYPE: 'MATH_INVALID_TYPE',
    INVALID_REQUEST: 'MATH_INVALID_REQUEST',
    CIRCULAR_DEPENDENCY: 'MATH_CIRCULAR_DEPENDENCY',
    MISSING_DEPENDENCY: 'MATH_MISSING_DEPENDENCY',
    DUPLICATE_TERM: 'MATH_DUPLICATE_TERM',
    DUPLICATE_SYMBOL: 'MATH_DUPLICATE_SYMBOL',
    UNPROVEN_THEOREM: 'MATH_UNPROVEN_THEOREM',
    ENGINE_NOT_INITIALIZED: 'MATH_ENGINE_NOT_INITIALIZED'
});
