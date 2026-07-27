import { describe, it, expect } from "vitest";
import { Container } from "./container.js";

describe("Container", () => {
  it("should create an instance", () => {
    const container = new Container();
    expect(container).toBeDefined();
  });

  it("should register and resolve services", async () => {
    const container = new Container();

    container.register({
      token: "test",
      factory: () => ({ value: 42 }),
    });

    const result = await container.resolve<{ value: number }>("test");
    expect(result.value).toBe(42);
  });

  it("should cache singletons", async () => {
    const container = new Container();
    let callCount = 0;

    container.register({
      token: "test",
      factory: () => {
        callCount++;
        return { value: 42 };
      },
      singleton: true,
    });

    await container.resolve("test");
    await container.resolve("test");

    expect(callCount).toBe(1);
  });

  it("should detect circular dependencies", async () => {
    const container = new Container();

    container.register({
      token: "a",
      factory: async (c) => {
        await c.resolve("b");
        return {};
      },
    });

    container.register({
      token: "b",
      factory: async (c) => {
        await c.resolve("a");
        return {};
      },
    });

    await expect(container.resolve("a")).rejects.toThrow("Circular dependency");
  });

  it("should check service registration", () => {
    const container = new Container();

    expect(container.has("test")).toBe(false);

    container.register({
      token: "test",
      factory: () => ({}),
    });

    expect(container.has("test")).toBe(true);
  });

  it("should throw for unregistered services", async () => {
    const container = new Container();

    await expect(container.resolve("nonexistent")).rejects.toThrow("Service not registered");
  });

  it("should clear all registrations", async () => {
    const container = new Container();

    container.register({
      token: "test",
      factory: () => ({}),
    });

    container.clear();

    expect(container.has("test")).toBe(false);
  });
});
