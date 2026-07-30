/**
 * @knowledgeos/persistence — Persistence Subsystem
 *
 * Provides graph state persistence, event logging, and recovery
 * for the KnowledgeOS platform.
 *
 * @see specs/Persistence-Architecture-Specification.md
 */

export type {
  PersistenceErrorCode,
  PersistenceErrorDetail,
} from "./errors.js";
export { PersistenceError, persistenceError } from "./errors.js";

export type {
  UUID,
  ISOTimestamp,
  BackendType,
  BackendConfig,
  DurabilityMode,
  NodeSnapshot,
  EdgeSnapshot,
  ParticipantSnapshot,
  CountersSnapshot,
  MetadataSnapshot,
  ConfigurationSnapshot,
  GraphSnapshot,
  PersistedEvent,
  PersistenceSnapshot,
} from "./types.js";
export { CURRENT_FORMAT_VERSION } from "./types.js";

export type {
  BackendCapabilities,
  HealthStatus,
  BackendHealth,
  BackendError,
  InitResult,
  SaveResult,
  LoadResult,
  AppendEventResult,
  LoadEventsResult,
  ClearResult,
  CloseResult,
  BackendLifecycleState,
  PersistenceBackend,
} from "./backend.js";

export { MemoryBackend } from "./memory-backend.js";
export { NullBackend } from "./null-backend.js";

export type {
  RuntimeState,
  RuntimeResult,
  SaveRuntimeResult,
  LoadRuntimeResult,
  EventRuntimeResult,
  EventsRuntimeResult,
  RetryConfig,
} from "./runtime.js";
export { PersistenceRuntime } from "./runtime.js";

export type {
  ApiError,
  InitializeResult,
  ShutdownResult,
  SaveApiResult,
  LoadApiResult,
  CreateSnapshotResult,
  SaveEventApiResult,
  LoadEventsApiResult,
  HealthApiResult,
  StatusApiResult,
  ClearApiResult,
  StatisticsApiResult,
} from "./api.js";
export { PersistenceAPI } from "./api.js";

export type {
  ViolationSeverity,
  ValidationViolation,
  ValidationSummary,
  ValidationResult,
} from "./validation.js";
export {
  validateFormat,
  validateSnapshot,
  validateSerialization,
  validateRecovery,
  validatePipeline,
  validateAll,
} from "./validation.js";
