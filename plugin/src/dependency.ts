/**
 * Dependency Resolution
 *
 * Topological sort with cycle detection.
 *
 * @see specs/Plugin-Runtime-Specification.md §8
 */

import type { DependencyDescriptor } from "./types.js";
import { pluginError } from "./errors.js";
import type { PluginError } from "./errors.js";

// ─── Dependency Graph Node ───────────────────────────────────

interface DepNode {
  pluginId: string;
  dependencies: DependencyDescriptor[];
}

// ─── Resolution Result ───────────────────────────────────────

export type ResolutionResult =
  | { resolved: true; loadOrder: string[] }
  | { resolved: false; error: PluginError };

// ─── Resolve Dependencies ────────────────────────────────────

export function resolveDependencies(
  plugins: DepNode[],
): ResolutionResult {
  const graph = new Map<string, string[]>();
  for (const p of plugins) {
    graph.set(
      p.pluginId,
      p.dependencies
        .filter((d) => d.required)
        .map((d) => d.pluginId),
    );
  }

  // Check for self-dependency
  for (const [id, deps] of graph) {
    if (deps.includes(id)) {
      return {
        resolved: false,
        error: pluginError("CIRCULAR_DEPENDENCY", `Plugin "${id}" depends on itself`),
      };
    }
  }

  // Topological sort (Kahn's algorithm)
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();

  for (const id of graph.keys()) {
    inDegree.set(id, 0);
    adj.set(id, []);
  }

  for (const [id, deps] of graph) {
    for (const dep of deps) {
      if (!graph.has(dep)) continue;
      adj.get(dep)!.push(id);
      inDegree.set(id, (inDegree.get(id) ?? 0) + 1);
    }
  }

  const queue: string[] = [];
  for (const [id, degree] of inDegree) {
    if (degree === 0) queue.push(id);
  }

  const sorted: string[] = [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    sorted.push(current);
    for (const neighbor of adj.get(current) ?? []) {
      const newDegree = (inDegree.get(neighbor) ?? 1) - 1;
      inDegree.set(neighbor, newDegree);
      if (newDegree === 0) queue.push(neighbor);
    }
  }

  if (sorted.length !== graph.size) {
    return {
      resolved: false,
      error: pluginError("CIRCULAR_DEPENDENCY", "Circular dependency chain detected"),
    };
  }

  return { resolved: true, loadOrder: sorted };
}

// ─── Version Compatibility ───────────────────────────────────

export function satisfiesVersion(version: string, range: string): boolean {
  const match = range.match(/^([><=]+)\s*(\d+\.\d+\.\d+)$/);
  if (match === null) return true;
  const [, operator, target] = match;
  if (operator === undefined || target === undefined) return true;
  const cmp = compareSemver(version, target);
  switch (operator) {
    case ">=": return cmp >= 0;
    case "<=": return cmp <= 0;
    case ">": return cmp > 0;
    case "<": return cmp < 0;
    case "=": return cmp === 0;
    default: return true;
  }
}

function compareSemver(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] ?? 0) > (pb[i] ?? 0)) return 1;
    if ((pa[i] ?? 0) < (pb[i] ?? 0)) return -1;
  }
  return 0;
}
