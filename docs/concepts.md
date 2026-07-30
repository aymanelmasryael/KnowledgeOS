# Concepts

## Knowledge Object

A knowledge object is the fundamental unit of knowledge in KnowledgeOS. Each object has:

- **id** — Unique identifier (UUID v4)
- **type** — The kind of knowledge (e.g., "document", "decision", "note")
- **labels** — Tags for categorization and filtering
- **properties** — Key-value data (type-specific)
- **version** — Monotonically increasing version number (optimistic concurrency)
- **graphId** — The graph this object belongs to
- **createdAt / updatedAt** — Timestamps
- **createdBy** — Subject that created the object

## Graph

A graph is a collection of nodes (knowledge objects) and edges (relationships). Graphs provide:

- **Traversal** — Walk the graph to discover connected nodes
- **Path finding** — Find paths between any two nodes
- **Neighborhood queries** — Get all nodes within a certain distance

## Node

A node represents an entity in the graph:

- **labels** — Semantic types (e.g., "Person", "Project", "Company")
- **properties** — Entity-specific attributes
- **degree** — Number of connected edges

## Edge

An edge represents a directed relationship between two nodes:

- **sourceId / targetId** — The connected nodes
- **label** — Relationship type (e.g., "works_on", "depends_on", "references")
- **properties** — Relationship-specific attributes

## Search

Search indexes all text fields in knowledge objects and supports:

- Full-text queries with BM25 relevance scoring
- Fuzzy matching for typo tolerance
- Field-specific search
- Filtered search by labels, properties, or entity type

## Plugin

A plugin extends the platform without modifying core components. Plugins follow a managed lifecycle and declare their capabilities for discovery.

## EventBus

The EventBus is the sole communication mechanism between subsystems. All inter-component communication uses publish/subscribe — no direct method calls across subsystem boundaries.

## Layer (Architecture)

KnowledgeOS is organized into 4 layers. Dependencies flow downward only:

| Layer | Name | Depends On |
|-------|------|------------|
| 3 | SDK | Public API (via transport) |
| 2 | Public API | Subsystems + Kernel |
| 1 | Subsystems | Kernel |
| 0 | Kernel | Nothing |
