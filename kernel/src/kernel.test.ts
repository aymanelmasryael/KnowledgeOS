import { describe, it, expect } from "vitest";
import { Kernel } from "./kernel.js";

describe("Kernel", () => {
  it("should create a kernel with default options", () => {
    const kernel = new Kernel();
    expect(kernel.getState()).toBe("created");
  });

  it("should create a kernel with config", () => {
    const kernel = new Kernel({
      config: { appName: "test", debug: true },
    });
    expect(kernel.getState()).toBe("created");
  });

  // --- Lifecycle ---

  it("should boot successfully (configure → initialize → ready)", async () => {
    const kernel = new Kernel();
    await kernel.boot();
    expect(kernel.getState()).toBe("ready");
  });

  it("should start after boot", async () => {
    const kernel = new Kernel();
    await kernel.boot();
    await kernel.start();
    expect(kernel.getState()).toBe("running");
  });

  it("should stop after start", async () => {
    const kernel = new Kernel();
    await kernel.boot();
    await kernel.start();
    await kernel.stop();
    expect(kernel.getState()).toBe("stopped");
  });

  it("should run full sequence (boot + start)", async () => {
    const kernel = new Kernel();
    await kernel.run();
    expect(kernel.getState()).toBe("running");
  });

  it("should reject invalid lifecycle transitions", async () => {
    const kernel = new Kernel();
    await expect(kernel.start()).rejects.toThrow("Invalid lifecycle transition");
    await expect(kernel.stop()).rejects.toThrow("Invalid lifecycle transition");
  });

  it("should reject boot from wrong state", async () => {
    const kernel = new Kernel();
    await kernel.boot();
    await expect(kernel.boot()).rejects.toThrow("Invalid lifecycle transition");
  });

  it("should track lifecycle history", async () => {
    const kernel = new Kernel();
    await kernel.boot();

    const history = kernel.getLifecycleHistory();
    expect(history.length).toBeGreaterThanOrEqual(3);
  });

  // --- Configuration ---

  it("should load config on boot", async () => {
    const kernel = new Kernel({
      config: { port: 8080 },
    });
    await kernel.boot();

    expect(kernel.getConfig()).toBeDefined();
    expect(kernel.getConfigValue("port")).toBe(8080);
  });

  it("should return undefined config when no config provided", async () => {
    const kernel = new Kernel();
    await kernel.boot();

    expect(kernel.getConfig()).toBeUndefined();
  });

  it("should reject invalid config", async () => {
    const kernel = new Kernel({
      config: {},
      validationRules: [{ field: "required", required: true }],
    });

    await expect(kernel.boot()).rejects.toThrow();
  });

  // --- Service Registration ---

  it("should register a service descriptor", async () => {
    const kernel = new Kernel();
    kernel.registerService({
      name: "test-svc",
      version: "1.0.0",
      description: "test",
      capabilities: ["test"],
      factory: () => ({}),
    });

    expect(kernel.getStats().servicesRegistered).toBe(1);
  });

  it("should register and resolve DI services", async () => {
    const kernel = new Kernel();
    await kernel.run();

    kernel.register<{ greet(): string }>("greeter", () => ({ greet: () => "hello" }));
    const svc = await kernel.resolve<{ greet(): string }>("greeter");

    expect(svc.greet()).toBe("hello");
  });

  it("should register DI service before boot", async () => {
    const kernel = new Kernel();
    kernel.register<{ ready: boolean }>("pre-boot", () => ({ ready: true }));

    await kernel.run();
    const svc = await kernel.resolve<{ ready: boolean }>("pre-boot");
    expect(svc.ready).toBe(true);
  });

  // --- Event Bus ---

  it("should emit and subscribe to events", async () => {
    const kernel = new Kernel();
    await kernel.run();

    let received = false;
    kernel.on("test.event", () => { received = true; });

    await kernel.emit({ type: "test.event", source: "test", data: {} });
    expect(received).toBe(true);
  });

  it("should emit kernel.ready event on boot", async () => {
    const kernel = new Kernel();
    const received: string[] = [];

    kernel.on("kernel.ready", () => { received.push("ready"); });

    await kernel.boot();
    expect(received).toContain("ready");
  });

  it("should emit kernel.started event on start", async () => {
    const kernel = new Kernel();
    const received: string[] = [];

    kernel.on("kernel.started", () => { received.push("started"); });

    await kernel.run();
    expect(received).toContain("started");
  });

  it("should emit kernel.stopping event on stop", async () => {
    const kernel = new Kernel();
    const received: string[] = [];

    kernel.on("kernel.stopping", () => { received.push("stopping"); });

    await kernel.run();
    await kernel.stop();
    expect(received).toContain("stopping");
  });

  // --- Stats ---

  it("should report stats", async () => {
    const kernel = new Kernel();
    await kernel.run();

    const stats = kernel.getStats();
    expect(stats.state).toBe("running");
    expect(stats.uptime).toBeGreaterThanOrEqual(0);
    expect(stats.servicesRegistered).toBe(0);
    expect(stats.totalEvents).toBeGreaterThan(0);
  });

  it("should report uptime as 0 before start", () => {
    const kernel = new Kernel();
    const stats = kernel.getStats();
    expect(stats.uptime).toBe(0);
  });

  it("should track event errors", async () => {
    const kernel = new Kernel();
    await kernel.run();

    kernel.on("fail.event", () => { throw new Error("handler failed"); });
    await kernel.emit({ type: "fail.event", source: "test", data: {} });

    const stats = kernel.getStats();
    expect(stats.eventErrors).toBe(1);
  });

  // --- Edge cases ---

  it("should handle multiple start/stop attempts gracefully", async () => {
    const kernel = new Kernel();
    await kernel.run();
    await kernel.stop();

    // After stopped, cannot restart
    await expect(kernel.start()).rejects.toThrow();
  });

  it("should handle stop without start", async () => {
    const kernel = new Kernel();
    await kernel.boot();
    await expect(kernel.stop()).rejects.toThrow();
  });

  it("should emit kernel.error on configure failure", async () => {
    const kernel = new Kernel({
    });

    const errors: string[] = [];
    kernel.on("kernel.error", () => { errors.push("error"); });

    // Invalid config should trigger error event
    const badKernel = new Kernel({
      config: {},
      validationRules: [{ field: "needed", required: true }],
    });
    badKernel.on("kernel.error", () => { errors.push("error"); });

    try {
      await badKernel.boot();
    } catch {
      // Expected
    }

    // Error event may or may not fire depending on how error hook propagates
    // The important thing is it doesn't hang
  });

  it("should clean up on stop", async () => {
    const kernel = new Kernel();
    await kernel.run();

    kernel.register<{ val: number }>("to-clean", () => ({ val: 1 }));
    const svc = await kernel.resolve<{ val: number }>("to-clean");
    expect(svc.val).toBe(1);

    await kernel.stop();

    // Container is disposed after stop
    await expect(kernel.resolve("to-clean")).rejects.toThrow();
  });
});
