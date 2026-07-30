/**
 * KnowledgeOS TypeScript SDK — Versioning Tests
 */

import { describe, it, expect } from "vitest";
import {
  DefaultVersionManager,
  isValidVersion,
  compareVersions,
} from "../src/versioning";
import { InMemoryTransportAdapter } from "../src/transport";
import { DefaultSDKTransport } from "../src/transport";
import type { SDKConfig } from "../src/types";

function makeTransport() {
  const config: SDKConfig = {
    endpoint: "http://localhost:3000",
    version: "v1",
    authentication: null,
    timeout: 30000,
    retries: { maxRetries: 3, baseDelayMs: 100, maxDelayMs: 10000, backoffMultiplier: 2, retryableErrors: [] },
    transport: "sdk",
    metadata: {},
  };
  return new DefaultSDKTransport(config, new InMemoryTransportAdapter(async () => ({
    status: 200, headers: {}, body: { versions: ["v1", "v2"] },
  })));
}

describe("DefaultVersionManager", () => {
  it("returns current version for fixed strategy", async () => {
    const transport = makeTransport();
    const manager = new DefaultVersionManager(
      { strategy: "fixed", preferredVersion: "v1", fallbackVersion: "v1" },
      transport,
    );
    const version = await manager.negotiate();
    expect(version).toBe("v1");
  });

  it("negotiates version", async () => {
    const transport = makeTransport();
    const manager = new DefaultVersionManager(
      { strategy: "negotiate", preferredVersion: null, fallbackVersion: "v1" },
      transport,
    );
    const version = await manager.negotiate();
    expect(["v1", "v2"]).toContain(version);
  });

  it("returns latest version", async () => {
    const transport = makeTransport();
    const manager = new DefaultVersionManager(
      { strategy: "latest", preferredVersion: null, fallbackVersion: "v1" },
      transport,
    );
    const version = await manager.negotiate();
    expect(version).toBe("v2");
  });

  it("falls back on transport error", async () => {
    const config: SDKConfig = {
      endpoint: "http://localhost:3000",
      version: "v1",
      authentication: null,
      timeout: 30000,
      retries: { maxRetries: 3, baseDelayMs: 100, maxDelayMs: 10000, backoffMultiplier: 2, retryableErrors: [] },
      transport: "sdk",
      metadata: {},
    };
    const transport = new DefaultSDKTransport(config, new InMemoryTransportAdapter(async () => {
      throw new Error("network error");
    }));

    const manager = new DefaultVersionManager(
      { strategy: "negotiate", preferredVersion: null, fallbackVersion: "v1" },
      transport,
    );
    const version = await manager.negotiate();
    expect(version).toBe("v1");
  });

  it("setVersion updates current version", async () => {
    const transport = makeTransport();
    const manager = new DefaultVersionManager(
      { strategy: "fixed", preferredVersion: "v1", fallbackVersion: "v1" },
      transport,
    );
    manager.setVersion("v3");
    expect(manager.currentVersion).toBe("v3");
  });

  it("supportsVersion checks available versions", async () => {
    const transport = makeTransport();
    const manager = new DefaultVersionManager(
      { strategy: "negotiate", preferredVersion: null, fallbackVersion: "v1" },
      transport,
    );
    await manager.negotiate();
    expect(manager.supportsVersion("v1")).toBe(true);
    expect(manager.supportsVersion("v99")).toBe(false);
  });
});

describe("isValidVersion", () => {
  it("validates version strings", () => {
    expect(isValidVersion("v1")).toBe(true);
    expect(isValidVersion("v1.0")).toBe(true);
    expect(isValidVersion("v1.0.0")).toBe(true);
    expect(isValidVersion("1.0")).toBe(false);
    expect(isValidVersion("v")).toBe(false);
    expect(isValidVersion("v1.0.0.0")).toBe(false);
  });
});

describe("compareVersions", () => {
  it("compares versions", () => {
    expect(compareVersions("v1", "v1")).toBe(0);
    expect(compareVersions("v1", "v2")).toBe(-1);
    expect(compareVersions("v2", "v1")).toBe(1);
    expect(compareVersions("v1.0", "v1.0.0")).toBe(0);
    expect(compareVersions("v1.1", "v1.0")).toBe(1);
  });
});
