/* ═══════════════════════════════════════════════════════════════
   AEL Mathematics Engine — Event Adapter v1.0
   
   Handles all event emission and subscription for the engine.
   ═══════════════════════════════════════════════════════════════ */

export class EventAdapter {
    #eventBus;
    #logger;

    constructor(eventBus, logger) {
        this.#eventBus = eventBus;
        this.#logger = logger;
    }

    // ─── Emission ────────────────────────────────────────

    emitCreated(type, data) {
        this.#emit(`math:${type}:created`, data);
    }

    emitValidated(type, data) {
        this.#emit(`math:${type}:validated`, data);
    }

    emitValidationFailed(type, data) {
        this.#emit(`math:${type}:validationFailed`, data);
    }

    emitDependencyDetected(sourceId, targetId) {
        this.#emit('math:dependency:detected', { sourceId, targetId });
    }

    emitCircularDetected(chain) {
        this.#emit('math:circular:detected', { chain });
    }

    emitCorollaryFound(theoremId, corollaries) {
        this.#emit('math:corollary:found', { theoremId, corollaries });
    }

    emitUpdated(type, data) {
        this.#emit(`math:${type}:updated`, data);
    }

    emitRelationAdded(sourceId, targetId, type) {
        this.#emit('math:relation:added', { sourceId, targetId, type });
    }

    emitRelationRemoved(relationId) {
        this.#emit('math:relation:removed', { relationId });
    }

    emitStatusChanged(id, oldStatus, newStatus) {
        this.#emit('math:status:changed', { id, oldStatus, newStatus });
    }

    emitRetrieved(type, data) {
        this.#emit(`math:${type}:retrieved`, data);
    }

    // ─── Subscription ────────────────────────────────────

    on(event, handler) {
        return this.#eventBus.on(event, handler);
    }

    once(event, handler) {
        return this.#eventBus.once(event, handler);
    }

    off(event, handler) {
        this.#eventBus.off(event, handler);
    }

    // ─── Internal ────────────────────────────────────────

    #emit(event, data) {
        this.#logger.debug('MathEventAdapter', `Emitting: ${event}`);
        this.#eventBus.emit(event, data);
    }
}
