/**
 * KnowledgeOS TypeScript SDK — Version Negotiation
 *
 * Handles version negotiation between SDK and API.
 * Supports: fixed, negotiate, latest strategies.
 */

import type { VersionConfig, SDKVersion } from "./types";
import type { SDKTransport } from "./transport";
import { VersionError } from "./errors";

// ─── Version Manager ─────────────────────────────────────────

export interface VersionManager {
  readonly currentVersion: SDKVersion;
  readonly availableVersions: SDKVersion[];
  negotiate(): Promise<SDKVersion>;
  setVersion(version: SDKVersion): void;
  supportsVersion(version: SDKVersion): boolean;
}

export class DefaultVersionManager implements VersionManager {
  private _currentVersion: SDKVersion;
  private _availableVersions: SDKVersion[] = [];
  private _config: VersionConfig;
  private _transport: SDKTransport;

  constructor(config: VersionConfig, transport: SDKTransport) {
    this._config = config;
    this._transport = transport;
    this._currentVersion = config.preferredVersion ?? config.fallbackVersion;
  }

  get currentVersion(): SDKVersion {
    return this._currentVersion;
  }

  get availableVersions(): SDKVersion[] {
    return [...this._availableVersions];
  }

  async negotiate(): Promise<SDKVersion> {
    switch (this._config.strategy) {
      case "fixed":
        return this._fixedStrategy();
      case "negotiate":
        return this._negotiateStrategy();
      case "latest":
        return this._latestStrategy();
      default:
        throw new VersionError(`Unknown version strategy: ${String(this._config.strategy)}`);
    }
  }

  setVersion(version: SDKVersion): void {
    this._currentVersion = version;
  }

  supportsVersion(version: SDKVersion): boolean {
    return this._availableVersions.includes(version);
  }

  private async _fixedStrategy(): Promise<SDKVersion> {
    return this._currentVersion;
  }

  private async _negotiateStrategy(): Promise<SDKVersion> {
    try {
      const response = await this._transport.execute<{ versions: string[] }>("GET", "/system/versions");
      if (response.success && response.data) {
        this._availableVersions = response.data.versions;
        if (this._availableVersions.includes(this._currentVersion)) {
          return this._currentVersion;
        }
        const firstVersion = this._availableVersions[0];
        if (firstVersion !== undefined) {
          this._currentVersion = firstVersion;
          return this._currentVersion;
        }
      }
    } catch {
      // Fall through to fallback
    }
    return this._config.fallbackVersion;
  }

  private async _latestStrategy(): Promise<SDKVersion> {
    try {
      const response = await this._transport.execute<{ versions: string[] }>("GET", "/system/versions");
      if (response.success && response.data) {
        this._availableVersions = response.data.versions;
        const lastVersion = this._availableVersions[this._availableVersions.length - 1];
        if (lastVersion !== undefined) {
          this._currentVersion = lastVersion;
          return this._currentVersion;
        }
      }
    } catch {
      // Fall through to fallback
    }
    return this._config.fallbackVersion;
  }
}

// ─── Version Validation ──────────────────────────────────────

export function isValidVersion(version: string): boolean {
  return /^v\d+(\.\d+(\.\d+)?)?$/.test(version);
}

export function compareVersions(a: string, b: string): -1 | 0 | 1 {
  const partsA = a.replace("v", "").split(".").map(Number);
  const partsB = b.replace("v", "").split(".").map(Number);
  const maxLen = Math.max(partsA.length, partsB.length);

  for (let i = 0; i < maxLen; i++) {
    const numA = partsA[i] ?? 0;
    const numB = partsB[i] ?? 0;
    if (numA < numB) return -1;
    if (numA > numB) return 1;
  }
  return 0;
}
