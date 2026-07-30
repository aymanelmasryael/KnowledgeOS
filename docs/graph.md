# Knowledge Graph

The Graph subsystem (Layer 1) represents knowledge as a graph of nodes and edges. Relationships are first-class citizens — not foreign keys.

## Concepts

| Concept | Description |
|---------|-------------|
| **Node** | An entity with labels and properties |
| **Edge** | A directed relationship between two nodes with a label, source, target, and properties |
| **Graph** | A collection of nodes and edges with configuration and metadata |
| **Traversal** | Walk the graph from a start node to a specified depth |
| **Path** | A sequence of nodes and edges discovered during traversal |

## API

The `KnowledgeGraphAPI` provides the full graph surface:

- `createGraph(graph)` — Create a new graph
- `getGraph(id)` — Get graph by ID
- `addNode(params)` — Add a node with labels and properties
- `addEdge(params)` — Add an edge between two nodes
- `traverse(params)` — Traverse from a start node
- `findPath(start, end)` — Find paths between two nodes
- `getNeighbors(id)` — Get neighbors of a node

## Events

The graph subsystem emits events for state changes:

- Node created, updated, deleted
- Edge created, updated, deleted
- Graph created, deleted
- Traversal started, completed

## Query Engine

The `GraphQueryEngine` supports:

- Label filtering
- Property filtering
- Composite filters (AND/OR)
- Path discovery (BFS)
- Neighborhood queries

## Tests

101 tests.

## Specifications

- [Knowledge Graph Architecture](../specs/Knowledge-Graph-Architecture-Specification.md)
- [Knowledge Graph Data Model](../specs/Knowledge-Graph-Data-Model-Specification.md)
- [Knowledge Graph Query](../specs/Knowledge-Graph-Query-Specification.md)
- [Knowledge Graph Runtime](../specs/Knowledge-Graph-Runtime-Specification.md)
- [Knowledge Graph Event](../specs/Knowledge-Graph-Event-Specification.md)
- [Knowledge Graph API](../specs/Knowledge-Graph-API-Specification.md)
- [Knowledge Graph Validation](../specs/Knowledge-Graph-Validation-Specification.md)
