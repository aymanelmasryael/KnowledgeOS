/**
 * KnowledgeOS TypeScript SDK — Client Tests
 */

import { describe, it, expect } from "vitest";
import { KnowledgeClient } from "../src/client";
import { InMemoryTransportAdapter } from "../src/transport";
import type { TransportResponse } from "../src/transport";

const MOCK_RESPONSE: TransportResponse = {
  status: 200,
  headers: {},
  body: {},
};

describe("KnowledgeClient", () => {
  it("builds with builder pattern", () => {
    const client = new KnowledgeClient(
      KnowledgeClient.builder()
        .endpoint("http://localhost:3000")
        .build(),
    );
    expect(client.config.endpoint).toBe("http://localhost:3000");
  });

  it("builds with builder and custom adapter", () => {
    const adapter = new InMemoryTransportAdapter(async () => MOCK_RESPONSE);
    const client = new KnowledgeClient(
      KnowledgeClient.builder()
        .endpoint("http://localhost:3000")
        .build(),
      adapter,
    );
    expect(client.config.endpoint).toBe("http://localhost:3000");
  });

  it("exposes knowledge operations", () => {
    const client = new KnowledgeClient(
      KnowledgeClient.builder().endpoint("http://localhost:3000").build(),
    );
    expect(client.knowledge()).toBeDefined();
  });

  it("exposes graph operations", () => {
    const client = new KnowledgeClient(
      KnowledgeClient.builder().endpoint("http://localhost:3000").build(),
    );
    expect(client.graph()).toBeDefined();
  });

  it("exposes search operations", () => {
    const client = new KnowledgeClient(
      KnowledgeClient.builder().endpoint("http://localhost:3000").build(),
    );
    expect(client.search()).toBeDefined();
  });

  it("exposes event operations", () => {
    const client = new KnowledgeClient(
      KnowledgeClient.builder().endpoint("http://localhost:3000").build(),
    );
    expect(client.events()).toBeDefined();
  });

  it("exposes system operations", () => {
    const client = new KnowledgeClient(
      KnowledgeClient.builder().endpoint("http://localhost:3000").build(),
    );
    expect(client.system()).toBeDefined();
  });

  it("exposes discovery", () => {
    const client = new KnowledgeClient(
      KnowledgeClient.builder().endpoint("http://localhost:3000").build(),
    );
    expect(client.discovery()).toBeDefined();
  });

  it("exposes version manager", () => {
    const client = new KnowledgeClient(
      KnowledgeClient.builder().endpoint("http://localhost:3000").build(),
    );
    expect(client.version()).toBeDefined();
  });

  it("useVersion updates version manager", async () => {
    const client = new KnowledgeClient(
      KnowledgeClient.builder().endpoint("http://localhost:3000").build(),
    );
    await client.useVersion("v2");
    expect(client.version().currentVersion).toBe("v2");
  });

  it("exposes config", () => {
    const client = new KnowledgeClient(
      KnowledgeClient.builder().endpoint("http://localhost:3000").build(),
    );
    expect(client.config.endpoint).toBe("http://localhost:3000");
  });
});
