/**
 * Plugin System — Public Exports
 */

export type {
  UUID,
  ISOTimestamp,
  PluginType,
  PluginState,
  CapabilityName,
  CapabilityCategory,
  CapabilityDescriptor,
  PermissionModel,
  PlatformCompatibility,
  DependencyDescriptor,
  PluginManifest,
  PluginEntity,
  PluginContext,
  EventBusProxy,
  GraphProxy,
  SearchProxy,
  LoggerProxy,
  StorageProxy,
  Subscription,
  PluginConfiguration,
  ConfigSchemaEntry,
  PluginMetadata,
  PluginInfo,
} from "./types.js";

export { createUUID, VALID_CAPABILITIES, CAPABILITY_CATEGORIES, DEFAULT_PERMISSIONS, PLATFORM_VERSION } from "./types.js";

export type { PluginErrorCode, PluginErrorCategory, PluginErrorDetail } from "./errors.js";
export { PluginError, pluginError } from "./errors.js";

export type { PluginEventType } from "./events.js";
export { PLUGIN_EVENT_TYPES } from "./events.js";

export { validateManifest, checkPlatformCompatibility } from "./manifest.js";
export { negotiateCapabilities, derivePermissions, hasCapability } from "./capability.js";
export { resolveDependencies, satisfiesVersion } from "./dependency.js";
export { canTransition, transition, isTerminal, isActive, canSuspend, canResume, canDeactivate } from "./lifecycle.js";

export type { ViolationSeverity, ValidationViolation, ValidationResult } from "./validation.js";
export {
  validateManifestLayer,
  validateCapabilities,
  validateDependencies,
  validateConfiguration,
  validateInterface,
  validateRuntimeState,
} from "./validation.js";

export { createPluginContext } from "./context.js";
export { PluginManager } from "./manager.js";
export { PluginAPI } from "./api.js";
