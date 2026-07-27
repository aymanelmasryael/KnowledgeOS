/* ═══════════════════════════════════════════════════════════════
   AEL Mathematics Engine — Type Definitions v1.0
   
   This file defines all enumerations and type constants
   used by the Mathematics Engine.
   ═══════════════════════════════════════════════════════════════ */

export const MathObjectType = Object.freeze({
    DEFINITION: 'definition',
    AXIOM: 'axiom',
    THEOREM: 'theorem',
    LEMMA: 'lemma',
    COROLLARY: 'corollary',
    CONJECTURE: 'conjecture',
    PROOF: 'proof',
    FORMULA: 'formula',
    EQUATION: 'equation',
    FUNCTION: 'function',
    SET: 'set',
    ALGEBRAIC_STRUCTURE: 'algebraic-structure',
    SYMBOL: 'symbol',
    METHOD: 'method',
    RELATION: 'relation'
});

export const MathStatus = Object.freeze({
    DRAFT: 'draft',
    REVIEW: 'review',
    VERIFIED: 'verified',
    PUBLISHED: 'published',
    DEPRECATED: 'deprecated',
    ARCHIVED: 'archived'
});

export const ProofMethod = Object.freeze({
    DIRECT: 'direct',
    CONTRADICTION: 'contradiction',
    INDUCTION: 'induction',
    STRONG_INDUCTION: 'strong-induction',
    CONSTRUCTION: 'construction',
    NON_CONSTRUCTIVE: 'non-constructive',
    CONTRAPOSITIVE: 'contrapositive',
    EXHAUSTION: 'exhaustion',
    PROBABILISTIC: 'probabilistic',
    DIAGRAMMATIC: 'diagrammatic',
    ALGEBRAIC: 'algebraic',
    ANALYTIC: 'analytic',
    COMBINATORIAL: 'combinatorial',
    CATEGORY_THEORETIC: 'category-theoretic',
    MODEL_THEORETIC: 'model-theoretic'
});

export const ProofStatus = Object.freeze({
    ACCEPTED: 'accepted',
    CONTESTED: 'contested',
    REJECTED: 'rejected',
    INFORMAL: 'informal'
});

export const VariableType = Object.freeze({
    REAL: 'real',
    COMPLEX: 'complex',
    INTEGER: 'integer',
    VECTOR: 'vector',
    MATRIX: 'matrix',
    FUNCTION: 'function',
    SET: 'set',
    OTHER: 'other'
});

export const StructureType = Object.freeze({
    MAGMA: 'magma',
    SEMIGROUP: 'semigroup',
    MONOID: 'monoid',
    GROUP: 'group',
    ABELIAN_GROUP: 'abelian-group',
    RING: 'ring',
    FIELD: 'field',
    VECTOR_SPACE: 'vector-space',
    MODULE: 'module',
    ALGEBRA: 'algebra',
    LATTICE: 'lattice',
    BOOLEAN_ALGEBRA: 'boolean-algebra'
});

export const OperationProperty = Object.freeze({
    ASSOCIATIVE: 'associative',
    COMMUTATIVE: 'commutative',
    DISTRIBUTIVE: 'distributive',
    IDEMPOTENT: 'idempotent',
    CANCELLATIVE: 'cancellative'
});

export const RelationType = Object.freeze({
    DEPENDS_ON: 'depends-on',
    GENERALIZES: 'generalizes',
    SPECIALIZES: 'specializes',
    EQUIVALENT_TO: 'equivalent-to',
    CONTRADICTS: 'contradicts',
    PROVED_BY: 'proved-by',
    APPLIES_TO: 'applies-to',
    DEFINED_BY: 'defined-by',
    DERIVED_FROM: 'derived-from',
    DUAL_TO: 'dual-to',
    ISOMORPHIC_TO: 'isomorphic-to',
    SUBSET_OF: 'subset-of',
    ELEMENT_OF: 'element-of',
    MAPS_TO: 'maps-to',
    ACTS_ON: 'acts-on'
});

export const NotationSystem = Object.freeze({
    UNICODE: 'unicode',
    LATEX: 'latex',
    MATHML: 'mathml',
    ASCII: 'ascii',
    UNICODE_MATH: 'unicode-math'
});

export const RenderFormat = Object.freeze({
    LATEX: 'latex',
    HTML: 'html',
    MARKDOWN: 'markdown',
    PLAIN_TEXT: 'plain-text',
    JSON: 'json'
});

export const DifficultyLevel = Object.freeze({
    BEGINNER: 'beginner',
    INTERMEDIATE: 'intermediate',
    ADVANCED: 'advanced',
    EXPERT: 'expert'
});

export const Severity = Object.freeze({
    ERROR: 'error',
    WARNING: 'warning',
    INFO: 'info'
});
