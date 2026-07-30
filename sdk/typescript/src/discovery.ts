/**
 * KnowledgeOS TypeScript SDK — Discovery
 *
 * Consumes the self-describing API (api.describe()) to build SDK knowledge
 * of operations, metadata, capabilities, and error catalog.
 */

import type { SDKTransport } from "./transport";
import { DiscoveryError } from "./errors";

// ─── Discovery Models ────────────────────────────────────────

export interface PlatformInfo {
  readonly name: string;
  readonly version: string;
  readonly description: string;
  readonly capabilities: string[];
}

export interface OperationInfo {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly kind: string;
  readonly version: string;
  readonly description: string;
  readonly permissions: string[];
  readonly idempotent: boolean;
  readonly deprecated: boolean;
  readonly experimental: boolean;
}

export interface ContractInfo {
  readonly operationId: string;
  readonly inputSchema: Record<string, unknown>;
  readonly outputSchema: Record<string, unknown>;
}

export interface ErrorCatalogEntry {
  readonly code: string;
  readonly name: string;
  readonly category: string;
  readonly severity: string;
  readonly recoverable: boolean;
  readonly retryable: boolean;
  readonly description: string;
}

export interface PlatformDescription {
  readonly platform: PlatformInfo;
  readonly operations: OperationInfo[];
  readonly contracts: ContractInfo[];
  readonly errorCatalog: ErrorCatalogEntry[];
}

// ─── Discovery Service ───────────────────────────────────────

export interface DiscoveryService {
  describe(): Promise<PlatformDescription>;
  getOperation(id: string): Promise<OperationInfo | null>;
  getOperationsByCategory(category: string): Promise<OperationInfo[]>;
  getErrorInfo(code: string): Promise<ErrorCatalogEntry | null>;
}

export class DefaultDiscoveryService implements DiscoveryService {
  private _transport: SDKTransport;
  private _cached: PlatformDescription | null = null;

  constructor(transport: SDKTransport) {
    this._transport = transport;
  }

  async describe(): Promise<PlatformDescription> {
    if (this._cached) return this._cached;

    const response = await this._transport.execute<PlatformDescription>("GET", "/system/describe");
    if (!response.success || !response.data) {
      throw new DiscoveryError("Failed to describe platform");
    }

    this._cached = response.data;
    return this._cached;
  }

  async getOperation(id: string): Promise<OperationInfo | null> {
    const platform = await this.describe();
    return platform.operations.find((op) => op.id === id) ?? null;
  }

  async getOperationsByCategory(category: string): Promise<OperationInfo[]> {
    const platform = await this.describe();
    return platform.operations.filter((op) => op.category === category);
  }

  async getErrorInfo(code: string): Promise<ErrorCatalogEntry | null> {
    const platform = await this.describe();
    return platform.errorCatalog.find((entry) => entry.code === code) ?? null;
  }

  clearCache(): void {
    this._cached = null;
  }
}
