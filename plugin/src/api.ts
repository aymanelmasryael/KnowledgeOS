/**
 * Plugin API — Public Facade
 *
 * @see specs/Plugin-API-Specification.md
 */

import type {
  PluginEntity,
  PluginManifest,
  PluginInfo,
  PluginContext,
} from "./types.js";
import { PluginManager } from "./manager.js";

// ─── Plugin API ──────────────────────────────────────────────

export class PluginAPI {
  private _manager: PluginManager;

  constructor(manager?: PluginManager) {
    this._manager = manager ?? new PluginManager();
  }

  // ── Lifecycle ────────────────────────────────────────────

  install(manifest: PluginManifest): PluginEntity {
    return this._manager.install(manifest);
  }

  load(pluginId: string): void {
    this._manager.load(pluginId);
  }

  initialize(pluginId: string): void {
    this._manager.initialize(pluginId);
  }

  activate(pluginId: string): PluginContext {
    return this._manager.activate(pluginId);
  }

  suspend(pluginId: string): void {
    this._manager.suspend(pluginId);
  }

  resume(pluginId: string): void {
    this._manager.resume(pluginId);
  }

  deactivate(pluginId: string): void {
    this._manager.deactivate(pluginId);
  }

  uninstall(pluginId: string): void {
    this._manager.uninstall(pluginId);
  }

  // ── Queries ──────────────────────────────────────────────

  get(pluginId: string): PluginEntity | undefined {
    return this._manager.get(pluginId);
  }

  getAll(): PluginEntity[] {
    return this._manager.getAll();
  }

  getActive(): PluginEntity[] {
    return this._manager.getActive();
  }

  getInfo(pluginId: string): PluginInfo | undefined {
    return this._manager.getInfo(pluginId);
  }

  has(pluginId: string): boolean {
    return this._manager.has(pluginId);
  }

  // ── Shutdown ─────────────────────────────────────────────

  shutdown(): void {
    this._manager.shutdown();
  }
}
