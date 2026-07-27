import { describe, it, expect } from "vitest";
import { EventBus } from "./event-bus.js";
import type { Event } from "./event-bus.js";

describe("EventBus", () => {
  it("should create an instance", () => {
    const bus = new EventBus();
    expect(bus).toBeDefined();
  });

  it("should subscribe to events", () => {
    const bus = new EventBus();
    const subscription = bus.on("test", () => {});

    expect(subscription.id).toBeDefined();
    expect(subscription.eventType).toBe("test");
    expect(typeof subscription.unsubscribe).toBe("function");
  });

  it("should emit events to subscribers", async () => {
    const bus = new EventBus();
    let received: Event | null = null;

    bus.on("test", (event) => {
      received = event;
    });

    const event: Event = {
      type: "test",
      source: "test",
      timestamp: new Date().toISOString(),
      data: { message: "hello" },
    };

    await bus.emit(event);

    expect(received).toEqual(event);
  });

  it("should support multiple subscribers", async () => {
    const bus = new EventBus();
    const received: Event[] = [];

    bus.on("test", (event) => received.push(event));
    bus.on("test", (event) => received.push(event));

    const event: Event = {
      type: "test",
      source: "test",
      timestamp: new Date().toISOString(),
      data: {},
    };

    await bus.emit(event);

    expect(received).toHaveLength(2);
  });

  it("should unsubscribe correctly", async () => {
    const bus = new EventBus();
    let callCount = 0;

    const subscription = bus.on("test", () => {
      callCount++;
    });

    const event: Event = {
      type: "test",
      source: "test",
      timestamp: new Date().toISOString(),
      data: {},
    };

    await bus.emit(event);
    expect(callCount).toBe(1);

    subscription.unsubscribe();
    await bus.emit(event);
    expect(callCount).toBe(1);
  });

  it("should clear all subscriptions", () => {
    const bus = new EventBus();
    bus.on("test", () => {});
    bus.on("test2", () => {});

    expect(bus.eventTypes()).toHaveLength(2);

    bus.clear();
    expect(bus.eventTypes()).toHaveLength(0);
  });

  it("should return listener count", () => {
    const bus = new EventBus();
    bus.on("test", () => {});
    bus.on("test", () => {});

    expect(bus.listenerCount("test")).toBe(2);
    expect(bus.listenerCount("other")).toBe(0);
  });
});
