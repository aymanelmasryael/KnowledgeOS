/**
 * Plugin Manager
 *
 * Coordinates plugin lifecycle: install, load, activate, deactivate, uninstall.
 *
 * @see specs/Plugin-Runtime-Specification.md
 * @see specs/Plugin-Architecture-Specification.md §5
 */

import type {
  PluginEntity,
  PluginManifest,
  PluginInfo,
  PluginContext,
} from "./types.js";
import { createUUID } from "./types.js";
import { pluginError } from "./errors.js";
import { checkPlatformCompatibility } from "./manifest.js";
import { negotiateCapabilities, derivePermissions } from "./capability.js";
import { resolveDependencies } from "./dependency.js";
import { transition } from "./lifecycle.js";
import { createPluginContext } from "./context.js";

// ─── Plugin Manager ──────────────────────────────────────────

export class PluginManager {
  private _plugins = new Map<string, PluginEntity>();
  private _loadOrder: string[] = [];

  // ── Installation ────────────────────────────────────────

  install(manifest: PluginManifest): PluginEntity {
    const existing = this._plugins.get(manifest.id);
    if (existing !== undefined) {
      throw pluginError("PLUGIN_ALREADY_INSTALLED", `Plugin "${manifest.id}" is already installed`);
    }

    const compat = checkPlatformCompatibility(manifest.platform);
    if (!compat.compatible && compat.error !== undefined) {
      throw compat.error;
    }

    const depResult = resolveDependencies(
      manifest.dependencies.map((d) => ({ pluginId: d.pluginId, dependencies: [] })),
    );
    if (!depResult.resolved) {
      throw depResult.error;
    }

    const now = new Date().toISOString();
    const { granted } = negotiateCapabilities(manifest.capabilities);
    const permissions = derivePermissions(granted);

    const entity: PluginEntity = {
      id: createUUID(),
      pluginId: manifest.id,
      name: manifest.name,
      version: manifest.version,
      type: manifest.type,
      state: "installed",
      manifest,
      requestedCapabilities: granted,
      grantedCapabilities: granted,
      permissions,
      context: null,
      configuration: {
        pluginId: manifest.id,
        values: manifest.configuration ?? {},
        lastModified: now,
      },
      dependencies: manifest.dependencies,
      metadata: {
        installedAt: now,
        installedBy: "system",
        totalActiveTime: 0,
        errorCount: 0,
        loadCount: 0,
        eventCount: 0,
      },
    };

    this._plugins.set(manifest.id, entity);
    return entity;
  }

  // ── Loading ─────────────────────────────────────────────

  load(pluginId: string): void {
    const entity = this._plugins.get(pluginId);
    if (entity === undefined) throw pluginError("PLUGIN_NOT_FOUND", `Plugin "${pluginId}" not found`);
    if (entity.state === "uninstalled") throw pluginError("INVALID_STATE_TRANSITION", "Cannot load uninstalled plugin");

    const result = transition(entity.state, "loaded");
    if (result.error !== undefined) throw result.error;

    this._plugins.set(pluginId, { ...entity, state: "loaded" });
    this._loadOrder.push(pluginId);
  }

  // ── Initialization ───────────────────────────────────────

  initialize(pluginId: string): void {
    const entity = this._plugins.get(pluginId);
    if (entity === undefined) throw pluginError("PLUGIN_NOT_FOUND", `Plugin "${pluginId}" not found`);

    const result = transition(entity.state, "initialized");
    if (result.error !== undefined) throw result.error;

    this._plugins.set(pluginId, { ...entity, state: "initialized" });
  }

  // ── Activation ──────────────────────────────────────────

  activate(pluginId: string): PluginContext {
    const entity = this._plugins.get(pluginId);
    if (entity === undefined) throw pluginError("PLUGIN_NOT_FOUND", `Plugin "${pluginId}" not found`);

    const result = transition(entity.state, "active");
    if (result.error !== undefined) throw result.error;

    const context = createPluginContext(
      pluginId,
      entity.grantedCapabilities.map((c) => c.name),
      entity.permissions,
    );

    const now = new Date().toISOString();
    this._plugins.set(pluginId, {
      ...entity,
      state: "active",
      context,
      metadata: {
        ...entity.metadata,
        lastActivatedAt: now,
        loadCount: entity.metadata.loadCount + 1,
      },
    });

    return context;
  }

  // ── Suspension ──────────────────────────────────────────

  suspend(pluginId: string): void {
    const entity = this._plugins.get(pluginId);
    if (entity === undefined) throw pluginError("PLUGIN_NOT_FOUND", `Plugin "${pluginId}" not found`);

    const result = transition(entity.state, "suspended");
    if (result.error !== undefined) throw result.error;

    const now = new Date().toISOString();
    this._plugins.set(pluginId, {
      ...entity,
      state: "suspended",
      metadata: {
        ...entity.metadata,
        lastSuspendedAt: now,
      },
    });
  }

  // ── Resume ──────────────────────────────────────────────

  resume(pluginId: string): void {
    const entity = this._plugins.get(pluginId);
    if (entity === undefined) throw pluginError("PLUGIN_NOT_FOUND", `Plugin "${pluginId}" not found`);

    const result = transition(entity.state, "active");
    if (result.error !== undefined) throw result.error;

    this._plugins.set(pluginId, { ...entity, state: "active" });
  }

  // ── Deactivation ────────────────────────────────────────

  deactivate(pluginId: string): void {
    const entity = this._plugins.get(pluginId);
    if (entity === undefined) throw pluginError("PLUGIN_NOT_FOUND", `Plugin "${pluginId}" not found`);

    const result = transition(entity.state, "deactivated");
    if (result.error !== undefined) throw result.error;

    this._plugins.set(pluginId, {
      ...entity,
      state: "deactivated",
      context: null,
    });
  }

  // ── Uninstall ───────────────────────────────────────────

  uninstall(pluginId: string): void {
    const entity = this._plugins.get(pluginId);
    if (entity === undefined) throw pluginError("PLUGIN_NOT_FOUND", `Plugin "${pluginId}" not found`);

    const result = transition(entity.state, "uninstalled");
    if (result.error !== undefined) throw result.error;

    this._plugins.delete(pluginId);
    this._loadOrder = this._loadOrder.filter((id) => id !== pluginId);
  }

  // ── Queries ─────────────────────────────────────────────

  get(pluginId: string): PluginEntity | undefined {
    return this._plugins.get(pluginId);
  }

  getAll(): PluginEntity[] {
    return Array.from(this._plugins.values());
  }

  getActive(): PluginEntity[] {
    return this.getAll().filter((p) => p.state === "active");
  }

  getInfo(pluginId: string): PluginInfo | undefined {
    const entity = this._plugins.get(pluginId);
    if (entity === undefined) return undefined;

    return {
      pluginId: entity.pluginId,
      name: entity.name,
      version: entity.version,
      type: entity.type,
      state: entity.state,
      initialized: entity.state !== "installed" && entity.state !== "uninstalled",
      uptime: entity.metadata.lastActivatedAt
        ? Date.now() - new Date(entity.metadata.lastActivatedAt).getTime()
        : 0,
    };
  }

  has(pluginId: string): boolean {
    return this._plugins.has(pluginId);
  }

  // ── Shutdown ────────────────────────────────────────────

  shutdown(): void {
    const activePlugins = this.getActive().reverse();
    for (const plugin of activePlugins) {
      try {
        this.deactivate(plugin.pluginId);
      } catch {
        // Force deactivation
        this._plugins.set(plugin.pluginId, { ...plugin, state: "deactivated", context: null });
      }
    }

    const loaded = this._loadOrder.slice().reverse();
    for (const pluginId of loaded) {
      const entity = this._plugins.get(pluginId);
      if (entity !== undefined && entity.state !== "uninstalled") {
        this._plugins.set(pluginId, { ...entity, state: "uninstalled" });
      }
    }

    this._plugins.clear();
    this._loadOrder = [];
  }
}
