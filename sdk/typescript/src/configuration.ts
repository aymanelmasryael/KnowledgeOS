/**
 * KnowledgeOS TypeScript SDK — Configuration
 *
 * SDK configuration management — immutable config objects, builder pattern.
 */

import type { SDKConfig, AuthConfig, RetryConfig, VersionConfig } from "./types";
import { ConfigurationError } from "./errors";

// ─── Defaults ────────────────────────────────────────────────

const DEFAULT_TIMEOUT = 30000;
const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_BASE_DELAY_MS = 100;
const DEFAULT_MAX_DELAY_MS = 10000;
const DEFAULT_BACKOFF_MULTIPLIER = 2;
const DEFAULT_FALLBACK_VERSION = "v1";

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: DEFAULT_MAX_RETRIES,
  baseDelayMs: DEFAULT_BASE_DELAY_MS,
  maxDelayMs: DEFAULT_MAX_DELAY_MS,
  backoffMultiplier: DEFAULT_BACKOFF_MULTIPLIER,
  retryableErrors: [
    "NETWORK_ERROR",
    "TIMEOUT",
    "RATE_LIMITED",
    "SERVICE_UNAVAILABLE",
  ],
};

const DEFAULT_AUTH_CONFIG: AuthConfig = {
  method: "token",
  token: null,
  apiKey: null,
  scopes: [],
};

// ─── Configuration Builder ───────────────────────────────────

export class SDKConfigurationBuilder {
  private _endpoint: string | null = null;
  private _version: VersionConfig = {
    strategy: "fixed",
    preferredVersion: null,
    fallbackVersion: DEFAULT_FALLBACK_VERSION,
  };
  private _auth: AuthConfig = { ...DEFAULT_AUTH_CONFIG };
  private _timeout: number = DEFAULT_TIMEOUT;
  private _retry: RetryConfig = { ...DEFAULT_RETRY_CONFIG };
  private _metadata: Record<string, unknown> = {};

  endpoint(url: string): SDKConfigurationBuilder {
    this._endpoint = url;
    return this;
  }

  version(config: VersionConfig): SDKConfigurationBuilder {
    this._version = config;
    return this;
  }

  fixedVersion(v: string): SDKConfigurationBuilder {
    this._version = { strategy: "fixed", preferredVersion: v, fallbackVersion: v };
    return this;
  }

  latestVersion(): SDKConfigurationBuilder {
    this._version = { strategy: "latest", preferredVersion: null, fallbackVersion: "latest" };
    return this;
  }

  negotiateVersion(): SDKConfigurationBuilder {
    this._version = { strategy: "negotiate", preferredVersion: null, fallbackVersion: DEFAULT_FALLBACK_VERSION };
    return this;
  }

  authentication(auth: AuthConfig): SDKConfigurationBuilder {
    this._auth = auth;
    return this;
  }

  tokenAuth(token: string): SDKConfigurationBuilder {
    this._auth = { method: "token", token, apiKey: null, scopes: [] };
    return this;
  }

  apiKeyAuth(apiKey: string): SDKConfigurationBuilder {
    this._auth = { method: "api_key", token: null, apiKey, scopes: [] };
    return this;
  }

  timeout(ms: number): SDKConfigurationBuilder {
    if (ms <= 0) throw new ConfigurationError("Timeout must be positive");
    this._timeout = ms;
    return this;
  }

  retries(config: Partial<RetryConfig>): SDKConfigurationBuilder {
    this._retry = { ...this._retry, ...config };
    return this;
  }

  maxRetries(n: number): SDKConfigurationBuilder {
    if (n < 0) throw new ConfigurationError("Max retries must be non-negative");
    this._retry = { ...this._retry, maxRetries: n };
    return this;
  }

  metadata(data: Record<string, unknown>): SDKConfigurationBuilder {
    this._metadata = { ...this._metadata, ...data };
    return this;
  }

  build(): SDKConfig {
    if (!this._endpoint) {
      throw new ConfigurationError("Endpoint is required");
    }
    return Object.freeze({
      endpoint: this._endpoint,
      version: this._version.preferredVersion ?? this._version.fallbackVersion,
      authentication: this._auth.token || this._auth.apiKey ? this._auth : null,
      timeout: this._timeout,
      retries: Object.freeze(this._retry),
      transport: "sdk",
      metadata: Object.freeze(this._metadata),
    });
  }
}

// ─── Helper ──────────────────────────────────────────────────

export function createDefaultConfig(endpoint: string): SDKConfig {
  return new SDKConfigurationBuilder()
    .endpoint(endpoint)
    .build();
}
