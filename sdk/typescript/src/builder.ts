/**
 * KnowledgeOS TypeScript SDK — Builder
 *
 * Fluent builder for constructing a KnowledgeClient.
 */

import type { SDKConfig, AuthConfig, RetryConfig, VersionConfig } from "./types";
import { SDKConfigurationBuilder } from "./configuration";

// ─── KnowledgeClient Builder ─────────────────────────────────

export class KnowledgeClientBuilder {
  private _configBuilder: SDKConfigurationBuilder;

  constructor() {
    this._configBuilder = new SDKConfigurationBuilder();
  }

  endpoint(url: string): KnowledgeClientBuilder {
    this._configBuilder.endpoint(url);
    return this;
  }

  version(config: VersionConfig): KnowledgeClientBuilder {
    this._configBuilder.version(config);
    return this;
  }

  fixedVersion(v: string): KnowledgeClientBuilder {
    this._configBuilder.fixedVersion(v);
    return this;
  }

  latestVersion(): KnowledgeClientBuilder {
    this._configBuilder.latestVersion();
    return this;
  }

  negotiateVersion(): KnowledgeClientBuilder {
    this._configBuilder.negotiateVersion();
    return this;
  }

  authentication(auth: AuthConfig): KnowledgeClientBuilder {
    this._configBuilder.authentication(auth);
    return this;
  }

  tokenAuth(token: string): KnowledgeClientBuilder {
    this._configBuilder.tokenAuth(token);
    return this;
  }

  apiKeyAuth(apiKey: string): KnowledgeClientBuilder {
    this._configBuilder.apiKeyAuth(apiKey);
    return this;
  }

  timeout(ms: number): KnowledgeClientBuilder {
    this._configBuilder.timeout(ms);
    return this;
  }

  maxRetries(n: number): KnowledgeClientBuilder {
    this._configBuilder.maxRetries(n);
    return this;
  }

  retries(config: Partial<RetryConfig>): KnowledgeClientBuilder {
    this._configBuilder.retries(config);
    return this;
  }

  metadata(data: Record<string, unknown>): KnowledgeClientBuilder {
    this._configBuilder.metadata(data);
    return this;
  }

  build(): SDKConfig {
    return this._configBuilder.build();
  }
}
