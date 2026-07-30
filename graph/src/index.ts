/**
 * Knowledge Graph Subsystem — Public Exports
 *
 * @see specs/Knowledge-Graph-Architecture-Specification.md
 */

export type {
  UUID,
  ISOTimestamp,
  Label,
  Metadata,
  Graph,
  GraphConfiguration,
  Node,
  Edge,
  Participant,
  ParticipantStatus,
  Transaction,
  TransactionStatus,
  GraphLifecycleState,
  Direction,
  AddNodeParams,
  AddEdgeParams,
  UpdatePropertiesParams,
  QueryType,
  PathDiscoveryMode,
  TraversalQuery,
  PathQuery,
  NeighborhoodQuery,
  LookupQuery,
  GraphPath,
  TraversalResult,
  NeighborhoodResult,
  PathResult,
  RuntimeState,
} from "./types.js";

export type {
  GraphErrorCode,
  GraphErrorCategory,
  GraphErrorDetail,
} from "./errors.js";

export { GraphError, graphError } from "./errors.js";

export { GraphRuntime } from "./runtime.js";

export type {
  GraphEvent,
  GraphEventMetadata,
  GraphEventType,
  EventDomain,
} from "./events.js";

export {
  GRAPH_EVENT_TYPES,
  EVENT_DOMAINS,
  getEventDomain,
} from "./events.js";

export type {
  Filter,
  LabelFilter,
  PropertyFilter,
  CompositeFilter,
  GraphReadContext,
} from "./query.js";

export { GraphQueryEngine } from "./query.js";

export type {
  ValidationSeverity,
  ValidationError,
  ValidationResult,
} from "./validation.js";

export {
  validateGraphStructure,
  validateNode,
  validateEdge,
  validateTransaction,
  validateTraversalParams,
  validatePathParams,
  validateEvent,
  validateConsistency,
  validateAll,
} from "./validation.js";

export { KnowledgeGraphAPI } from "./api.js";
