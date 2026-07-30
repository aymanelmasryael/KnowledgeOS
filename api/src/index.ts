/**
 * KnowledgeOS Public API — Public Exports
 *
 * Contract Layer: transport-agnostic, self-describing, event-driven.
 * @see specs/Public-API-Architecture-Specification.md
 */

// ─── Core Types ──────────────────────────────────────────────
export type {
  UUID,
  ISOTimestamp,
  RequestContext,
  ExecutionContext,
  TransportType,
  AuthenticationContext,
  AuthenticationMethod,
  AuthorizationContext,
  ApiResponse,
  ResponseMetadata,
  ErrorFieldDetail,
  OperationResult,
  OperationStatus,
  PaginatedRequest,
  PaginatedResponse,
  KnowledgeObjectDTO,
  CreateKnowledgeObjectRequest,
  UpdateKnowledgeObjectRequest,
  KnowledgeObjectFilter,
  GraphDTO,
  NodeDTO,
  EdgeDTO,
  TraversalRequest,
  TraversalResultDTO,
  GraphPathDTO,
  SearchRequest,
  SearchFilterDTO,
  SearchOptionsDTO,
  SearchResultDTO,
  SearchResponseDTO,
  EventDTO,
  SystemStatusDTO,
  ServiceStatusDTO,
  EventStatsDTO,
} from "./types.js";
export { createUUID } from "./types.js";

// ─── Errors ──────────────────────────────────────────────────
export type {
  ApiErrorCategory,
  ErrorCatalogEntry,
  ApiErrorOptions,
} from "./errors.js";
export {
  ERROR_CATALOG,
  lookupError,
  getErrorsByCategory,
  getRetryableErrors,
  getRecoverableErrors,
  ApiError,
  apiError,
  authenticationError,
  authorizationError,
  validationError,
  notFoundError,
  conflictError,
  rateLimitError,
  timeoutError,
  internalError,
  contractError,
} from "./errors.js";

// ─── Metadata ────────────────────────────────────────────────
export type {
  OperationKind,
  OperationGroup,
  ValidationProfile,
  ValidationLayer,
  ValidationRule,
  ValidationRuleType,
  PermissionDescriptor,
  CapabilityDescriptor,
  OperationDescriptor,
  PlatformDescription,
  OperationGroupDescription,
  DtoSchemaDescription,
  DtoFieldDescription,
  ErrorCatalogDescription,
  ErrorCatalogEntryDescription,
  ValidationProfileDescription,
  PermissionDescription,
  DeprecationEntry,
  TransportSupportDescription,
} from "./metadata.js";
export {
  createOperationDescriptor,
  createValidationProfile,
  createPermissionDescriptor,
} from "./metadata.js";

// ─── Operations ──────────────────────────────────────────────
export {
  KNOWLEDGE_CREATE,
  KNOWLEDGE_GET,
  KNOWLEDGE_UPDATE,
  KNOWLEDGE_DELETE,
  KNOWLEDGE_LIST,
  KNOWLEDGE_EXISTS,
  KNOWLEDGE_BULK_CREATE,
  KNOWLEDGE_SEARCH_BY_PROPERTIES,
  GRAPH_GET_NODE,
  GRAPH_ADD_NODE,
  GRAPH_ADD_EDGE,
  GRAPH_DELETE_NODE,
  GRAPH_TRAVERSE,
  GRAPH_GET_NEIGHBORS,
  GRAPH_FIND_PATH,
  SEARCH_QUERY,
  SEARCH_SUGGEST,
  SEARCH_INDEX_BUILD,
  SEARCH_INDEX_CLEAR,
  EVENT_EMIT,
  EVENT_SUBSCRIBE,
  EVENT_UNSUBSCRIBE,
  EVENT_LIST_TYPES,
  EVENT_HISTORY,
  DOMAIN_GET,
  SYSTEM_STATUS,
  SYSTEM_SHUTDOWN,
  ALL_OPERATIONS,
  OPERATIONS_BY_GROUP,
  OPERATIONS_BY_ID,
  getOperation,
  getOperationsByGroup,
  getDeprecatedOperations,
  getExperimentalOperations,
} from "./operations.js";

// ─── Contracts ───────────────────────────────────────────────
export type {
  FieldSchema,
  FieldConstraints,
  ContractSchema,
} from "./contracts.js";
export {
  registerContract,
  getContract,
  getAllContracts,
} from "./contracts.js";

// ─── Handler ─────────────────────────────────────────────────
export type {
  OperationHandler,
  HandlerRegistration,
} from "./handler.js";
export { OperationHandlerRegistry } from "./handler.js";

// ─── Middleware ───────────────────────────────────────────────
export type {
  MiddlewareContext,
  MiddlewareNext,
  MiddlewareFunction,
  MiddlewareRegistration,
} from "./middleware.js";
export {
  loggingMiddleware,
  metricsMiddleware,
  tracingMiddleware,
  rateLimitMiddleware,
  timeoutMiddleware,
  MiddlewarePipeline,
} from "./middleware.js";

// ─── Interceptor ─────────────────────────────────────────────
export type {
  InterceptorPhase,
  InterceptorContext,
  Interceptor,
  InterceptorRegistration,
} from "./interceptor.js";
export {
  InterceptorChain,
  createAuditInterceptor,
  createRetryInterceptor,
  createMetricsInterceptor,
} from "./interceptor.js";

// ─── Pipeline ────────────────────────────────────────────────
export type {
  PipelineEventType,
  PipelineEvent,
  PipelineEventHandler,
  PipelineConfig,
} from "./pipeline.js";
export {
  RequestPipeline,
  createRequestContext,
} from "./pipeline.js";

// ─── Validation ──────────────────────────────────────────────
export type {
  ValidationLayer as ValidationLayerName,
  ViolationSeverity,
  ValidationViolation,
  ValidationResult,
} from "./validation.js";
export {
  validateRequest,
  validateAuthentication,
  validateAuthorization,
  validateParameters,
  validateOperation,
  validateResponse,
  validateRuntime,
  validateAllLayers,
} from "./validation.js";

// ─── Transport ───────────────────────────────────────────────
export type {
  TransportRequest,
  TransportResponse,
  TransportAdapter,
} from "./transport.js";
export {
  RestTransportAdapter,
  GraphQLTransportAdapter,
  TransportRegistry,
} from "./transport.js";

// ─── Public API Facade ───────────────────────────────────────
export type { PublicApiConfig } from "./api.js";
export { PublicAPI } from "./api.js";
