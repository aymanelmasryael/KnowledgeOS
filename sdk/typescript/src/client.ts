/**
 * KnowledgeOS TypeScript SDK — Client
 *
 * Main entry point — thin facade over the SDK transport layer.
 * No business logic, no re-validation, no contract duplication.
 */

import type { SDKConfig } from "./types";
import type { TransportAdapter } from "./transport";
import { DefaultSDKTransport } from "./transport";
import {
  KnowledgeOperations,
  GraphOperations,
  SearchOperations,
  EventOperations,
  SystemOperations,
} from "./operations";
import { DefaultDiscoveryService } from "./discovery";
import { DefaultVersionManager } from "./versioning";
import { KnowledgeClientBuilder } from "./builder";

// ─── KnowledgeClient ─────────────────────────────────────────

export class KnowledgeClient {
  private _config: SDKConfig;
  private _transport: DefaultSDKTransport;
  private _knowledge: KnowledgeOperations;
  private _graph: GraphOperations;
  private _search: SearchOperations;
  private _events: EventOperations;
  private _system: SystemOperations;
  private _discovery: DefaultDiscoveryService;
  private _versionManager: DefaultVersionManager;

  constructor(config: SDKConfig, adapter?: TransportAdapter) {
    this._config = config;
    this._transport = new DefaultSDKTransport(config, adapter);
    this._knowledge = new KnowledgeOperations(this._transport);
    this._graph = new GraphOperations(this._transport);
    this._search = new SearchOperations(this._transport);
    this._events = new EventOperations(this._transport);
    this._system = new SystemOperations(this._transport);
    this._discovery = new DefaultDiscoveryService(this._transport);
    this._versionManager = new DefaultVersionManager(
      {
        strategy: "fixed",
        preferredVersion: config.version,
        fallbackVersion: config.version,
      },
      this._transport,
    );
  }

  // ── Static Builder ────────────────────────────────────────

  static builder(): KnowledgeClientBuilder {
    return new KnowledgeClientBuilder();
  }

  // ── Operation Domains ─────────────────────────────────────

  knowledge(): KnowledgeOperations {
    return this._knowledge;
  }

  graph(): GraphOperations {
    return this._graph;
  }

  search(): SearchOperations {
    return this._search;
  }

  events(): EventOperations {
    return this._events;
  }

  system(): SystemOperations {
    return this._system;
  }

  // ── Discovery ─────────────────────────────────────────────

  discovery(): DefaultDiscoveryService {
    return this._discovery;
  }

  // ── Version Management ────────────────────────────────────

  version(): DefaultVersionManager {
    return this._versionManager;
  }

  async useVersion(version: string): Promise<void> {
    this._versionManager.setVersion(version);
  }

  // ── Config Access ─────────────────────────────────────────

  get config(): SDKConfig {
    return this._config;
  }
}
