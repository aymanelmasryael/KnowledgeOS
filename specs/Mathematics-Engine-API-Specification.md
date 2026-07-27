# AEL Mathematics Engine API Specification v1.0

**Document Status:** Approved  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** Ayman Elmasry  
**Scope:** Phase 5 — Mathematics Engine Interface Contract  
**Depends On:** Mathematics Domain Specification v1.0, Knowledge Object Runtime Specification v1.0

---

## 1. Purpose

This document defines the public API of the Mathematics Engine. It specifies every function, event, command, query, error type, and return type that the engine exposes.

This is not the implementation. This is the contract that the implementation must satisfy. Every function listed here will be built. Every event listed here will be emitted. Every error type listed here will be thrown.

The Mathematics Engine is a Domain Engine that operates on top of the Knowledge Object Runtime. It does not manage object lifecycle, storage, or validation — those responsibilities belong to the Runtime. The Mathematics Engine provides domain-specific operations on mathematical objects.

---

## 2. Engine Identity

| Field | Value |
|---|---|
| Engine Name | `MathematicsEngine` |
| Category | Domain Engine |
| Version | 1.0.0 |
| Specification | Mathematics Domain Specification v1.0 |
| Runtime | Knowledge Object Runtime v1.0 |

---

## 3. Public API

### 3.1 Object Creation

| Function | Parameters | Returns | Description |
|---|---|---|---|
| `createTheorem(data)` | `MathTheoremData` | `MathObject` | Creates a new theorem object. |
| `createDefinition(data)` | `MathDefinitionData` | `MathObject` | Creates a new definition object. |
| `createProof(data)` | `MathProofData` | `MathProof` | Creates a proof for an existing theorem. |
| `createFormula(data)` | `MathFormulaData` | `MathObject` | Creates a new formula object. |
| `createStructure(data)` | `MathStructureData` | `MathObject` | Creates a new algebraic structure. |
| `createSymbol(data)` | `MathSymbolData` | `MathSymbol` | Registers a new mathematical symbol. |

### 3.2 Object Retrieval

| Function | Parameters | Returns | Description |
|---|---|---|---|
| `getTheorem(id)` | `UUID` | `MathObject \| null` | Retrieves a theorem by ID. |
| `getDefinition(term, domain?)` | `String, String?` | `MathObject \| null` | Retrieves a definition by term and optional domain. |
| `getProofs(theoremId)` | `UUID` | `MathProof[]` | Retrieves all proofs for a theorem. |
| `getFormula(expression)` | `String` | `MathObject \| null` | Retrieves a formula by expression. |
| `getSymbol(symbol)` | `String` | `MathSymbol \| null` | Retrieves a symbol by its character. |
| `getStructure(type, domain?)` | `String, String?` | `MathObject[]` | Retrieves all structures of a given type. |

### 3.3 Object Query

| Function | Parameters | Returns | Description |
|---|---|---|---|
| `queryByDomain(domain)` | `String` | `MathObject[]` | All objects in a mathematical domain. |
| `queryBySubdomain(subdomain)` | `String` | `MathObject[]` | All objects in a subdomain. |
| `queryByType(type)` | `MathObjectType` | `MathObject[]` | All objects of a given type. |
| `queryByMethod(method)` | `ProofMethod` | `MathProof[]` | All proofs using a specific method. |
| `queryByDependency(theoremId)` | `UUID` | `MathObject[]` | All objects that depend on a theorem. |
| `queryByDependents(theoremId)` | `UUID` | `MathObject[]` | All objects that a theorem depends on. |
| `queryConjectures()` | — | `MathObject[]` | All unproven conjectures. |
| `queryByDifficulty(level)` | `DifficultyLevel` | `MathObject[]` | All objects at a difficulty level. |
| `search(query)` | `MathSearchQuery` | `MathSearchResult[]` | Full-text search across mathematical objects. |

### 3.4 Validation

| Function | Parameters | Returns | Description |
|---|---|---|---|
| `validateTheorem(id)` | `UUID` | `ValidationResult` | Validates a theorem against the specification. |
| `validateDefinition(id)` | `UUID` | `ValidationResult` | Validates a definition against the specification. |
| `validateProof(proofId)` | `UUID` | `ValidationResult` | Validates a proof's structure and logic. |
| `validateDependencies(id)` | `UUID` | `DependencyResult` | Validates the dependency chain of an object. |
| `validateFormula(id)` | `UUID` | `ValidationResult` | Validates a formula's syntax and variables. |

### 3.5 Analysis

| Function | Parameters | Returns | Description |
|---|---|---|---|
| `findCorollaries(theoremId)` | `UUID` | `MathObject[]` | Finds all corollaries of a theorem. |
| `findGeneralizations(theoremId)` | `UUID` | `MathObject[]` | Finds broader theorems. |
| `findSpecializations(theoremId)` | `UUID` | `MathObject[]` | Finds narrower theorems. |
| `findEquivalentStatements(theoremId)` | `UUID` | `MathObject[]` | Finds equivalent formulations. |
| `findRelatedObjects(objectId)` | `UUID` | `MathObject[]` | Finds all related objects. |
| `getDependencyChain(theoremId)` | `UUID` | `DependencyChain` | Returns the full dependency chain. |
| `getProofCount(theoremId)` | `UUID` | `Integer` | Returns the number of proofs. |
| `getDomainStatistics(domain)` | `String` | `DomainStats` | Returns statistics for a domain. |

### 3.6 Rendering

| Function | Parameters | Returns | Description |
|---|---|---|---|
| `renderFormula(id, notation)` | `UUID, NotationSystem` | `RenderedFormula` | Renders a formula in the specified notation. |
| `renderSymbol(symbol, notation)` | `String, NotationSystem` | `RenderedSymbol` | Renders a symbol in the specified notation. |
| `renderProof(proofId, format)` | `UUID, RenderFormat` | `RenderedProof` | Renders a proof in the specified format. |
| `renderTheorem(theoremId, format)` | `UUID, RenderFormat` | `RenderedTheorem` | Renders a theorem with its statement and metadata. |
| `parseSymbol(input, notation)` | `String, NotationSystem` | `MathSymbol` | Parses a symbol from a notation system. |

### 3.7 Modification

| Function | Parameters | Returns | Description |
|---|---|---|---|
| `addProof(theoremId, proofData)` | `UUID, MathProofData` | `MathProof` | Adds a proof to a theorem. |
| `addRelation(sourceId, targetId, type)` | `UUID, UUID, RelationType` | `MathRelation` | Adds a relation between two objects. |
| `removeRelation(relationId)` | `UUID` | `void` | Removes a relation. |
| `updateStatus(objectId, status)` | `UUID, MathStatus` | `MathObject` | Updates the status of an object. |
| `addCorollary(theoremId, corollaryId)` | `UUID, UUID` | `void` | Links a corollary to a theorem. |
| `addDependency(objectId, dependsOnId)` | `UUID, UUID` | `void` | Adds a dependency relation. |

---

## 4. Events

All events are emitted through the EventBus.

### 4.1 Creation Events

| Event | Payload | Description |
|---|---|---|
| `math:theorem:created` | `{ id, data }` | A theorem was created. |
| `math:definition:created` | `{ id, data }` | A definition was created. |
| `math:proof:created` | `{ id, theoremId, method }` | A proof was created. |
| `math:formula:created` | `{ id, expression }` | A formula was created. |
| `math:structure:created` | `{ id, type }` | A structure was created. |
| `math:symbol:registered` | `{ symbol, name }` | A symbol was registered. |

### 4.2 Validation Events

| Event | Payload | Description |
|---|---|---|
| `math:theorem:validated` | `{ id, result }` | A theorem was validated. |
| `math:theorem:validationFailed` | `{ id, errors }` | A theorem failed validation. |
| `math:proof:validated` | `{ id, result }` | A proof was validated. |
| `math:dependencies:validated` | `{ id, result }` | Dependencies were validated. |

### 4.3 Analysis Events

| Event | Payload | Description |
|---|---|---|
| `math:dependency:detected` | `{ sourceId, targetId }` | A new dependency was detected. |
| `math:circular:detected` | `{ chain[] }` | A circular dependency was detected. |
| `math:corollary:found` | `{ theoremId, corollaries[] }` | Corollaries were found. |

### 4.4 Modification Events

| Event | Payload | Description |
|---|---|---|
| `math:theorem:updated` | `{ id, changes }` | A theorem was updated. |
| `math:relation:added` | `{ sourceId, targetId, type }` | A relation was added. |
| `math:relation:removed` | `{ relationId }` | A relation was removed. |
| `math:status:changed` | `{ id, oldStatus, newStatus }` | An object's status changed. |

---

## 5. Error Types

| Error Code | Severity | Description |
|---|---|---|
| `MATH_INVALID_THEOREM` | error | The theorem data is invalid. |
| `MATH_INVALID_DEFINITION` | error | The definition data is invalid. |
| `MATH_INVALID_PROOF` | error | The proof structure is invalid. |
| `MATH_INVALID_FORMULA` | error | The formula syntax is invalid. |
| `MATH_INVALID_STRUCTURE` | error | The algebraic structure is invalid. |
| `MATH_INVALID_SYMBOL` | error | The symbol data is invalid. |
| `MATH_THEOREM_NOT_FOUND` | error | The requested theorem does not exist. |
| `MATH_DEFINITION_NOT_FOUND` | error | The requested definition does not exist. |
| `MATH_PROOF_NOT_FOUND` | error | The requested proof does not exist. |
| `MATH_CIRCULAR_DEPENDENCY` | error | A circular dependency was detected. |
| `MATH_MISSING_DEPENDENCY` | error | A required dependency does not exist. |
| `MATH_DUPLICATE_TERM` | warning | The term already exists in the domain. |
| `MATH_DUPLICATE_SYMBOL` | warning | The symbol is already registered. |
| `MATH_UNPROVEN_THEOREM` | info | The theorem has no proofs. |
| `MATH_ENGINE_NOT_INITIALIZED` | fatal | The engine has not been initialized. |

---

## 6. Return Types

### 6.1 MathObject

The base type for all mathematical Knowledge Objects.

| Field | Type | Description |
|---|---|---|
| `id` | UUID | Unique identifier. |
| `type` | MathObjectType | The type of mathematical object. |
| `domain` | String | The mathematical domain. |
| `subdomain` | String | The mathematical subdomain. |
| `status` | MathStatus | Current lifecycle status. |
| `data` | Object | Type-specific data (theorem, definition, etc.). |
| `metadata` | Object | Administrative metadata. |
| `relations` | Array[Relation] | Relations to other objects. |
| `extensions` | Object | Domain-specific extensions. |

### 6.2 MathTheoremData

| Field | Type | Description |
|---|---|---|
| `statement` | String | The formal statement. |
| `conditions` | String[] | Preconditions. |
| `conclusions` | String[] | Conclusions. |
| `informalStatement` | String | Plain-language explanation. |
| `intuition` | String | Intuitive explanation. |
| `proofs` | MathProof[] | Associated proofs. |
| `corollaries` | UUID[] | Corollary object IDs. |
| `dependencies` | UUID[] | Dependency object IDs. |

### 6.3 MathDefinitionData

| Field | Type | Description |
|---|---|---|
| `term` | String | The term being defined. |
| `statement` | String | The precise definition. |
| `formalStatement` | String | Formal/symbolic version. |
| `context` | String | Mathematical context. |
| `motivation` | String | Why this definition exists. |
| `examples` | String[] | Concrete examples. |
| `nonExamples` | String[] | Non-examples. |
| `dependencies` | UUID[] | Dependency object IDs. |

### 6.4 MathProof

| Field | Type | Description |
|---|---|---|
| `id` | UUID | Unique identifier. |
| `theoremId` | UUID | The theorem this proof establishes. |
| `method` | ProofMethod | The proof technique. |
| `steps` | ProofStep[] | The logical steps. |
| `status` | ProofStatus | `accepted`, `contested`, `rejected`, `informal`. |
| `author` | String | Who constructed this proof. |
| `year` | Integer | Year of construction. |

### 6.5 ProofStep

| Field | Type | Description |
|---|---|---|
| `index` | Integer | Step position. |
| `statement` | String | What is claimed. |
| `justification` | String | Why this step is valid. |
| `references` | String[] | Previous steps, theorems, or axioms used. |
| `note` | String | Explanatory note. |

### 6.6 MathFormulaData

| Field | Type | Description |
|---|---|---|
| `expression` | String | The formula expression. |
| `variables` | MathVariable[] | Variables used. |
| `domain` | String | Mathematical domain. |
| `conditions` | String[] | Validity conditions. |
| `equivalentForms` | String[] | Other ways to write the formula. |

### 6.7 MathVariable

| Field | Type | Description |
|---|---|---|
| `symbol` | String | The variable symbol. |
| `name` | String | The variable name. |
| `description` | String | What it represents. |
| `type` | VariableType | `real`, `complex`, `integer`, `vector`, `matrix`, `function`, `set`. |
| `constraints` | String[] | Constraints on values. |

### 6.8 MathSymbol

| Field | Type | Description |
|---|---|---|
| `symbol` | String | The character. |
| `name` | String | Full name. |
| `unicode` | String | Unicode code point. |
| `latex` | String | LaTeX representation. |
| `meanings` | SymbolMeaning[] | Different meanings in different contexts. |
| `domain` | String | Primary domain. |

### 6.9 SymbolMeaning

| Field | Type | Description |
|---|---|---|
| `meaning` | String | What this symbol represents. |
| `context` | String | Where this meaning applies. |
| `pronunciation` | String | How it is spoken. |

### 6.10 MathStructureData

| Field | Type | Description |
|---|---|---|
| `structureType` | StructureType | `group`, `ring`, `field`, `vector-space`, etc. |
| `underlyingSet` | UUID | Reference to the set object. |
| `operations` | MathOperation[] | Operations on the structure. |
| `axioms` | String[] | Axioms the operations satisfy. |
| `examples` | UUID[] | Example objects. |
| `nonExamples` | UUID[] | Non-example objects. |

### 6.11 MathOperation

| Field | Type | Description |
|---|---|---|
| `symbol` | String | Operation symbol. |
| `name` | String | Operation name. |
| `arity` | Integer | Number of operands. |
| `properties` | OperationProperty[] | `associative`, `commutative`, etc. |
| `identity` | String | Identity element, if exists. |

### 6.12 ValidationResult

| Field | Type | Description |
|---|---|---|
| `valid` | Boolean | Whether validation passed. |
| `errors` | ValidationError[] | List of errors. |
| `warnings` | ValidationWarning[] | List of warnings. |
| `timestamp` | ISO 8601 | When validation was performed. |

### 6.13 ValidationError

| Field | Type | Description |
|---|---|---|
| `code` | String | Error code from the error table. |
| `field` | String | The field that failed. |
| `message` | String | Human-readable error message. |
| `severity` | Severity | `error`, `warning`, `info`. |

### 6.14 DependencyResult

| Field | Type | Description |
|---|---|---|
| `valid` | Boolean | Whether dependencies are valid. |
| `chain` | DependencyChain | The full dependency chain. |
| `missing` | UUID[] | IDs of missing dependencies. |
| `circular` | Boolean | Whether a circular dependency exists. |
| `circularChain` | UUID[] | The circular chain, if detected. |

### 6.15 DependencyChain

| Field | Type | Description |
|---|---|---|
| `root` | UUID | The starting theorem. |
| `depth` | Integer | Maximum depth of the chain. |
| `nodes` | DependencyNode[] | All nodes in the chain. |
| `edges` | DependencyEdge[] | All edges in the chain. |

### 6.16 DependencyNode

| Field | Type | Description |
|---|---|---|
| `id` | UUID | The theorem ID. |
| `level` | Integer | Depth level in the chain. |
| `type` | String | `axiom`, `theorem`, `lemma`, `definition`. |

### 6.17 DependencyEdge

| Field | Type | Description |
|---|---|---|
| `from` | UUID | Source theorem. |
| `to` | UUID | Target theorem. |
| `type` | String | `depends-on`, `derived-from`. |

### 6.18 MathSearchQuery

| Field | Type | Description |
|---|---|---|
| `query` | String | The search text. |
| `domain` | String | Filter by domain. |
| `subdomain` | String | Filter by subdomain. |
| `type` | MathObjectType | Filter by type. |
| `method` | ProofMethod | Filter by proof method. |
| `difficulty` | DifficultyLevel | Filter by difficulty. |
| `status` | MathStatus | Filter by status. |
| `limit` | Integer | Maximum results. |
| `offset` | Integer | Pagination offset. |

### 6.19 MathSearchResult

| Field | Type | Description |
|---|---|---|
| `object` | MathObject | The matched object. |
| `score` | Float | Relevance score. |
| `highlights` | Object | Highlighted matching fields. |
| `matchedFields` | String[] | Which fields matched the query. |

### 6.20 RenderedFormula

| Field | Type | Description |
|---|---|---|
| `rendered` | String | The rendered formula string. |
| `notation` | NotationSystem | The notation used. |
| `variables` | Object[] | Variable legend. |

### 6.21 RenderedSymbol

| Field | Type | Description |
|---|---|---|
| `rendered` | String | The rendered symbol. |
| `notation` | NotationSystem | The notation used. |
| `name` | String | The symbol name. |
| `meaning` | String | The symbol meaning. |

### 6.22 RenderedProof

| Field | Type | Description |
|---|---|---|
| `rendered` | String | The rendered proof. |
| `format` | RenderFormat | The format used. |
| `stepCount` | Integer | Number of steps. |
| `method` | ProofMethod | The proof method. |

### 6.23 RenderedTheorem

| Field | Type | Description |
|---|---|---|
| `statement` | String | The rendered statement. |
| `metadata` | Object | Theorem metadata. |
| `proofCount` | Integer | Number of proofs. |
| `format` | RenderFormat | The format used. |

### 6.24 DomainStats

| Field | Type | Description |
|---|---|---|
| `domain` | String | The domain name. |
| `totalObjects` | Integer | Total objects in domain. |
| `theorems` | Integer | Number of theorems. |
| `definitions` | Integer | Number of definitions. |
| `proofs` | Integer | Number of proofs. |
| `conjectures` | Integer | Number of unproven conjectures. |
| `avgProofsPerTheorem` | Float | Average proofs per theorem. |

### 6.25 MathRelation

| Field | Type | Description |
|---|---|---|
| `id` | UUID | Relation identifier. |
| `sourceId` | UUID | Source object. |
| `targetId` | UUID | Target object. |
| `type` | RelationType | The relation type. |
| `metadata` | Object | Optional relation metadata. |

---

## 7. Enumerations

### 7.1 MathObjectType

`definition`, `axiom`, `theorem`, `lemma`, `corollary`, `conjecture`, `proof`, `formula`, `equation`, `function`, `set`, `algebraic-structure`, `symbol`, `method`, `relation`

### 7.2 MathStatus

`draft`, `review`, `verified`, `published`, `deprecated`, `archived`

### 7.3 ProofMethod

`direct`, `contradiction`, `induction`, `strong-induction`, `construction`, `non-constructive`, `contrapositive`, `exhaustion`, `probabilistic`, `diagrammatic`, `algebraic`, `analytic`, `combinatorial`, `category-theoretic`, `model-theoretic`

### 7.4 ProofStatus

`accepted`, `contested`, `rejected`, `informal`

### 7.5 VariableType

`real`, `complex`, `integer`, `vector`, `matrix`, `function`, `set`, `other`

### 7.6 StructureType

`magma`, `semigroup`, `monoid`, `group`, `abelian-group`, `ring`, `field`, `vector-space`, `module`, `algebra`, `lattice`, `boolean-algebra`

### 7.7 OperationProperty

`associative`, `commutative`, `distributive`, `idempotent`, `cancellative`

### 7.8 RelationType

`depends-on`, `generalizes`, `specializes`, `equivalent-to`, `contradicts`, `proved-by`, `applies-to`, `defined-by`, `derived-from`, `dual-to`, `isomorphic-to`, `subset-of`, `element-of`, `maps-to`, `acts-on`

### 7.9 NotationSystem

`unicode`, `latex`, `mathml`, `ascii`, `unicode-math`

### 7.10 RenderFormat

`latex`, `html`, `markdown`, `plain-text`, `json`

### 7.11 DifficultyLevel

`beginner`, `intermediate`, `advanced`, `expert`

### 7.12 Severity

`error`, `warning`, `info`

---

## 8. Contracts

### 8.1 Contract with Runtime

The Mathematics Engine operates through the Knowledge Object Runtime. It does not manage object lifecycle directly.

| Runtime Provides | Engine Uses |
|---|---|
| `Runtime.create(type, data)` | Engine calls to create objects. |
| `Runtime.get(id)` | Engine calls to retrieve objects. |
| `Runtime.validate(id)` | Engine calls to validate objects. |
| `Runtime.update(id, data)` | Engine calls to update objects. |
| `Runtime.relate(source, target, type)` | Engine calls to create relations. |
| `Runtime.on(event, handler)` | Engine subscribes to Runtime events. |

### 8.2 Contract with Graph Engine

The Mathematics Engine emits events that the Graph Engine consumes.

| Engine Emits | Graph Engine Consumes |
|---|---|
| `math:theorem:created` | Graph creates a node. |
| `math:relation:added` | Graph creates an edge. |
| `math:relation:removed` | Graph removes an edge. |
| `math:status:changed` | Graph updates node metadata. |

### 8.3 Contract with Search Engine

The Mathematics Engine emits events that the Search Engine consumes.

| Engine Emits | Search Engine Consumes |
|---|---|
| `math:theorem:created` | Search indexes the theorem. |
| `math:definition:created` | Search indexes the definition. |
| `math:formula:created` | Search indexes the formula. |
| `math:status:changed` | Search updates the index. |

---

## 9. Implementation Notes

1. Every function MUST be implemented as a method on the MathematicsEngine class.
2. Every function MUST return the specified return type or throw the specified error type.
3. Every function MUST be non-blocking — no synchronous I/O.
4. Every function MUST validate input before processing.
5. Every function MUST emit the specified events after successful completion.
6. The engine MUST initialize on `kernel:ready` and register itself with the Runtime.
7. The engine MUST shut down gracefully on `kernel:shutdown`.

---

## 10. Sign-Off

This API specification is the contract between the Mathematics Engine and every other component in AEL KnowledgeOS. The implementation must satisfy every function signature, every event emission, every error type, and every return type defined here.

**Phase 5 Status:** COMPLETE  
**Specification Version:** 1.0  
**Next Phase:** Mathematics Engine Implementation
