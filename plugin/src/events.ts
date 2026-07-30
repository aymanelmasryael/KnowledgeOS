/**
 * Plugin System Event Types
 *
 * @see specs/Plugin-Architecture-Specification.md
 */

import type { UUID, ISOTimestamp } from "./types.js";

// ─── Base Event ──────────────────────────────────────────────

export interface PluginEventBase {
  readonly eventId: UUID;
  readonly eventType: string;
  readonly timestamp: ISOTimestamp;
  readonly pluginId: string;
}

// ─── Lifecycle Events ────────────────────────────────────────

export interface PluginInstalledEvent extends PluginEventBase {
  readonly eventType: "PluginInstalled";
  readonly payload: { readonly pluginId: string; readonly version: string };
}

export interface PluginLoadedEvent extends PluginEventBase {
  readonly eventType: "PluginLoaded";
  readonly payload: { readonly pluginId: string };
}

export interface PluginInitializedEvent extends PluginEventBase {
  readonly eventType: "PluginInitialized";
  readonly payload: { readonly pluginId: string };
}

export interface PluginActivatedEvent extends PluginEventBase {
  readonly eventType: "PluginActivated";
  readonly payload: { readonly pluginId: string };
}

export interface PluginSuspendedEvent extends PluginEventBase {
  readonly eventType: "PluginSuspended";
  readonly payload: { readonly pluginId: string };
}

export interface PluginResumedEvent extends PluginEventBase {
  readonly eventType: "PluginResumed";
  readonly payload: { readonly pluginId: string };
}

export interface PluginDeactivatedEvent extends PluginEventBase {
  readonly eventType: "PluginDeactivated";
  readonly payload: { readonly pluginId: string };
}

export interface PluginUninstalledEvent extends PluginEventBase {
  readonly eventType: "PluginUninstalled";
  readonly payload: { readonly pluginId: string };
}

// ─── Error Events ────────────────────────────────────────────

export interface PluginErrorEvent extends PluginEventBase {
  readonly eventType: "PluginError";
  readonly payload: { readonly pluginId: string; readonly errorCode: string; readonly message: string };
}

// ─── Capability Events ───────────────────────────────────────

export interface CapabilityGrantedEvent extends PluginEventBase {
  readonly eventType: "CapabilityGranted";
  readonly payload: { readonly pluginId: string; readonly capability: string };
}

export interface CapabilityRevokedEvent extends PluginEventBase {
  readonly eventType: "CapabilityRevoked";
  readonly payload: { readonly pluginId: string; readonly capability: string };
}

// ─── Union Type ──────────────────────────────────────────────

export type PluginEvent =
  | PluginInstalledEvent
  | PluginLoadedEvent
  | PluginInitializedEvent
  | PluginActivatedEvent
  | PluginSuspendedEvent
  | PluginResumedEvent
  | PluginDeactivatedEvent
  | PluginUninstalledEvent
  | PluginErrorEvent
  | CapabilityGrantedEvent
  | CapabilityRevokedEvent;

export const PLUGIN_EVENT_TYPES = [
  "PluginInstalled",
  "PluginLoaded",
  "PluginInitialized",
  "PluginActivated",
  "PluginSuspended",
  "PluginResumed",
  "PluginDeactivated",
  "PluginUninstalled",
  "PluginError",
  "CapabilityGranted",
  "CapabilityRevoked",
] as const;

export type PluginEventType = (typeof PLUGIN_EVENT_TYPES)[number];
