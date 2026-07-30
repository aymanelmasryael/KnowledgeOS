/**
 * KnowledgeOS TypeScript SDK — Configuration Tests
 */

import { describe, it, expect } from "vitest";
import { SDKConfigurationBuilder, createDefaultConfig } from "../src/configuration";
import { ConfigurationError } from "../src/errors";

describe("SDKConfigurationBuilder", () => {
  it("builds config with endpoint", () => {
    const config = new SDKConfigurationBuilder()
      .endpoint("http://localhost:3000")
      .build();
    expect(config.endpoint).toBe("http://localhost:3000");
    expect(config.timeout).toBe(30000);
    expect(config.version).toBe("v1");
    expect(config.authentication).toBeNull();
  });

  it("throws when no endpoint", () => {
    expect(() => new SDKConfigurationBuilder().build()).toThrow(ConfigurationError);
  });

  it("sets token auth", () => {
    const config = new SDKConfigurationBuilder()
      .endpoint("http://localhost:3000")
      .tokenAuth("my-token")
      .build();
    expect(config.authentication).not.toBeNull();
    expect(config.authentication!.method).toBe("token");
    expect(config.authentication!.token).toBe("my-token");
  });

  it("sets api key auth", () => {
    const config = new SDKConfigurationBuilder()
      .endpoint("http://localhost:3000")
      .apiKeyAuth("my-key")
      .build();
    expect(config.authentication).not.toBeNull();
    expect(config.authentication!.method).toBe("api_key");
    expect(config.authentication!.apiKey).toBe("my-key");
  });

  it("sets custom auth", () => {
    const config = new SDKConfigurationBuilder()
      .endpoint("http://localhost:3000")
      .authentication({ method: "oauth2", token: "oauth-token", apiKey: null, scopes: ["read"] })
      .build();
    expect(config.authentication!.method).toBe("oauth2");
    expect(config.authentication!.scopes).toEqual(["read"]);
  });

  it("sets timeout", () => {
    const config = new SDKConfigurationBuilder()
      .endpoint("http://localhost:3000")
      .timeout(5000)
      .build();
    expect(config.timeout).toBe(5000);
  });

  it("throws on negative timeout", () => {
    expect(() =>
      new SDKConfigurationBuilder().endpoint("http://localhost:3000").timeout(-1).build()
    ).toThrow(ConfigurationError);
  });

  it("sets fixed version", () => {
    const config = new SDKConfigurationBuilder()
      .endpoint("http://localhost:3000")
      .fixedVersion("v2")
      .build();
    expect(config.version).toBe("v2");
  });

  it("sets latest version", () => {
    const config = new SDKConfigurationBuilder()
      .endpoint("http://localhost:3000")
      .latestVersion()
      .build();
    expect(config.version).toBe("latest");
  });

  it("sets negotiate version", () => {
    const config = new SDKConfigurationBuilder()
      .endpoint("http://localhost:3000")
      .negotiateVersion()
      .build();
    expect(config.version).toBe("v1");
  });

  it("sets version config", () => {
    const config = new SDKConfigurationBuilder()
      .endpoint("http://localhost:3000")
      .version({ strategy: "fixed", preferredVersion: "v3", fallbackVersion: "v3" })
      .build();
    expect(config.version).toBe("v3");
  });

  it("sets max retries", () => {
    const config = new SDKConfigurationBuilder()
      .endpoint("http://localhost:3000")
      .maxRetries(5)
      .build();
    expect(config.retries.maxRetries).toBe(5);
  });

  it("throws on negative max retries", () => {
    expect(() =>
      new SDKConfigurationBuilder().endpoint("http://localhost:3000").maxRetries(-1).build()
    ).toThrow(ConfigurationError);
  });

  it("sets retry config", () => {
    const config = new SDKConfigurationBuilder()
      .endpoint("http://localhost:3000")
      .retries({ baseDelayMs: 200, backoffMultiplier: 3 })
      .build();
    expect(config.retries.baseDelayMs).toBe(200);
    expect(config.retries.backoffMultiplier).toBe(3);
    expect(config.retries.maxRetries).toBe(3);
  });

  it("sets metadata", () => {
    const config = new SDKConfigurationBuilder()
      .endpoint("http://localhost:3000")
      .metadata({ appId: "test-app", env: "dev" })
      .build();
    expect(config.metadata.appId).toBe("test-app");
    expect(config.metadata.env).toBe("dev");
  });

  it("returns frozen config", () => {
    const config = new SDKConfigurationBuilder()
      .endpoint("http://localhost:3000")
      .build();
    expect(Object.isFrozen(config)).toBe(true);
  });

  it("returns frozen retries", () => {
    const config = new SDKConfigurationBuilder()
      .endpoint("http://localhost:3000")
      .build();
    expect(Object.isFrozen(config.retries)).toBe(true);
  });

  it("returns frozen metadata", () => {
    const config = new SDKConfigurationBuilder()
      .endpoint("http://localhost:3000")
      .metadata({ key: "value" })
      .build();
    expect(Object.isFrozen(config.metadata)).toBe(true);
  });
});

describe("createDefaultConfig", () => {
  it("creates config with defaults", () => {
    const config = createDefaultConfig("http://localhost:3000");
    expect(config.endpoint).toBe("http://localhost:3000");
    expect(config.version).toBe("v1");
    expect(config.timeout).toBe(30000);
    expect(config.authentication).toBeNull();
  });
});
