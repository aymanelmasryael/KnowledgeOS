/* ═══════════════════════════════════════════════════════════════
   AEL Mathematics Engine — Facade v1.0
   
   This is the main entry point for the Mathematics Engine.
   It acts as a Facade, exposing the public API and delegating
   all work to internal services.
   
   Rule: No mathematical logic lives here.
   Rule: All 45 API functions are exposed here.
   Rule: All communication goes through Runtime or EventBus.
   ═══════════════════════════════════════════════════════════════ */

import { EventAdapter } from './services/EventAdapter.js';
import { CreationService } from './services/CreationService.js';
import { RetrievalService } from './services/RetrievalService.js';
import { QueryService } from './services/QueryService.js';
import { ValidationService } from './services/ValidationService.js';
    import { AnalysisService } from './services/AnalysisService.js';
import { RenderingService } from './services/RenderingService.js';
import { ModificationService } from './services/ModificationService.js';

export class MathematicsEngine {
    #eventAdapter;
    #creationService;
    #retrievalService;
    #queryService;
    #validationService;
    #analysisService;
    #renderingService;
    #modificationService;

    #runtime;
    #logger;
    #initialized;
    #startTime;

    constructor() {
        this.#initialized = false;
        this.#startTime = null;
    }

    // ─── Lifecycle ───────────────────────────────────────

    init(runtime, logger, eventBus) {
        this.#runtime = runtime;
        this.#logger = logger;
        this.#startTime = Date.now();

        this.#eventAdapter = new EventAdapter(eventBus, logger);
        this.#creationService = new CreationService(runtime, this.#eventAdapter, logger);
        this.#retrievalService = new RetrievalService(runtime, logger);
        this.#queryService = new QueryService(runtime, logger);
        this.#validationService = new ValidationService(runtime, this.#eventAdapter, logger);
        this.#analysisService = new AnalysisService(runtime, this.#eventAdapter, logger);
        this.#renderingService = new RenderingService(runtime, logger);
        this.#modificationService = new ModificationService(runtime, this.#eventAdapter, logger);

        this.#initialized = true;
        this.#logger.info('MathematicsEngine', 'Initialized');
    }

    boot() {
        this.#ensureInitialized();
        this.#logger.info('MathematicsEngine', 'Booted');
    }

    ready() {
        this.#ensureInitialized();
        this.#logger.info('MathematicsEngine', 'Ready');
    }

    pause() {
        this.#logger.info('MathematicsEngine', 'Paused');
    }

    resume() {
        this.#ensureInitialized();
        this.#logger.info('MathematicsEngine', 'Resumed');
    }

    stop() {
        this.#logger.info('MathematicsEngine', 'Stopped');
    }

    shutdown() {
        this.#initialized = false;
        this.#logger.info('MathematicsEngine', 'Shutdown');
    }

    // ─── Creation API ────────────────────────────────────

    createTheorem(data) {
        this.#ensureInitialized();
        return this.#creationService.createTheorem(data);
    }

    createDefinition(data) {
        this.#ensureInitialized();
        return this.#creationService.createDefinition(data);
    }

    createProof(data) {
        this.#ensureInitialized();
        return this.#creationService.createProof(data);
    }

    createFormula(data) {
        this.#ensureInitialized();
        return this.#creationService.createFormula(data);
    }

    createStructure(data) {
        this.#ensureInitialized();
        return this.#creationService.createStructure(data);
    }

    createSymbol(data) {
        this.#ensureInitialized();
        return this.#creationService.createSymbol(data);
    }

    // ─── Retrieval API ───────────────────────────────────

    getTheorem(id) {
        this.#ensureInitialized();
        return this.#retrievalService.getTheorem(id);
    }

    getDefinition(term, domain) {
        this.#ensureInitialized();
        return this.#retrievalService.getDefinition(term, domain);
    }

    getProofs(theoremId) {
        this.#ensureInitialized();
        return this.#retrievalService.getProofs(theoremId);
    }

    getFormula(expression) {
        this.#ensureInitialized();
        return this.#retrievalService.getFormula(expression);
    }

    getSymbol(symbol) {
        this.#ensureInitialized();
        return this.#retrievalService.getSymbol(symbol);
    }

    getStructure(type, domain) {
        this.#ensureInitialized();
        return this.#retrievalService.getStructure(type, domain);
    }

    // ─── Query API ───────────────────────────────────────

    queryByDomain(domain) {
        this.#ensureInitialized();
        return this.#queryService.queryByDomain(domain);
    }

    queryBySubdomain(subdomain) {
        this.#ensureInitialized();
        return this.#queryService.queryBySubdomain(subdomain);
    }

    queryByType(type) {
        this.#ensureInitialized();
        return this.#queryService.queryByType(type);
    }

    queryByMethod(method) {
        this.#ensureInitialized();
        return this.#queryService.queryByMethod(method);
    }

    queryByDependency(theoremId) {
        this.#ensureInitialized();
        return this.#queryService.queryByDependency(theoremId);
    }

    queryByDependents(theoremId) {
        this.#ensureInitialized();
        return this.#queryService.queryByDependents(theoremId);
    }

    queryConjectures() {
        this.#ensureInitialized();
        return this.#queryService.queryConjectures();
    }

    queryByDifficulty(level) {
        this.#ensureInitialized();
        return this.#queryService.queryByDifficulty(level);
    }

    search(query) {
        this.#ensureInitialized();
        return this.#queryService.search(query);
    }

    // ─── Validation API ──────────────────────────────────

    validateTheorem(id) {
        this.#ensureInitialized();
        return this.#validationService.validateTheorem(id);
    }

    validateDefinition(id) {
        this.#ensureInitialized();
        return this.#validationService.validateDefinition(id);
    }

    validateProof(proofId) {
        this.#ensureInitialized();
        return this.#validationService.validateProof(proofId);
    }

    validateDependencies(id) {
        this.#ensureInitialized();
        return this.#validationService.validateDependencies(id);
    }

    validateFormula(id) {
        this.#ensureInitialized();
        return this.#validationService.validateFormula(id);
    }

    // ─── Analysis API ────────────────────────────────────

    findCorollaries(theoremId) {
        this.#ensureInitialized();
        return this.#analysisService.findCorollaries(theoremId);
    }

    findGeneralizations(theoremId) {
        this.#ensureInitialized();
        return this.#analysisService.findGeneralizations(theoremId);
    }

    findSpecializations(theoremId) {
        this.#ensureInitialized();
        return this.#analysisService.findSpecializations(theoremId);
    }

    findEquivalentStatements(theoremId) {
        this.#ensureInitialized();
        return this.#analysisService.findEquivalentStatements(theoremId);
    }

    findRelatedObjects(objectId) {
        this.#ensureInitialized();
        return this.#analysisService.findRelatedObjects(objectId);
    }

    getDependencyChain(theoremId) {
        this.#ensureInitialized();
        return this.#analysisService.getDependencyChain(theoremId);
    }

    getProofCount(theoremId) {
        this.#ensureInitialized();
        return this.#analysisService.getProofCount(theoremId);
    }

    getDomainStatistics(domain) {
        this.#ensureInitialized();
        return this.#analysisService.getDomainStatistics(domain);
    }

    // ─── Rendering API ───────────────────────────────────

    renderFormula(id, notation) {
        this.#ensureInitialized();
        return this.#renderingService.renderFormula(id, notation);
    }

    renderSymbol(symbol, notation) {
        this.#ensureInitialized();
        return this.#renderingService.renderSymbol(symbol, notation);
    }

    renderProof(proofId, format) {
        this.#ensureInitialized();
        return this.#renderingService.renderProof(proofId, format);
    }

    renderTheorem(theoremId, format) {
        this.#ensureInitialized();
        return this.#renderingService.renderTheorem(theoremId, format);
    }

    parseSymbol(input, notation) {
        this.#ensureInitialized();
        return this.#renderingService.parseSymbol(input, notation);
    }

    // ─── Modification API ────────────────────────────────

    addProof(theoremId, proofData) {
        this.#ensureInitialized();
        return this.#modificationService.addProof(theoremId, proofData);
    }

    addRelation(sourceId, targetId, type) {
        this.#ensureInitialized();
        return this.#modificationService.addRelation(sourceId, targetId, type);
    }

    removeRelation(relationId) {
        this.#ensureInitialized();
        return this.#modificationService.removeRelation(relationId);
    }

    updateStatus(objectId, status) {
        this.#ensureInitialized();
        return this.#modificationService.updateStatus(objectId, status);
    }

    addCorollary(theoremId, corollaryId) {
        this.#ensureInitialized();
        return this.#modificationService.addCorollary(theoremId, corollaryId);
    }

    addDependency(objectId, dependsOnId) {
        this.#ensureInitialized();
        return this.#modificationService.addDependency(objectId, dependsOnId);
    }

    // ─── Internal ────────────────────────────────────────

    #ensureInitialized() {
        if (!this.#initialized) {
            throw new Error('MathematicsEngine is not initialized. Call init() first.');
        }
    }

    getEngineInfo() {
        return {
            name: 'MathematicsEngine',
            version: '1.0.0',
            category: 'domain',
            initialized: this.#initialized,
            uptime: this.#startTime ? Date.now() - this.#startTime : 0
        };
    }
}
