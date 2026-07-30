/**
 * Plugin System Data Model Types
 *
 * @see specs/Plugin-Data-Model-Specification.md
 */

// ─── Identity ────────────────────────────────────────────────

export type UUID = string;

export function createUUID(): UUID {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export type ISOTimestamp = string;

// ─── Plugin Types ────────────────────────────────────────────

export type PluginType = "domain" | "engine" | "service" | "widget";

export type PluginState =
  | "installed"
  | "loaded"
  | "initialized"
  | "active"
  | "suspended"
  | "deactivated"
  | "uninstalled";

// ─── Capability Model ────────────────────────────────────────

export type CapabilityName =
  | "graph:read"
  | "graph:write"
  | "graph:traverse"
  | "runtime:create"
  | "runtime:read"
  | "runtime:update"
  | "runtime:delete"
  | "search:query"
  | "search:index"
  | "persistence:read"
  | "persistence:write"
  | "event:publish"
  | "event:subscribe"
  | "ui:render"
  | "ui:interact";

export type CapabilityCategory = "graph" | "runtime" | "search" | "persistence" | "event" | "ui";

export interface CapabilityDescriptor {
  readonly name: CapabilityName;
  readonly category: CapabilityCategory;
  readonly description: string;
  readonly granted: boolean;
  readonly grantedAt?: ISOTimestamp;
  readonly revokedAt?: ISOTimestamp;
}

// ─── Permission Model ────────────────────────────────────────

export interface PermissionModel {
  readonly graph: { read: boolean; write: boolean; traverse: boolean };
  readonly runtime: { create: boolean; read: boolean; update: boolean; delete: boolean };
  readonly search: { query: boolean; index: boolean };
  readonly persistence: { read: boolean; write: boolean };
  readonly event: { publish: boolean; subscribe: boolean };
  readonly ui: { render: boolean; interact: boolean };
}

export const DEFAULT_PERMISSIONS: PermissionModel = {
  graph: { read: false, write: false, traverse: false },
  runtime: { create: false, read: false, update: false, delete: false },
  search: { query: false, index: false },
  persistence: { read: false, write: false },
  event: { publish: false, subscribe: false },
  ui: { render: false, interact: false },
};

// ─── Plugin Manifest ─────────────────────────────────────────

export interface PlatformCompatibility {
  readonly minVersion: string;
  readonly maxVersion: string;
}

export interface DependencyDescriptor {
  readonly pluginId: string;
  readonly versionRange: string;
  readonly required: boolean;
  readonly description?: string;
}

export interface PluginManifest {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly type: PluginType;
  readonly description: string;
  readonly author: string;
  readonly license?: string;
  readonly homepage?: string;
  readonly platform: PlatformCompatibility;
  readonly capabilities: CapabilityName[];
  readonly dependencies: DependencyDescriptor[];
  readonly entryPoint: string;
  readonly permissions: PermissionModel;
  readonly configuration?: Record<string, unknown>;
}

// ─── Plugin Entity ───────────────────────────────────────────

export interface PluginEntity {
  readonly id: UUID;
  readonly pluginId: string;
  readonly name: string;
  readonly version: string;
  readonly type: PluginType;
  readonly state: PluginState;
  readonly manifest: PluginManifest;
  readonly requestedCapabilities: CapabilityDescriptor[];
  readonly grantedCapabilities: CapabilityDescriptor[];
  readonly permissions: PermissionModel;
  readonly context: PluginContext | null;
  readonly configuration: PluginConfiguration;
  readonly dependencies: DependencyDescriptor[];
  readonly metadata: PluginMetadata;
}

// ─── Plugin Context ──────────────────────────────────────────

export interface PluginContext {
  readonly pluginId: string;
  readonly eventBus: EventBusProxy;
  readonly graph: GraphProxy;
  readonly search: SearchProxy;
  readonly logger: LoggerProxy;
  readonly storage: StorageProxy;
  readonly capabilities: CapabilityName[];
  readonly permissions: PermissionModel;
}

export interface EventBusProxy {
  publish(topic: string, payload: unknown): void;
  subscribe(topic: string, handler: (event: unknown) => void): Subscription;
  unsubscribe(subscription: Subscription): void;
}

export interface Subscription {
  readonly id: UUID;
  readonly topic: string;
  readonly pluginId: string;
}

export interface GraphProxy {
  getNode(id: UUID): unknown | undefined;
  getEdge(id: UUID): unknown | undefined;
  getNodes(): unknown[];
  getEdges(): unknown[];
}

export interface SearchProxy {
  search(query: string): unknown[];
  suggest(prefix: string): unknown[];
  count(query: string): number;
}

export interface LoggerProxy {
  info(message: string, ...args: unknown[]): void;
  warn(message: string, ...args: unknown[]): void;
  error(message: string, ...args: unknown[]): void;
  debug(message: string, ...args: unknown[]): void;
}

export interface StorageProxy {
  get(key: string): unknown | undefined;
  set(key: string, value: unknown): void;
  delete(key: string): boolean;
  clear(): void;
}

// ─── Plugin Configuration ────────────────────────────────────

export interface PluginConfiguration {
  readonly pluginId: string;
  readonly values: Record<string, unknown>;
  readonly schema?: Record<string, ConfigSchemaEntry>;
  readonly lastModified: ISOTimestamp;
}

export interface ConfigSchemaEntry {
  readonly type: "string" | "number" | "boolean";
  readonly min?: number;
  readonly max?: number;
  readonly enum?: unknown[];
}

// ─── Plugin Metadata ─────────────────────────────────────────

export interface PluginMetadata {
  readonly installedAt: ISOTimestamp;
  readonly installedBy: string;
  readonly lastActivatedAt?: ISOTimestamp;
  readonly lastSuspendedAt?: ISOTimestamp;
  readonly totalActiveTime: number;
  readonly errorCount: number;
  readonly lastError?: string;
  readonly loadCount: number;
  readonly eventCount: number;
}

// ─── Plugin Info ─────────────────────────────────────────────

export interface PluginInfo {
  readonly pluginId: string;
  readonly name: string;
  readonly version: string;
  readonly type: PluginType;
  readonly state: PluginState;
  readonly initialized: boolean;
  readonly uptime: number;
}

// ─── Valid Capability Names ──────────────────────────────────

export const VALID_CAPABILITIES: CapabilityName[] = [
  "graph:read", "graph:write", "graph:traverse",
  "runtime:create", "runtime:read", "runtime:update", "runtime:delete",
  "search:query", "search:index",
  "persistence:read", "persistence:write",
  "event:publish", "event:subscribe",
  "ui:render", "ui:interact",
];

export const CAPABILITY_CATEGORIES: Record<CapabilityName, CapabilityCategory> = {
  "graph:read": "graph", "graph:write": "graph", "graph:traverse": "graph",
  "runtime:create": "runtime", "runtime:read": "runtime", "runtime:update": "runtime", "runtime:delete": "runtime",
  "search:query": "search", "search:index": "search",
  "persistence:read": "persistence", "persistence:write": "persistence",
  "event:publish": "event", "event:subscribe": "event",
  "ui:render": "ui", "ui:interact": "ui",
};

// ─── Platform Version ────────────────────────────────────────

export const PLATFORM_VERSION = "1.0.0";
