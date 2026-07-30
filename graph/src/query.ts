/**
 * Knowledge Graph Query Engine
 *
 * Executes queries against the in-memory graph state.
 * Supports: lookup, traversal, neighborhood, path, pattern queries.
 *
 * @see specs/Knowledge-Graph-Query-Specification.md
 */

import type { UUID } from "./types.js";
import type {
  Direction,
  Edge,
  GraphPath,
  NeighborhoodQuery,
  NeighborhoodResult,
  Node,
  PathQuery,
  PathResult,
  TraversalQuery,
  TraversalResult,
} from "./types.js";

// ─── Query Context (read-only graph access) ──────────────────

export interface GraphReadContext {
  getNode(id: UUID): Node | undefined;
  getEdge(id: UUID): Edge | undefined;
  getNodes(): Node[];
  getEdges(): Edge[];
  getEdgesForNode(nodeId: UUID, direction: Direction): Edge[];
  getNeighbors(nodeId: UUID, direction: Direction): Node[];
  hasNode(id: UUID): boolean;
  hasEdge(id: UUID): boolean;
}

// ─── Filters ─────────────────────────────────────────────────

export interface LabelFilter {
  readonly type: "label";
  readonly label: string;
}

export interface PropertyFilter {
  readonly type: "property";
  readonly key: string;
  readonly operator: "equals" | "notEquals" | "contains" | "greaterThan" | "lessThan";
  readonly value: unknown;
}

export interface CompositeFilter {
  readonly type: "composite";
  readonly operator: "and" | "or" | "not";
  readonly filters: Filter[];
}

export type Filter = LabelFilter | PropertyFilter | CompositeFilter;

function matchesFilter(node: Node, filter: Filter): boolean {
  switch (filter.type) {
    case "label":
      return node.labels.includes(filter.label);
    case "property": {
      const val = node.properties[filter.key];
      switch (filter.operator) {
        case "equals": return val === filter.value;
        case "notEquals": return val !== filter.value;
        case "contains": return typeof val === "string" && val.includes(filter.value as string);
        case "greaterThan": return typeof val === "number" && typeof filter.value === "number" && val > filter.value;
        case "lessThan": return typeof val === "number" && typeof filter.value === "number" && val < filter.value;
        default: return false;
      }
    }
    case "composite": {
      switch (filter.operator) {
        case "and": return filter.filters.every((f) => matchesFilter(node, f));
        case "or": return filter.filters.some((f) => matchesFilter(node, f));
        case "not": return !filter.filters.every((f) => matchesFilter(node, f));
        default: return false;
      }
    }
  }
}

// ─── Traversal Engine ────────────────────────────────────────

export class GraphQueryEngine {
  private ctx: GraphReadContext;

  constructor(ctx: GraphReadContext) {
    this.ctx = ctx;
  }

  lookup(id: UUID): Node | undefined {
    return this.ctx.getNode(id);
  }

  traversal(query: TraversalQuery, filter?: Filter): TraversalResult {
    const visited = new Set<UUID>();
    const resultNodes: Node[] = [];
    const resultEdges: Edge[] = [];
    const paths: GraphPath[] = [];
    const maxResults = query.maxResults ?? Infinity;

    const queue: Array<{ nodeId: UUID; depth: number; pathNodes: UUID[]; pathEdges: UUID[] }> = [];

    for (const seed of query.seeds) {
      const node = this.ctx.getNode(seed);
      if (node !== undefined) {
        queue.push({ nodeId: seed, depth: 0, pathNodes: [seed], pathEdges: [] });
        visited.add(seed);
      }
    }

    while (queue.length > 0 && resultNodes.length < maxResults) {
      const current = queue.shift()!;
      const node = this.ctx.getNode(current.nodeId);
      if (node === undefined) continue;

      if (filter === undefined || matchesFilter(node, filter)) {
        resultNodes.push(node);
      }
      if (current.pathEdges.length > 0) {
        paths.push({
          nodes: current.pathNodes,
          edges: current.pathEdges,
          length: current.depth,
        });
      }

      if (current.depth >= query.maxDepth) continue;

      const edges = this.ctx.getEdgesForNode(current.nodeId, query.direction);
      for (const edge of edges) {
        const neighborId = edge.sourceId === current.nodeId ? edge.targetId : edge.sourceId;
        if (!visited.has(neighborId)) {
          visited.add(neighborId);
          const neighbor = this.ctx.getNode(neighborId);
          if (neighbor !== undefined && (filter === undefined || matchesFilter(neighbor, filter))) {
            resultEdges.push(edge);
            queue.push({
              nodeId: neighborId,
              depth: current.depth + 1,
              pathNodes: [...current.pathNodes, neighborId],
              pathEdges: [...current.pathEdges, edge.id],
            });
          }
        }
      }
    }

    return { nodes: resultNodes, edges: resultEdges, paths };
  }

  neighborhood(query: NeighborhoodQuery, filter?: Filter): NeighborhoodResult {
    const nodes: Array<{ node: Node; distance: number }> = [];
    const edges: Edge[] = [];
    const maxResults = query.maxResults ?? Infinity;
    const depth = query.depth ?? 1;

    const visited = new Set<UUID>();
    const queue: Array<{ nodeId: UUID; distance: number }> = [{ nodeId: query.nodeId, distance: 0 }];
    visited.add(query.nodeId);

    while (queue.length > 0 && nodes.length < maxResults) {
      const current = queue.shift()!;
      const node = this.ctx.getNode(current.nodeId);
      if (node !== undefined && (filter === undefined || matchesFilter(node, filter))) {
        nodes.push({ node, distance: current.distance });
      }

      if (current.distance >= depth) continue;

      const nodeEdges = this.ctx.getEdgesForNode(current.nodeId, query.direction);
      for (const edge of nodeEdges) {
        const neighborId = edge.sourceId === current.nodeId ? edge.targetId : edge.sourceId;
        if (!visited.has(neighborId)) {
          visited.add(neighborId);
          edges.push(edge);
          queue.push({ nodeId: neighborId, distance: current.distance + 1 });
        }
      }
    }

    return { nodes, edges };
  }

  path(query: PathQuery): PathResult {
    const paths: GraphPath[] = [];
    let found = false;

    const visited = new Set<UUID>();
    const queue: Array<{ nodeId: UUID; pathNodes: UUID[]; pathEdges: UUID[] }> = [{
      nodeId: query.source,
      pathNodes: [query.source],
      pathEdges: [],
    }];

    while (queue.length > 0) {
      const current = queue.shift()!;
      const node = this.ctx.getNode(current.nodeId);
      if (node === undefined) continue;

      if (current.nodeId === query.target && current.pathNodes.length > 1) {
        found = true;
        paths.push({
          nodes: current.pathNodes,
          edges: current.pathEdges,
          length: current.pathEdges.length,
        });
        if (query.mode === "shortest" || query.mode === "first" || query.mode === "exists") {
          return { paths, found: true };
        }
        continue;
      }

      if (current.pathEdges.length >= query.maxDepth) continue;
      if (visited.has(current.nodeId)) continue;
      visited.add(current.nodeId);

      const edges = this.ctx.getEdgesForNode(current.nodeId, query.direction);
      for (const edge of edges) {
        const neighborId = edge.sourceId === current.nodeId ? edge.targetId : edge.sourceId;
        if (!visited.has(neighborId) || neighborId === query.target) {
          queue.push({
            nodeId: neighborId,
            pathNodes: [...current.pathNodes, neighborId],
            pathEdges: [...current.pathEdges, edge.id],
          });
        }
      }
    }

    return { paths, found };
  }
}
