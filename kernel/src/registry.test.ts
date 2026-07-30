import { describe, it, expect } from "vitest";
import { Registry } from "./registry.js";
import type { ServiceDescriptor } from "./registry.js";
import { ServiceError } from "./errors.js";

function makeService(overrides: Partial<ServiceDescriptor> = {}): ServiceDescriptor {
  return {
    name: overrides.name ?? "test-service",
    version: overrides.version ?? "1.0.0",
    description: overrides.description ?? "A test service",
    capabilities: overrides.capabilities ?? ["test"],
    factory: overrides.factory ?? (() => ({ name: "test" })),
    metadata: overrides.metadata,
  };
}

describe("Registry", () => {
  it("should create an empty registry", () => {
    const registry = new Registry();
    expect(registry.getCount()).toBe(0);
    expect(registry.getAll()).toEqual([]);
  });

  it("should register a service", () => {
    const registry = new Registry();
    registry.register(makeService());

    expect(registry.getCount()).toBe(1);
    expect(registry.has("test-service")).toBe(true);
  });

  it("should get a service descriptor", () => {
    const registry = new Registry();
    const svc = makeService({ name: "my-svc", version: "2.0.0" });
    registry.register(svc);

    const retrieved = registry.get("my-svc");
    expect(retrieved).toBeDefined();
    expect(retrieved!.name).toBe("my-svc");
    expect(retrieved!.version).toBe("2.0.0");
  });

  it("should return undefined for unknown service", () => {
    const registry = new Registry();
    expect(registry.get("nonexistent")).toBeUndefined();
  });

  it("should get registration info", () => {
    const registry = new Registry();
    registry.register(makeService());

    const info = registry.getRegistration("test-service");
    expect(info).toBeDefined();
    expect(info!.descriptor.name).toBe("test-service");
    expect(typeof info!.registeredAt).toBe("string");
  });

  it("should return undefined registration for unknown service", () => {
    const registry = new Registry();
    expect(registry.getRegistration("unknown")).toBeUndefined();
  });

  it("should reject duplicate registration", () => {
    const registry = new Registry();
    registry.register(makeService());

    expect(() => registry.register(makeService())).toThrow(ServiceError);
    expect(() => registry.register(makeService())).toThrow("already registered");
  });

  it("should get all services", () => {
    const registry = new Registry();
    registry.register(makeService({ name: "a" }));
    registry.register(makeService({ name: "b" }));
    registry.register(makeService({ name: "c" }));

    const all = registry.getAll();
    expect(all).toHaveLength(3);
    expect(all.map((s) => s.name)).toEqual(["a", "b", "c"]);
  });

  it("should get services by capability", () => {
    const registry = new Registry();
    registry.register(makeService({ name: "s1", capabilities: ["search", "index"] }));
    registry.register(makeService({ name: "s2", capabilities: ["search"] }));
    registry.register(makeService({ name: "s3", capabilities: ["storage"] }));

    const search = registry.getByCapability("search");
    expect(search).toHaveLength(2);
    expect(search.map((s) => s.name)).toContain("s1");
    expect(search.map((s) => s.name)).toContain("s2");

    const storage = registry.getByCapability("storage");
    expect(storage).toHaveLength(1);
    expect(storage[0]!.name).toBe("s3");
  });

  it("should return empty for unknown capability", () => {
    const registry = new Registry();
    registry.register(makeService());
    expect(registry.getByCapability("unknown")).toEqual([]);
  });

  it("should get services by version", () => {
    const registry = new Registry();
    registry.register(makeService({ name: "a", version: "1.0.0" }));
    registry.register(makeService({ name: "b", version: "2.0.0" }));
    registry.register(makeService({ name: "c", version: "1.0.0" }));

    const v1 = registry.getByVersion("1.0.0");
    expect(v1).toHaveLength(2);

    const v2 = registry.getByVersion("2.0.0");
    expect(v2).toHaveLength(1);

    const v3 = registry.getByVersion("3.0.0");
    expect(v3).toHaveLength(0);
  });

  it("should get service names", () => {
    const registry = new Registry();
    registry.register(makeService({ name: "x" }));
    registry.register(makeService({ name: "y" }));

    expect(registry.getNames()).toEqual(["x", "y"]);
  });

  it("should unregister a service", () => {
    const registry = new Registry();
    registry.register(makeService());

    expect(registry.unregister("test-service")).toBe(true);
    expect(registry.has("test-service")).toBe(false);
    expect(registry.getCount()).toBe(0);
  });

  it("should return false for unregistering unknown", () => {
    const registry = new Registry();
    expect(registry.unregister("unknown")).toBe(false);
  });

  it("should set and get instance", () => {
    const registry = new Registry();
    registry.register(makeService());

    const instance = { ready: true };
    registry.setInstance("test-service", instance);

    expect(registry.getInstance("test-service")).toBe(instance);
  });

  it("should throw on setInstance for unknown service", () => {
    const registry = new Registry();
    expect(() => registry.setInstance("unknown", {})).toThrow(ServiceError);
  });

  it("should return undefined for getInstance on unknown service", () => {
    const registry = new Registry();
    expect(registry.getInstance("unknown")).toBeUndefined();
  });

  it("should clear all services", () => {
    const registry = new Registry();
    registry.register(makeService({ name: "a" }));
    registry.register(makeService({ name: "b" }));

    registry.clear();
    expect(registry.getCount()).toBe(0);
    expect(registry.getAll()).toEqual([]);
  });

  it("should return stats", () => {
    const registry = new Registry();
    registry.register(makeService({ name: "a", version: "1.0.0", capabilities: ["x", "y"] }));
    registry.register(makeService({ name: "b", version: "2.0.0", capabilities: ["y"] }));

    const stats = registry.getStats();
    expect(stats.totalServices).toBe(2);
    expect(stats.capabilities).toContain("x");
    expect(stats.capabilities).toContain("y");
    expect(stats.versions).toContain("1.0.0");
    expect(stats.versions).toContain("2.0.0");
  });

  it("should store metadata", () => {
    const registry = new Registry();
    registry.register(makeService({
      name: "meta-svc",
      metadata: { author: "test", tags: ["core"] },
    }));

    const svc = registry.get("meta-svc");
    expect(svc).toBeDefined();
    expect(svc!.metadata).toBeDefined();
    expect(svc!.metadata!.author).toBe("test");
    expect(svc!.metadata!.tags).toEqual(["core"]);
  });

  it("should support async factory", async () => {
    const registry = new Registry();
    const asyncService: ServiceDescriptor = {
      name: "async-svc",
      version: "1.0.0",
      description: "async",
      capabilities: ["async"],
      factory: async () => ({ ready: true }),
    };

    registry.register(asyncService);
    const svc = registry.get("async-svc");
    expect(svc).toBeDefined();

    const instance = await svc!.factory();
    expect(instance).toEqual({ ready: true });
  });
});
