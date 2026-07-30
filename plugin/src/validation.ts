/**
 * Plugin Validation — 6 Layers
 *
 * @see specs/Plugin-Validation-Specification.md
 */

import type { PluginManifest, PluginState, CapabilityName, DependencyDescriptor } from "./types.js";
import { VALID_CAPABILITIES } from "./types.js";
import { PLATFORM_VERSION } from "./types.js";

// ─── Validation Result Model ─────────────────────────────────

export type ViolationSeverity = "Error" | "Warning" | "Info";

export interface ValidationViolation {
  readonly ruleId: string;
  readonly severity: ViolationSeverity;
  readonly message: string;
  readonly context?: Record<string, unknown>;
}

export interface ValidationResult {
  readonly status: "Valid" | "Invalid";
  readonly violations: readonly ValidationViolation[];
  readonly summary: {
    readonly totalRules: number;
    readonly passed: number;
    readonly failed: number;
    readonly warnings: number;
  };
}

function ok(total: number, warnings: number): ValidationResult {
  return { status: "Valid", violations: [], summary: { totalRules: total, passed: total - warnings, failed: 0, warnings } };
}

function fail(v: ValidationViolation[], total: number): ValidationResult {
  const errors = v.filter((x) => x.severity === "Error").length;
  const warnings = v.filter((x) => x.severity === "Warning").length;
  return { status: errors > 0 ? "Invalid" : "Valid", violations: v, summary: { totalRules: total, passed: total - errors - warnings, failed: errors, warnings } };
}

function err(ruleId: string, message: string, ctx?: Record<string, unknown>): ValidationViolation {
  return { ruleId, severity: "Error", message, context: ctx };
}

function warn(ruleId: string, message: string): ValidationViolation {
  return { ruleId, severity: "Warning", message };
}

function info(ruleId: string, message: string): ValidationViolation {
  return { ruleId, severity: "Info", message };
}

// ─── 1. Manifest Validation (PmV) ───────────────────────────

export function validateManifestLayer(manifest: PluginManifest, installedIds: string[]): ValidationResult {
  const v: ValidationViolation[] = [];
  const total = 17;

  if (manifest.id.length === 0) v.push(err("PmV-001", "id must be a non-empty string"));
  if (manifest.name.length === 0) v.push(err("PmV-002", "name must be a non-empty string"));
  if (!/^\d+\.\d+\.\d+$/.test(manifest.version)) v.push(err("PmV-003", "version must be a valid semver"));
  if (!["domain", "engine", "service", "widget"].includes(manifest.type)) v.push(err("PmV-004", "type must be domain/engine/service/widget"));
  if (manifest.description.length === 0) v.push(err("PmV-005", "description must be non-empty"));
  if (manifest.author.length === 0) v.push(err("PmV-006", "author must be non-empty"));
  if (!/^\d+\.\d+\.\d+$/.test(manifest.platform.minVersion)) v.push(err("PmV-007", "platform.minVersion must be valid semver"));
  if (!/^\d+\.\d+\.\d+$/.test(manifest.platform.maxVersion)) v.push(err("PmV-008", "platform.maxVersion must be valid semver"));
  if (manifest.platform.minVersion > manifest.platform.maxVersion) v.push(err("PmV-009", "minVersion must be <= maxVersion"));
  if (manifest.platform.minVersion > PLATFORM_VERSION) v.push(err("PmV-010", "Plugin requires platform version beyond current"));
  if (manifest.platform.maxVersion < PLATFORM_VERSION) v.push(err("PmV-011", "Plugin requires platform version below current"));
  if (manifest.entryPoint.length === 0) v.push(err("PmV-012", "entryPoint must be non-empty"));
  for (const cap of manifest.capabilities) {
    if (!VALID_CAPABILITIES.includes(cap)) { v.push(err("PmV-013", `Invalid capability: "${cap}"`)); break; }
  }
  if (!Array.isArray(manifest.dependencies)) v.push(err("PmV-014", "dependencies must be an array"));
  if (typeof manifest.permissions !== "object") v.push(err("PmV-015", "permissions must be an object"));
  if (installedIds.includes(manifest.id)) v.push(err("PmV-016", `Plugin "${manifest.id}" is already installed`));
  if (manifest.license !== undefined && manifest.license.length > 0 && !/^[A-Za-z0-9\-\.]+$/.test(manifest.license)) v.push(warn("PmV-017", "license should be a valid SPDX identifier"));

  if (v.some((x) => x.severity === "Error")) return fail(v, total);
  return ok(total, v.length);
}

// ─── 2. Capability Validation (PcV) ─────────────────────────

export function validateCapabilities(requested: CapabilityName[], granted: CapabilityName[]): ValidationResult {
  const v: ValidationViolation[] = [];
  const total = 5;

  for (const cap of requested) {
    if (!VALID_CAPABILITIES.includes(cap)) v.push(err("PcV-001", `Invalid capability: "${cap}"`));
  }
  for (const cap of granted) {
    if (!requested.includes(cap)) v.push(err("PcV-003", `Granted capability "${cap}" not in requested`));
  }
  if (v.some((x) => x.severity === "Error")) return fail(v, total);
  return ok(total, v.length);
}

// ─── 3. Dependency Validation (PdV) ─────────────────────────

export function validateDependencies(
  dependencies: DependencyDescriptor[],
  installedIds: string[],
  _installedVersions: Map<string, string>,
): ValidationResult {
  const v: ValidationViolation[] = [];
  const total = 8;

  for (const dep of dependencies) {
    if (dep.pluginId.length === 0) v.push(err("PdV-001", "dependency pluginId must be non-empty"));
    if (dep.versionRange.length === 0) v.push(err("PdV-002", "dependency versionRange must be non-empty"));
    if (dep.required && !installedIds.includes(dep.pluginId)) {
      v.push(err("PdV-003", `Required dependency "${dep.pluginId}" is not installed`));
    }
    if (!dep.required && !installedIds.includes(dep.pluginId)) {
      v.push(info("PdV-005", `Optional dependency "${dep.pluginId}" is not installed`));
    }
  }

  if (v.some((x) => x.severity === "Error")) return fail(v, total);
  return ok(total, v.length);
}

// ─── 4. Configuration Validation (PkV) ──────────────────────

export function validateConfiguration(config: Record<string, unknown>): ValidationResult {
  const v: ValidationViolation[] = [];
  const total = 2;

  try {
    JSON.stringify(config);
  } catch {
    v.push(err("PkV-001", "Configuration values must be JSON-serializable"));
  }

  if (v.some((x) => x.severity === "Error")) return fail(v, total);
  return ok(total, v.length);
}

// ─── 5. Interface Validation (PiV) ──────────────────────────

const BASE_METHODS = ["init", "activate", "deactivate", "suspend", "resume", "shutdown", "getInfo"];
const TYPE_METHODS: Record<string, string[]> = {
  domain: ["getRegisteredTypes"],
  engine: ["getCapabilities"],
  service: ["getServiceInterface"],
  widget: ["render", "destroy"],
};

export function validateInterface(pluginExports: Record<string, unknown>, type: string): ValidationResult {
  const v: ValidationViolation[] = [];
  const total = 7 + (TYPE_METHODS[type]?.length ?? 0);

  for (const method of BASE_METHODS) {
    if (typeof pluginExports[method] !== "function") {
      v.push(err(`PiV-00${BASE_METHODS.indexOf(method) + 1}`, `Plugin must export a "${method}" method`));
    }
  }

  const typeMethods = TYPE_METHODS[type] ?? [];
  for (const method of typeMethods) {
    if (typeof pluginExports[method] !== "function") {
      v.push(err("PiV-008", `Plugin type "${type}" must export "${method}" method`));
    }
  }

  if (v.some((x) => x.severity === "Error")) return fail(v, total);
  return ok(total, v.length);
}

// ─── 6. Runtime Validation (PrV) ────────────────────────────

const VALID_STATES: PluginState[] = ["installed", "loaded", "initialized", "active", "suspended", "deactivated", "uninstalled"];

export function validateRuntimeState(state: PluginState): ValidationResult {
  const total = 1;
  if (!VALID_STATES.includes(state)) {
    return fail([err("PrV-001", `Invalid state: "${state}"`)], total);
  }
  return ok(total, 0);
}
