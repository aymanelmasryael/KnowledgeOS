/**
 * KnowledgeOS TypeScript SDK — Authentication
 *
 * Manages auth state and injects auth headers into requests.
 * Thin layer over the API AuthenticationContext.
 */

import type { AuthConfig } from "./types";
import { AuthenticationError } from "./errors";

// ─── Auth Header Generator ───────────────────────────────────

export interface AuthHeaders {
  readonly [key: string]: string;
}

export function generateAuthHeaders(config: AuthConfig | null): AuthHeaders {
  if (!config) return {};
  if (config.token) {
    return { Authorization: `Bearer ${config.token}` };
  }
  if (config.apiKey) {
    return { "X-API-Key": config.apiKey };
  }
  return {};
}

// ─── Auth Validator ──────────────────────────────────────────

export function validateAuthConfig(config: AuthConfig): void {
  if (config.method === "token" && !config.token) {
    throw new AuthenticationError("Token authentication requires a token");
  }
  if (config.method === "api_key" && !config.apiKey) {
    throw new AuthenticationError("API key authentication requires an API key");
  }
  if (config.method === "oauth2" && !config.token) {
    throw new AuthenticationError("OAuth2 authentication requires a token");
  }
  if (config.method === "basic" && !config.token) {
    throw new AuthenticationError("Basic authentication requires credentials");
  }
}

// ─── Token Refresh Interface ─────────────────────────────────

export interface TokenProvider {
  getToken(): Promise<string>;
  isExpired(): boolean;
  refresh(): Promise<string>;
}

// ─── Static Token ────────────────────────────────────────────

export class StaticTokenProvider implements TokenProvider {
  private _token: string;

  constructor(token: string) {
    this._token = token;
  }

  async getToken(): Promise<string> {
    return this._token;
  }

  isExpired(): boolean {
    return false;
  }

  async refresh(): Promise<string> {
    return this._token;
  }
}
