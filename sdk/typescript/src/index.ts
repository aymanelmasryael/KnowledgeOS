/**
 * KnowledgeOS TypeScript SDK — Public Exports
 *
 * This is the only public interface of the SDK.
 * All other modules are implementation details.
 */

// ─── Client ──────────────────────────────────────────────────
export { KnowledgeClient } from "./client";

// ─── Builder ─────────────────────────────────────────────────
export { KnowledgeClientBuilder } from "./builder";

// ─── Configuration ───────────────────────────────────────────
export { SDKConfigurationBuilder, createDefaultConfig } from "./configuration";

// ─── Types ───────────────────────────────────────────────────
export type {
  SDKVersion,
  SDKMetadata,
  SDKConfig,
  AuthConfig,
  RetryConfig,
  SDKResponse,
  SDKResponseMetadata,
  SDKError,
  SDKErrorDetail,
  QueryBuilder,
  KnowledgeQuery,
  KnowledgeListQuery,
  KnowledgeCreateBuilder,
  GraphQuery,
  GraphTraversalQuery,
  GraphPathQuery,
  SearchQuery,
  SuggestionQuery,
  EventQuery,
  VersionStrategy,
  VersionConfig,
} from "./types";

// ─── Errors ──────────────────────────────────────────────────
export {
  KnowledgeSDKError,
  ConfigurationError,
  TransportError,
  AuthenticationError,
  OperationError,
  VersionError,
  DiscoveryError,
  mapAPIError,
} from "./errors";

// ─── Authentication ──────────────────────────────────────────
export type { AuthHeaders, TokenProvider } from "./authentication";
export { generateAuthHeaders, validateAuthConfig, StaticTokenProvider } from "./authentication";

// ─── Serializers ─────────────────────────────────────────────
export type { Serializer, DTOSerializer, ContractSchema } from "./serializers";
export {
  TypedJSONSerializer,
  IdentityDTOSerializer,
  serializeSchema,
  deserializeSchema,
  schemasEqual,
  verifyRoundTrip,
  verifyDTORoundTrip,
} from "./serializers";

// ─── Transport ───────────────────────────────────────────────
export type { TransportRequest, TransportResponse, TransportAdapter, SDKTransport } from "./transport";
export {
  DefaultSDKTransport,
  FetchTransportAdapter,
  InMemoryTransportAdapter,
} from "./transport";

// ─── Operations ──────────────────────────────────────────────
export {
  KnowledgeOperations,
  GraphOperations,
  SearchOperations,
  EventOperations,
  SystemOperations,
} from "./operations";

// ─── Pagination ──────────────────────────────────────────────
export type { PaginatedIterator } from "./pagination";
export { CursorIterator, paginate, decodeCursor, encodeCursor } from "./pagination";

// ─── Versioning ──────────────────────────────────────────────
export type { VersionManager } from "./versioning";
export { DefaultVersionManager, isValidVersion, compareVersions } from "./versioning";

// ─── Discovery ───────────────────────────────────────────────
export type { PlatformInfo, OperationInfo, ContractInfo, ErrorCatalogEntry, PlatformDescription, DiscoveryService } from "./discovery";
export { DefaultDiscoveryService } from "./discovery";
