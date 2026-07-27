import { describe, it, expect } from "vitest";
import { Registry } from "./registry.js";

describe("Registry", () => {
  it("should create an instance", () => {
    const registry = new Registry();
    expect(registry).toBeDefined();
  });

  it("should register services", () => {
    const registry = new Registry();

    registry.register({
      name: "test",
      version: "1.0.0",
      description: "Test service",
      capabilities: ["test"],
      factory: () => ({}),
    });

    expect(registry.has("test")).toBe(true);
  });

  it("should get service descriptors", () => {
    const registry = new Registry();

    registry.register({
      name: "test",
      version: "1.0.0",
      description: "Test service",
      capabilities: ["test"],
      factory: () => ({}),
    });

    const descriptor = registry.get("test");
    expect(descriptor).toBeDefined();
    expect(descriptor!.name).toBe("test");
    expect(descriptor!.version).toBe("1.0.0");
  });

  it("should get all services", () => {
    const registry = new Registry();

    registry.register({
      name: "a",
      version: "1.0.0",
      description: "Service A",
      capabilities: [],
      factory: () => ({}),
    });

    registry.register({
      name: "b",
      version: "1.0.0",
      description: "Service B",
      capabilities: [],
      factory: () => ({}),
    });

    expect(registry.getAll()).toHaveLength(2);
  });

  it("should filter by capability", () => {
    const registry = new Registry();

    registry.register({
      name: "a",
      version: "1.0.0",
      description: "Service A",
      capabilities: ["read", "write"],
      factory: () => ({}),
    });

    registry.register({
      name: "b",
      version: "1.0.0",
      description: "Service B",
      capabilities: ["read"],
      factory: () => ({}),
    });

    expect(registry.getByCapability("write")).toHaveLength(1);
    expect(registry.getByCapability("read")).toHaveLength(2);
  });

  it("should unregister services", () => {
    const registry = new Registry();

    registry.register({
      name: "test",
      version: "1.0.0",
      description: "Test service",
      capabilities: [],
      factory: () => ({}),
    });

    expect(registry.has("test")).toBe(true);

    registry.unregister("test");
    expect(registry.has("test")).toBe(false);
  });

  it("should throw for duplicate registrations", () => {
    const registry = new Registry();

    registry.register({
      name: "test",
      version: "1.0.0",
      description: "Test service",
      capabilities: [],
      factory: () => ({}),
    });

    expect(() =>
      registry.register({
        name: "test",
        version: "1.0.0",
        description: "Test service",
        capabilities: [],
        factory: () => ({}),
      }),
    ).toThrow("Service already registered");
  });
});
