/**
 * KnowledgeOS TypeScript SDK — Builder Tests
 */

import { describe, it, expect } from "vitest";
import { KnowledgeClientBuilder } from "../src/builder";
import { ConfigurationError } from "../src/errors";

describe("KnowledgeClientBuilder", () => {
  it("builds config with endpoint", () => {
    const builder = new KnowledgeClientBuilder();
    const config = builder.endpoint("http://localhost:3000").build();
    expect(config.endpoint).toBe("http://localhost:3000");
  });

  it("throws when no endpoint", () => {
    const builder = new KnowledgeClientBuilder();
    expect(() => builder.build()).toThrow(ConfigurationError);
  });

  it("sets token auth", () => {
    const config = new KnowledgeClientBuilder()
      .endpoint("http://localhost:3000")
      .tokenAuth("my-token")
      .build();
    expect(config.authentication!.token).toBe("my-token");
  });

  it("sets api key auth", () => {
    const config = new KnowledgeClientBuilder()
      .endpoint("http://localhost:3000")
      .apiKeyAuth("my-key")
      .build();
    expect(config.authentication!.apiKey).toBe("my-key");
  });

  it("sets timeout", () => {
    const config = new KnowledgeClientBuilder()
      .endpoint("http://localhost:3000")
      .timeout(5000)
      .build();
    expect(config.timeout).toBe(5000);
  });

  it("sets version", () => {
    const config = new KnowledgeClientBuilder()
      .endpoint("http://localhost:3000")
      .fixedVersion("v2")
      .build();
    expect(config.version).toBe("v2");
  });

  it("sets latest version", () => {
    const config = new KnowledgeClientBuilder()
      .endpoint("http://localhost:3000")
      .latestVersion()
      .build();
    expect(config.version).toBe("latest");
  });

  it("sets max retries", () => {
    const config = new KnowledgeClientBuilder()
      .endpoint("http://localhost:3000")
      .maxRetries(5)
      .build();
    expect(config.retries.maxRetries).toBe(5);
  });

  it("sets metadata", () => {
    const config = new KnowledgeClientBuilder()
      .endpoint("http://localhost:3000")
      .metadata({ app: "test" })
      .build();
    expect(config.metadata.app).toBe("test");
  });

  it("chaining works fluently", () => {
    const config = new KnowledgeClientBuilder()
      .endpoint("http://localhost:3000")
      .tokenAuth("tok")
      .timeout(5000)
      .fixedVersion("v1")
      .maxRetries(3)
      .metadata({ env: "dev" })
      .build();
    expect(config.endpoint).toBe("http://localhost:3000");
    expect(config.authentication!.token).toBe("tok");
    expect(config.timeout).toBe(5000);
    expect(config.version).toBe("v1");
    expect(config.retries.maxRetries).toBe(3);
    expect(config.metadata.env).toBe("dev");
  });
});
