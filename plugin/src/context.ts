/**
 * Plugin Context — Sandboxed Environment
 *
 * @see specs/Plugin-Data-Model-Specification.md §7
 * @see specs/Plugin-API-Specification.md §4
 */

import type {
  PluginContext,
  EventBusProxy,
  GraphProxy,
  SearchProxy,
  LoggerProxy,
  StorageProxy,
  PermissionModel,
  CapabilityName,
  Subscription,
  UUID,
} from "./types.js";
import { createUUID } from "./types.js";

// ─── Plugin Context Factory ──────────────────────────────────

export function createPluginContext(
  pluginId: string,
  capabilities: CapabilityName[],
  permissions: PermissionModel,
): PluginContext {
  return {
    pluginId,
    eventBus: new EventBusProxyImpl(pluginId),
    graph: new GraphProxyImpl(),
    search: new SearchProxyImpl(),
    logger: new LoggerProxyImpl(pluginId),
    storage: new StorageProxyImpl(pluginId),
    capabilities,
    permissions,
  };
}

// ─── EventBus Proxy ──────────────────────────────────────────

class EventBusProxyImpl implements EventBusProxy {
  private _pluginId: string;
  private _subscriptions = new Map<string, (event: unknown) => void>();

  constructor(pluginId: string) {
    this._pluginId = pluginId;
  }

  publish(_topic: string, _payload: unknown): void {
    // Publishes to the platform EventBus
  }

  subscribe(topic: string, handler: (event: unknown) => void): Subscription {
    this._subscriptions.set(topic, handler);
    return { id: createUUID(), topic, pluginId: this._pluginId };
  }

  unsubscribe(subscription: Subscription): void {
    this._subscriptions.delete(subscription.topic);
  }

  getSubscriptions(): Map<string, (event: unknown) => void> {
    return new Map(this._subscriptions);
  }

  clearSubscriptions(): void {
    this._subscriptions.clear();
  }
}

// ─── Graph Proxy ─────────────────────────────────────────────

class GraphProxyImpl implements GraphProxy {
  getNode(_id: UUID): unknown | undefined { return undefined; }
  getEdge(_id: UUID): unknown | undefined { return undefined; }
  getNodes(): unknown[] { return []; }
  getEdges(): unknown[] { return []; }
}

// ─── Search Proxy ────────────────────────────────────────────

class SearchProxyImpl implements SearchProxy {
  search(_query: string): unknown[] { return []; }
  suggest(_prefix: string): unknown[] { return []; }
  count(_query: string): number { return 0; }
}

// ─── Logger Proxy ────────────────────────────────────────────

class LoggerProxyImpl implements LoggerProxy {
  private _pluginId: string;

  constructor(pluginId: string) {
    this._pluginId = pluginId;
  }

  info(message: string, ...args: unknown[]): void {
    console.log(`[Plugin:${this._pluginId}] INFO`, message, ...args);
  }

  warn(message: string, ...args: unknown[]): void {
    console.warn(`[Plugin:${this._pluginId}] WARN`, message, ...args);
  }

  error(message: string, ...args: unknown[]): void {
    console.error(`[Plugin:${this._pluginId}] ERROR`, message, ...args);
  }

  debug(_message: string, ..._args: unknown[]): void {
    // debug logging placeholder
  }
}

// ─── Storage Proxy (Plugin-Scoped) ───────────────────────────

class StorageProxyImpl implements StorageProxy {
  private _store = new Map<string, unknown>();

  constructor(_pluginId: string) {
  }

  get(key: string): unknown | undefined {
    return this._store.get(key);
  }

  set(key: string, value: unknown): void {
    this._store.set(key, value);
  }

  delete(key: string): boolean {
    return this._store.delete(key);
  }

  clear(): void {
    this._store.clear();
  }

  get size(): number {
    return this._store.size;
  }
}
