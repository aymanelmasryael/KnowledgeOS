/**
 * Capability Negotiation
 *
 * @see specs/Plugin-Runtime-Specification.md §7
 * @see specs/Plugin-Data-Model-Specification.md §5
 */

import type { CapabilityDescriptor, CapabilityName, PermissionModel } from "./types.js";
import { CAPABILITY_CATEGORIES, VALID_CAPABILITIES } from "./types.js";

// ─── Capability Negotiation ──────────────────────────────────

export function negotiateCapabilities(
  requested: CapabilityName[],
): { granted: CapabilityDescriptor[]; denied: CapabilityDescriptor[] } {
  const granted: CapabilityDescriptor[] = [];
  const denied: CapabilityDescriptor[] = [];
  const now = new Date().toISOString();

  for (const cap of requested) {
    if (!VALID_CAPABILITIES.includes(cap)) continue;

    const category = CAPABILITY_CATEGORIES[cap];
    const descriptor: CapabilityDescriptor = {
      name: cap,
      category,
      description: cap,
      granted: true,
      grantedAt: now,
    };
    granted.push(descriptor);
  }

  return { granted, denied };
}

// ─── Permission Derivation ───────────────────────────────────

export function derivePermissions(grantedCaps: CapabilityDescriptor[]): PermissionModel {
  const granted = new Set(
    grantedCaps.filter((c) => c.granted).map((c) => c.name),
  );

  return {
    graph: {
      read: granted.has("graph:read"),
      write: granted.has("graph:write"),
      traverse: granted.has("graph:traverse"),
    },
    runtime: {
      create: granted.has("runtime:create"),
      read: granted.has("runtime:read"),
      update: granted.has("runtime:update"),
      delete: granted.has("runtime:delete"),
    },
    search: {
      query: granted.has("search:query"),
      index: granted.has("search:index"),
    },
    persistence: {
      read: granted.has("persistence:read"),
      write: granted.has("persistence:write"),
    },
    event: {
      publish: granted.has("event:publish"),
      subscribe: granted.has("event:subscribe"),
    },
    ui: {
      render: granted.has("ui:render"),
      interact: granted.has("ui:interact"),
    },
  };
}

// ─── Capability Check ────────────────────────────────────────

export function hasCapability(permissions: PermissionModel, capability: CapabilityName): boolean {
  const [sub, op] = capability.split(":") as [string, string];
  const subsystem = permissions[sub as keyof PermissionModel] as Record<string, boolean> | undefined;
  if (subsystem === undefined) return false;
  return subsystem[op] === true;
}
