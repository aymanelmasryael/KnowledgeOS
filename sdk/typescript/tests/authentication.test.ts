/**
 * KnowledgeOS TypeScript SDK — Authentication Tests
 */

import { describe, it, expect } from "vitest";
import {
  generateAuthHeaders,
  validateAuthConfig,
  StaticTokenProvider,
} from "../src/authentication";
import { AuthenticationError } from "../src/errors";

describe("generateAuthHeaders", () => {
  it("returns empty for null config", () => {
    expect(generateAuthHeaders(null)).toEqual({});
  });

  it("generates Bearer token header", () => {
    const headers = generateAuthHeaders({
      method: "token",
      token: "my-token",
      apiKey: null,
      scopes: [],
    });
    expect(headers).toEqual({ Authorization: "Bearer my-token" });
  });

  it("generates API key header", () => {
    const headers = generateAuthHeaders({
      method: "api_key",
      token: null,
      apiKey: "my-key",
      scopes: [],
    });
    expect(headers).toEqual({ "X-API-Key": "my-key" });
  });

  it("returns empty when no token and no apiKey", () => {
    const headers = generateAuthHeaders({
      method: "token",
      token: null,
      apiKey: null,
      scopes: [],
    });
    expect(headers).toEqual({});
  });

  it("prefers token over apiKey", () => {
    const headers = generateAuthHeaders({
      method: "token",
      token: "my-token",
      apiKey: "my-key",
      scopes: [],
    });
    expect(headers).toEqual({ Authorization: "Bearer my-token" });
  });
});

describe("validateAuthConfig", () => {
  it("passes for valid token auth", () => {
    expect(() =>
      validateAuthConfig({ method: "token", token: "t", apiKey: null, scopes: [] })
    ).not.toThrow();
  });

  it("throws for token auth without token", () => {
    expect(() =>
      validateAuthConfig({ method: "token", token: null, apiKey: null, scopes: [] })
    ).toThrow(AuthenticationError);
  });

  it("throws for api_key auth without apiKey", () => {
    expect(() =>
      validateAuthConfig({ method: "api_key", token: null, apiKey: null, scopes: [] })
    ).toThrow(AuthenticationError);
  });

  it("passes for valid api_key auth", () => {
    expect(() =>
      validateAuthConfig({ method: "api_key", token: null, apiKey: "k", scopes: [] })
    ).not.toThrow();
  });

  it("throws for oauth2 without token", () => {
    expect(() =>
      validateAuthConfig({ method: "oauth2", token: null, apiKey: null, scopes: [] })
    ).toThrow(AuthenticationError);
  });

  it("throws for basic without token", () => {
    expect(() =>
      validateAuthConfig({ method: "basic", token: null, apiKey: null, scopes: [] })
    ).toThrow(AuthenticationError);
  });
});

describe("StaticTokenProvider", () => {
  it("returns token", async () => {
    const provider = new StaticTokenProvider("test-token");
    expect(await provider.getToken()).toBe("test-token");
  });

  it("is never expired", () => {
    const provider = new StaticTokenProvider("test-token");
    expect(provider.isExpired()).toBe(false);
  });

  it("refresh returns same token", async () => {
    const provider = new StaticTokenProvider("test-token");
    expect(await provider.refresh()).toBe("test-token");
  });
});
