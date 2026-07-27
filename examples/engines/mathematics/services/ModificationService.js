/* ═══════════════════════════════════════════════════════════════
   AEL Mathematics Engine — Modification Service v1.1
   
   Handles modification of mathematical objects.
   Fully integrated with Core Knowledge Object Runtime.
   
   Phase 6.6 — Modification Implementation
   ═══════════════════════════════════════════════════════════════ */

import { MathObjectType, MathStatus, RelationType, ProofMethod } from '../types/index.js';
import { MathEngineError, MathErrorCode } from '../errors/index.js';

export class ModificationService {
    #runtime;
    #eventAdapter;
    #logger;

    constructor(runtime, eventAdapter, logger) {
        this.#runtime = runtime;
        this.#eventAdapter = eventAdapter;
        this.#logger = logger;
    }

    // ─── addProof ────────────────────────────────────────

    addProof(theoremId, proofData) {
        // Validate theorem exists
        const theorem = this.#runtime.get(theoremId);
        if (!theorem) {
            throw new MathEngineError(MathErrorCode.THEOREM_NOT_FOUND, `Theorem not found: ${theoremId}`);
        }

        if (theorem.type !== MathObjectType.THEOREM) {
            throw new MathEngineError(MathErrorCode.INVALID_TYPE, `Object ${theoremId} is not a theorem.`);
        }

        // Validate proof data
        this.#validateProofData(proofData);

        // Create proof object
        const proof = {
            id: crypto.randomUUID(),
            theoremId,
            method: proofData.method,
            steps: proofData.steps || [],
            assumptions: proofData.assumptions || [],
            references: proofData.references || [],
            status: proofData.status || 'informal',
            elegance: proofData.elegance || null,
            length: proofData.length || null,
            author: proofData.author || null,
            year: proofData.year || null
        };

        // Add proof to theorem
        if (!theorem.data.proofs) {
            theorem.data.proofs = [];
        }
        theorem.data.proofs.push(proof.id);

        // Create proof object in runtime
        const proofObject = this.#runtime.create(MathObjectType.PROOF, {
            canonicalName: `Proof of ${theoremId}`,
            ...proof
        });

        // Emit events
        this.#eventAdapter.emitCreated('proof', {
            id: proofObject.id,
            theoremId,
            method: proofData.method
        });

        this.#logger.info('ModificationService', `Proof added to theorem: ${theoremId}`);
        return proofObject;
    }

    // ─── addRelation ─────────────────────────────────────

    addRelation(sourceId, targetId, type) {
        // Validate relation type
        if (!type || !Object.values(RelationType).includes(type)) {
            throw new MathEngineError(MathErrorCode.INVALID_REQUEST, `Invalid relation type: ${type}`);
        }

        // Validate source exists
        const source = this.#runtime.get(sourceId);
        if (!source) {
            throw new MathEngineError(MathErrorCode.OBJECT_NOT_FOUND, `Source object not found: ${sourceId}`);
        }

        // Validate target exists
        const target = this.#runtime.get(targetId);
        if (!target) {
            throw new MathEngineError(MathErrorCode.OBJECT_NOT_FOUND, `Target object not found: ${targetId}`);
        }

        // Check for duplicate relation
        if (source.relations) {
            const existingRelation = source.relations.find(
                r => r.targetId === targetId && r.type === type
            );
            if (existingRelation) {
                this.#logger.warn('ModificationService', `Relation already exists: ${sourceId} → ${targetId} (${type})`);
                return existingRelation;
            }
        }

        // Create relation
        const relation = {
            id: crypto.randomUUID(),
            sourceId,
            targetId,
            type,
            metadata: {
                createdAt: new Date().toISOString(),
                author: 'system'
            }
        };

        // Add relation to source
        if (!source.relations) {
            source.relations = [];
        }
        source.relations.push(relation);

        // Emit event
        this.#eventAdapter.emitRelationAdded(sourceId, targetId, type);
        this.#logger.info('ModificationService', `Relation added: ${sourceId} → ${targetId} (${type})`);

        return relation;
    }

    // ─── removeRelation ──────────────────────────────────

    removeRelation(relationId) {
        if (!relationId) {
            throw new MathEngineError(MathErrorCode.INVALID_REQUEST, 'Relation ID is required.');
        }

        // Search for the relation in all objects
        const all = this.#runtime.getAll();
        for (const obj of all) {
            if (obj.relations) {
                const idx = obj.relations.findIndex(r => r.id === relationId);
                if (idx !== -1) {
                    const removedRelation = obj.relations.splice(idx, 1)[0];
                    
                    // Emit event
                    this.#eventAdapter.emitRelationRemoved(relationId);
                    this.#logger.info('ModificationService', `Relation removed: ${relationId}`);
                    
                    return true;
                }
            }
        }

        this.#logger.warn('ModificationService', `Relation not found: ${relationId}`);
        return false;
    }

    // ─── updateStatus ────────────────────────────────────

    updateStatus(objectId, status) {
        // Validate status
        if (!status || !Object.values(MathStatus).includes(status)) {
            throw new MathEngineError(MathErrorCode.INVALID_REQUEST, `Invalid status: ${status}`);
        }

        // Validate object exists
        const object = this.#runtime.get(objectId);
        if (!object) {
            throw new MathEngineError(MathErrorCode.OBJECT_NOT_FOUND, `Object not found: ${objectId}`);
        }

        // Get old status
        const oldStatus = object.identity?.status;

        // Check if status transition is valid
        if (!this.#isValidTransition(oldStatus, status)) {
            throw new MathEngineError(
                MathErrorCode.INVALID_REQUEST,
                `Invalid status transition: ${oldStatus} → ${status}`
            );
        }

        // Update status
        if (!object.identity) {
            object.identity = {};
        }
        object.identity.status = status;

        // Emit event
        this.#eventAdapter.emitStatusChanged(objectId, oldStatus, status);
        this.#logger.info('ModificationService', `Status changed: ${objectId} (${oldStatus} → ${status})`);

        return object;
    }

    // ─── addCorollary ────────────────────────────────────

    addCorollary(theoremId, corollaryId) {
        // Validate theorem exists
        const theorem = this.#runtime.get(theoremId);
        if (!theorem) {
            throw new MathEngineError(MathErrorCode.THEOREM_NOT_FOUND, `Theorem not found: ${theoremId}`);
        }

        if (theorem.type !== MathObjectType.THEOREM) {
            throw new MathEngineError(MathErrorCode.INVALID_TYPE, `Object ${theoremId} is not a theorem.`);
        }

        // Validate corollary exists
        const corollary = this.#runtime.get(corollaryId);
        if (!corollary) {
            throw new MathEngineError(MathErrorCode.OBJECT_NOT_FOUND, `Corollary not found: ${corollaryId}`);
        }

        // Check if corollary is already linked
        if (!theorem.data.corollaries) {
            theorem.data.corollaries = [];
        }

        if (theorem.data.corollaries.includes(corollaryId)) {
            this.#logger.warn('ModificationService', `Corollary already linked: ${theoremId} → ${corollaryId}`);
            return;
        }

        // Add corollary
        theorem.data.corollaries.push(corollaryId);

        // Emit event
        this.#eventAdapter.emitCorollaryFound(theoremId, [corollaryId]);
        this.#logger.info('ModificationService', `Corollary added: ${theoremId} → ${corollaryId}`);
    }

    // ─── addDependency ───────────────────────────────────

    addDependency(objectId, dependsOnId) {
        // Validate source object exists
        const object = this.#runtime.get(objectId);
        if (!object) {
            throw new MathEngineError(MathErrorCode.OBJECT_NOT_FOUND, `Object not found: ${objectId}`);
        }

        // Validate dependency exists
        const dependency = this.#runtime.get(dependsOnId);
        if (!dependency) {
            throw new MathEngineError(MathErrorCode.MISSING_DEPENDENCY, `Dependency not found: ${dependsOnId}`);
        }

        // Check for self-dependency
        if (objectId === dependsOnId) {
            throw new MathEngineError(MathErrorCode.CIRCULAR_DEPENDENCY, 'Object cannot depend on itself.');
        }

        // Check for circular dependency
        if (this.#wouldCreateCircular(objectId, dependsOnId)) {
            throw new MathEngineError(
                MathErrorCode.CIRCULAR_DEPENDENCY,
                `Adding dependency would create circular dependency: ${objectId} → ${dependsOnId}`
            );
        }

        // Check if dependency already exists
        if (!object.data.dependencies) {
            object.data.dependencies = [];
        }

        if (object.data.dependencies.includes(dependsOnId)) {
            this.#logger.warn('ModificationService', `Dependency already exists: ${objectId} → ${dependsOnId}`);
            return;
        }

        // Add dependency
        object.data.dependencies.push(dependsOnId);

        // Emit event
        this.#eventAdapter.emitDependencyDetected(objectId, dependsOnId);
        this.#logger.info('ModificationService', `Dependency added: ${objectId} depends on ${dependsOnId}`);
    }

    // ─── Internal Helpers ────────────────────────────────

    #validateProofData(proofData) {
        if (!proofData) {
            throw new MathEngineError(MathErrorCode.INVALID_PROOF, 'Proof data is required.');
        }

        if (!proofData.method) {
            throw new MathEngineError(MathErrorCode.INVALID_PROOF, 'Proof method is required.');
        }

        const validMethods = Object.values(ProofMethod);
        if (!validMethods.includes(proofData.method)) {
            throw new MathEngineError(MathErrorCode.INVALID_PROOF, `Invalid proof method: ${proofData.method}`);
        }

        if (proofData.steps && !Array.isArray(proofData.steps)) {
            throw new MathEngineError(MathErrorCode.INVALID_PROOF, 'Proof steps must be an array.');
        }
    }

    #isValidTransition(fromStatus, toStatus) {
        // Define valid transitions
        const validTransitions = {
            [MathStatus.DRAFT]: [MathStatus.REVIEW, MathStatus.ARCHIVED],
            [MathStatus.REVIEW]: [MathStatus.VERIFIED, MathStatus.DRAFT],
            [MathStatus.VERIFIED]: [MathStatus.PUBLISHED, MathStatus.REVIEW],
            [MathStatus.PUBLISHED]: [MathStatus.DEPRECATED],
            [MathStatus.DEPRECATED]: [MathStatus.ARCHIVED, MathStatus.DRAFT],
            [MathStatus.ARCHIVED]: [MathStatus.DRAFT]
        };

        // If no current status, allow any transition
        if (!fromStatus) {
            return true;
        }

        // Check if transition is valid
        const allowed = validTransitions[fromStatus];
        return allowed && allowed.includes(toStatus);
    }

    #wouldCreateCircular(objectId, dependsOnId) {
        // Check if adding this dependency would create a cycle
        const visited = new Set();
        return this.#hasPath(dependsOnId, objectId, visited);
    }

    #hasPath(fromId, toId, visited) {
        if (fromId === toId) {
            return true;
        }

        if (visited.has(fromId)) {
            return false;
        }

        visited.add(fromId);

        const object = this.#runtime.get(fromId);
        if (!object) {
            return false;
        }

        const dependencies = object.data.dependencies || [];
        for (const depId of dependencies) {
            if (this.#hasPath(depId, toId, new Set(visited))) {
                return true;
            }
        }

        return false;
    }
}
