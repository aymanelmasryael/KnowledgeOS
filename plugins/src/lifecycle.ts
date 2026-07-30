/**
 * Plugin Lifecycle State Machine
 *
 * @see specs/Plugin-Runtime-Specification.md §3
 */

import type { PluginState } from "./types.js";
import { pluginError } from "./errors.js";
import type { PluginError } from "./errors.js";

// ─── Valid Transitions ───────────────────────────────────────

const VALID_TRANSITIONS: Record<PluginState, PluginState[]> = {
  installed:    ["loaded", "uninstalled"],
  loaded:       ["initialized", "uninstalled"],
  initialized:  ["active", "deactivated"],
  active:       ["suspended", "deactivated"],
  suspended:    ["active", "deactivated"],
  deactivated:  ["uninstalled"],
  uninstalled:  [],
};

// ─── Transition Guard ────────────────────────────────────────

export function canTransition(from: PluginState, to: PluginState): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

export function transition(
  current: PluginState,
  target: PluginState,
): { state: PluginState; error?: PluginError } {
  if (!canTransition(current, target)) {
    return {
      state: current,
      error: pluginError(
        "INVALID_STATE_TRANSITION",
        `Cannot transition from "${current}" to "${target}"`,
        { from: current, to: target },
      ),
    };
  }
  return { state: target };
}

// ─── State Helpers ───────────────────────────────────────────

export function isTerminal(state: PluginState): boolean {
  return state === "uninstalled";
}

export function isActive(state: PluginState): boolean {
  return state === "active";
}

export function canSuspend(state: PluginState): boolean {
  return state === "active";
}

export function canResume(state: PluginState): boolean {
  return state === "suspended";
}

export function canDeactivate(state: PluginState): boolean {
  return state === "active" || state === "initialized" || state === "suspended";
}
