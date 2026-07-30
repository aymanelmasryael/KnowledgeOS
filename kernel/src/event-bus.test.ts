import { describe, it, expect } from "vitest";
import { EventBus } from "./event-bus.js";
import type { Event } from "./event-bus.js";

describe("EventBus", () => {
  it("should create an instance", () => {
    const bus = new EventBus();
    expect(bus).toBeDefined();
  });

  // --- Subscription ---

  it("should subscribe to events", () => {
    const bus = new EventBus();
    const subscription = bus.on("test", () => undefined);

    expect(subscription.id).toBeDefined();
    expect(subscription.eventType).toBe("test");
    expect(typeof subscription.unsubscribe).toBe("function");
  });

  it("should alias subscribe as on", () => {
    const bus = new EventBus();
    const sub1 = bus.on("a", () => undefined);
    const sub2 = bus.subscribe("a", () => undefined);

    expect(sub1.id).not.toBe(sub2.id);
    expect(bus.listenerCount("a")).toBe(2);
  });

  // --- Emitting ---

  it("should emit events to subscribers", async () => {
    const bus = new EventBus();
    let received: Event | null = null;

    bus.on("test", (event) => {
      received = event;
    });

    const result = await bus.emit({
      type: "test",
      source: "test",
      data: { message: "hello" },
    });

    expect(received).toBeDefined();
    expect(received!.type).toBe("test");
    expect(received!.data).toEqual({ message: "hello" });
    expect(result.id).toBeDefined();
    expect(result.timestamp).toBeDefined();
  });

  it("should return full event with id and timestamp", async () => {
    const bus = new EventBus();
    const result = await bus.emit({ type: "x", source: "s", data: null });

    expect(typeof result.id).toBe("string");
    expect(result.id.length).toBeGreaterThan(0);
    expect(typeof result.timestamp).toBe("string");
  });

  it("should support multiple subscribers", async () => {
    const bus = new EventBus();
    const received: Event[] = [];

    bus.on("test", (event) => { received.push(event); });
    bus.on("test", (event) => { received.push(event); });

    await bus.emit({ type: "test", source: "test", data: {} });

    expect(received).toHaveLength(2);
  });

  it("should emit to correct type only", async () => {
    const bus = new EventBus();
    let typeA = 0;
    let typeB = 0;

    bus.on("a", () => { typeA++; });
    bus.on("b", () => { typeB++; });

    await bus.emit({ type: "a", source: "s", data: {} });

    expect(typeA).toBe(1);
    expect(typeB).toBe(0);
  });

  // --- Priority ---

  it("should execute handlers in priority order", async () => {
    const bus = new EventBus();
    const order: number[] = [];

    bus.on("test", () => { order.push(1); }, 1);
    bus.on("test", () => { order.push(3); }, 3);
    bus.on("test", () => { order.push(2); }, 2);

    await bus.emit({ type: "test", source: "test", data: {} });

    expect(order).toEqual([3, 2, 1]);
  });

  it("should default priority to 0", async () => {
    const bus = new EventBus();
    const order: string[] = [];

    bus.on("test", () => { order.push("first"); });
    bus.on("test", () => { order.push("second"); }, 0);

    await bus.emit({ type: "test", source: "test", data: {} });
    expect(order).toEqual(["first", "second"]);
  });

  // --- Unsubscribe ---

  it("should unsubscribe correctly", async () => {
    const bus = new EventBus();
    let callCount = 0;

    const subscription = bus.on("test", () => {
      callCount++;
    });

    await bus.emit({ type: "test", source: "test", data: {} });
    expect(callCount).toBe(1);

    subscription.unsubscribe();
    await bus.emit({ type: "test", source: "test", data: {} });
    expect(callCount).toBe(1);
  });

  it("should handle unsubscribe gracefully when already removed", async () => {
    const bus = new EventBus();
    const sub = bus.on("test", () => undefined);

    sub.unsubscribe();
    // Second unsubscribe should be safe (already removed)
    sub.unsubscribe();

    expect(bus.listenerCount("test")).toBe(0);
  });

  it("should clean up event type when all handlers unsubscribe", async () => {
    const bus = new EventBus();
    const sub1 = bus.on("test", () => undefined);
    const sub2 = bus.on("test", () => undefined);

    expect(bus.eventTypes()).toContain("test");

    sub1.unsubscribe();
    expect(bus.eventTypes()).toContain("test");

    sub2.unsubscribe();
    expect(bus.eventTypes()).not.toContain("test");
  });

  // --- off() ---

  it("should remove all handlers for event type with off()", () => {
    const bus = new EventBus();
    bus.on("test", () => undefined);
    bus.on("test", () => undefined);
    bus.on("other", () => undefined);

    bus.off("test");

    expect(bus.listenerCount("test")).toBe(0);
    expect(bus.listenerCount("other")).toBe(1);
  });

  // --- clear ---

  it("should clear all subscriptions", () => {
    const bus = new EventBus();
    bus.on("test", () => undefined);
    bus.on("test2", () => undefined);

    expect(bus.eventTypes()).toHaveLength(2);

    bus.clear();
    expect(bus.eventTypes()).toHaveLength(0);
  });

  // --- listenerCount ---

  it("should return listener count", () => {
    const bus = new EventBus();
    bus.on("test", () => undefined);
    bus.on("test", () => undefined);

    expect(bus.listenerCount("test")).toBe(2);
    expect(bus.listenerCount("other")).toBe(0);
  });

  // --- Error isolation ---

  it("should isolate handler errors by default", async () => {
    const bus = new EventBus({ errorIsolation: true });
    let handler2Called = false;

    bus.on("test", () => { throw new Error("handler error"); });
    bus.on("test", () => { handler2Called = true; });

    const result = await bus.emit({ type: "test", source: "test", data: {} });

    expect(result).toBeDefined();
    expect(handler2Called).toBe(true);
    expect(bus.getErrorCount()).toBe(1);
  });

  it("should throw when error isolation is off", async () => {
    const bus = new EventBus({ errorIsolation: false });

    bus.on("test", () => { throw new Error("handler error"); });

    await expect(bus.emit({ type: "test", source: "test", data: {} })).rejects.toThrow();
  });

  it("should still call subsequent handlers when first handler fails", async () => {
    const bus = new EventBus({ errorIsolation: true });
    const called: string[] = [];

    bus.on("test", () => { called.push("h1"); throw new Error("fail"); });
    bus.on("test", () => { called.push("h2"); }, -1);

    await bus.emit({ type: "test", source: "test", data: {} });

    expect(called).toContain("h1");
    expect(called).toContain("h2");
  });

  // --- Async handlers ---

  it("should support async handlers", async () => {
    const bus = new EventBus();
    let resolved = false;

    bus.on("test", async () => {
      await new Promise<void>((r) => setTimeout(r, 5));
      resolved = true;
    });

    await bus.emit({ type: "test", source: "test", data: {} });
    expect(resolved).toBe(true);
  });

  it("should await all handlers in order", async () => {
    const bus = new EventBus();
    const order: number[] = [];

    bus.on("test", async () => {
      await new Promise<void>((r) => setTimeout(r, 10));
      order.push(1);
    }, 1);
    bus.on("test", async () => {
      order.push(2);
    }, 0);

    await bus.emit({ type: "test", source: "test", data: {} });

    // Priority 1 runs first, even if async
    expect(order).toEqual([1, 2]);
  });

  // --- Stats ---

  it("should track statistics", async () => {
    const bus = new EventBus();
    bus.on("test", () => undefined);
    bus.on("other", () => undefined);

    await bus.emit({ type: "test", source: "test", data: {} });

    const stats = bus.getStats();
    expect(stats.eventTypes).toBe(2);
    expect(stats.totalSubscriptions).toBe(2);
    expect(stats.emitCount).toBe(1);
    expect(stats.errorCount).toBe(0);
  });

  it("should track emit count", async () => {
    const bus = new EventBus();
    bus.on("x", () => undefined);

    await bus.emit({ type: "x", source: "s", data: {} });
    await bus.emit({ type: "x", source: "s", data: {} });
    await bus.emit({ type: "x", source: "s", data: {} });

    expect(bus.getEmitCount()).toBe(3);
  });

  it("should track totalSubscriptions correctly after unsubscribe", async () => {
    const bus = new EventBus();
    const sub1 = bus.on("a", () => undefined);
    const sub2 = bus.on("b", () => undefined);

    expect(bus.totalSubscriptions()).toBe(2);

    sub1.unsubscribe();
    expect(bus.totalSubscriptions()).toBe(1);

    sub2.unsubscribe();
    expect(bus.totalSubscriptions()).toBe(0);
  });

  // --- Metadata ---

  it("should pass metadata through to event", async () => {
    const bus = new EventBus();
    let receivedMetadata: Record<string, string> | undefined;

    bus.on("test", (event) => {
      receivedMetadata = (event as Event).metadata;
    });

    await bus.emit({
      type: "test",
      source: "test",
      data: {},
      metadata: { traceId: "abc" },
    });

    expect(receivedMetadata).toEqual({ traceId: "abc" });
  });
});
