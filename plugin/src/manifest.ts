/**
 * Manifest Parser & Validator
 *
 * @see specs/Plugin-Data-Model-Specification.md §4
 * @see specs/Plugin-Validation-Specification.md §5
 */

import type { PluginManifest, PlatformCompatibility, CapabilityName } from "./types.js";
import { VALID_CAPABILITIES, PLATFORM_VERSION } from "./types.js";
import { pluginError } from "./errors.js";
import type { PluginError } from "./errors.js";

// ─── Manifest Validation ─────────────────────────────────────

export function validateManifest(
  manifest: Partial<PluginManifest>,
): { valid: true; manifest: PluginManifest } | { valid: false; error: PluginError } {
  if (typeof manifest.id !== "string" || manifest.id.length === 0) {
    return { valid: false, error: pluginError("INVALID_MANIFEST", "Manifest id must be a non-empty string") };
  }
  if (typeof manifest.name !== "string" || manifest.name.length === 0) {
    return { valid: false, error: pluginError("INVALID_MANIFEST", "Manifest name must be a non-empty string") };
  }
  if (typeof manifest.version !== "string" || !isValidSemver(manifest.version)) {
    return { valid: false, error: pluginError("INVALID_MANIFEST", `Invalid version: "${manifest.version}"`) };
  }
  if (manifest.type !== "domain" && manifest.type !== "engine" && manifest.type !== "service" && manifest.type !== "widget") {
    return { valid: false, error: pluginError("INVALID_MANIFEST", `Invalid type: "${manifest.type}"`) };
  }
  if (typeof manifest.description !== "string" || manifest.description.length === 0) {
    return { valid: false, error: pluginError("INVALID_MANIFEST", "Manifest description must be a non-empty string") };
  }
  if (typeof manifest.author !== "string" || manifest.author.length === 0) {
    return { valid: false, error: pluginError("INVALID_MANIFEST", "Manifest author must be a non-empty string") };
  }
  if (manifest.platform === undefined) {
    return { valid: false, error: pluginError("INVALID_MANIFEST", "Manifest platform compatibility is required") };
  }
  if (!isValidSemver(manifest.platform.minVersion) || !isValidSemver(manifest.platform.maxVersion)) {
    return { valid: false, error: pluginError("INVALID_MANIFEST", "Invalid platform version range") };
  }
  if (manifest.platform.minVersion > manifest.platform.maxVersion) {
    return { valid: false, error: pluginError("INVALID_MANIFEST", "platform.minVersion must be <= platform.maxVersion") };
  }
  if (manifest.capabilities === undefined || !Array.isArray(manifest.capabilities)) {
    return { valid: false, error: pluginError("INVALID_MANIFEST", "Manifest capabilities must be an array") };
  }
  for (const cap of manifest.capabilities) {
    if (!VALID_CAPABILITIES.includes(cap as CapabilityName)) {
      return { valid: false, error: pluginError("INVALID_MANIFEST", `Invalid capability: "${cap}"`) };
    }
  }
  if (typeof manifest.entryPoint !== "string" || manifest.entryPoint.length === 0) {
    return { valid: false, error: pluginError("INVALID_MANIFEST", "Manifest entryPoint must be a non-empty string") };
  }
  if (manifest.permissions === undefined) {
    return { valid: false, error: pluginError("INVALID_MANIFEST", "Manifest permissions are required") };
  }

  return {
    valid: true,
    manifest: manifest as PluginManifest,
  };
}

// ─── Platform Compatibility Check ────────────────────────────

export function checkPlatformCompatibility(
  platform: PlatformCompatibility,
): { compatible: boolean; error?: PluginError } {
  if (platform.minVersion > PLATFORM_VERSION) {
    return {
      compatible: false,
      error: pluginError("PLATFORM_INCOMPATIBLE", `Plugin requires platform >= ${platform.minVersion}, current is ${PLATFORM_VERSION}`),
    };
  }
  if (platform.maxVersion < PLATFORM_VERSION) {
    return {
      compatible: false,
      error: pluginError("PLATFORM_INCOMPATIBLE", `Plugin requires platform <= ${platform.maxVersion}, current is ${PLATFORM_VERSION}`),
    };
  }
  return { compatible: true };
}

// ─── Helpers ─────────────────────────────────────────────────

function isValidSemver(version: string): boolean {
  return /^\d+\.\d+\.\d+$/.test(version);
}
