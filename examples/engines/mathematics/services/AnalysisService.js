/* ═══════════════════════════════════════════════════════════════
   AEL Mathematics Engine — Analysis Service v1.0
   
   Handles analysis of mathematical objects and relationships.
   ═══════════════════════════════════════════════════════════════ */

export class AnalysisService {
    #runtime;
    #eventAdapter;
    #logger;

    constructor(runtime, eventAdapter, logger) {
        this.#runtime = runtime;
        this.#eventAdapter = eventAdapter;
        this.#logger = logger;
    }

    findCorollaries(theoremId) {
        const object = this.#runtime.get(theoremId);
        if (!object) return [];
        const corollaries = object.data.corollaries || [];
        const result = corollaries.map(id => this.#runtime.get(id)).filter(Boolean);
        this.#eventAdapter.emitCorollaryFound(theoremId, result.map(c => c.id));
        return result;
    }

    findGeneralizations(theoremId) {
        const object = this.#runtime.get(theoremId);
        if (!object) return [];
        return this.#findRelatedByType(theoremId, 'generalizes');
    }

    findSpecializations(theoremId) {
        const object = this.#runtime.get(theoremId);
        if (!object) return [];
        return this.#findRelatedByType(theoremId, 'specializes');
    }

    findEquivalentStatements(theoremId) {
        const object = this.#runtime.get(theoremId);
        if (!object) return [];
        return this.#findRelatedByType(theoremId, 'equivalent-to');
    }

    findRelatedObjects(objectId) {
        const object = this.#runtime.get(objectId);
        if (!object) return [];
        const relations = object.relations || [];
        return relations.map(r => this.#runtime.get(r.targetId)).filter(Boolean);
    }

    getDependencyChain(theoremId) {
        const object = this.#runtime.get(theoremId);
        if (!object) return null;
        const visited = new Set();
        const nodes = [];
        const edges = [];
        this.#traverseDeps(theoremId, 0, visited, nodes, edges);
        return {
            root: theoremId,
            depth: Math.max(...nodes.map(n => n.level), 0),
            nodes,
            edges
        };
    }

    getProofCount(theoremId) {
        const object = this.#runtime.get(theoremId);
        if (!object) return 0;
        return (object.data.proofs || []).length;
    }

    getDomainStatistics(domain) {
        const all = this.#runtime.query({ 'classification.domain': domain });
        const theorems = all.filter(o => o.type === 'theorem');
        const definitions = all.filter(o => o.type === 'definition');
        const proofs = all.reduce((acc, o) => acc + (o.data.proofs?.length || 0), 0);
        const conjectures = all.filter(o => o.data.status === 'conjecture');

        return {
            domain,
            totalObjects: all.length,
            theorems: theorems.length,
            definitions: definitions.length,
            proofs,
            conjectures: conjectures.length,
            avgProofsPerTheorem: theorems.length > 0 ? proofs / theorems.length : 0
        };
    }

    // ─── Internal Helpers ────────────────────────────────

    #findRelatedByType(objectId, relationType) {
        const object = this.#runtime.get(objectId);
        if (!object) return [];
        const relations = (object.relations || []).filter(r => r.type === relationType);
        return relations.map(r => this.#runtime.get(r.targetId)).filter(Boolean);
    }

    #traverseDeps(id, level, visited, nodes, edges) {
        if (visited.has(id)) return;
        visited.add(id);
        const object = this.#runtime.get(id);
        if (!object) return;
        nodes.push({ id, level, type: object.type });
        const deps = object.data.dependencies || [];
        for (const depId of deps) {
            edges.push({ from: id, to: depId, type: 'depends-on' });
            this.#traverseDeps(depId, level + 1, visited, nodes, edges);
        }
    }
}
