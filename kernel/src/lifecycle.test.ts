import { describe, it, expect } from "vitest";
import { Lifecycle } from "./lifecycle.js";

describe("Lifecycle", () => {
  it("should start in created state", () => {
    const lifecycle = new Lifecycle();
    expect(lifecycle.getState()).toBe("created");
  });

  it("should transition through valid states", async () => {
    const lifecycle = new Lifecycle();

    await lifecycle.configure();
    expect(lifecycle.getState()).toBe("configured");

    await lifecycle.initialize();
    expect(lifecycle.getState()).toBe("initializing");

    await lifecycle.ready();
    expect(lifecycle.getState()).toBe("ready");

    await lifecycle.start();
    expect(lifecycle.getState()).toBe("running");

    await lifecycle.stop();
    expect(lifecycle.getState()).toBe("stopped");
  });

  it("should reject invalid transitions", async () => {
    const lifecycle = new Lifecycle();

    await expect(lifecycle.ready()).rejects.toThrow("Invalid lifecycle transition");
  });

  it("should track state history", async () => {
    const lifecycle = new Lifecycle();

    await lifecycle.configure();
    await lifecycle.initialize();
    await lifecycle.ready();

    const history = lifecycle.getHistory();
    expect(history).toHaveLength(4);
    expect(history[0]!.state).toBe("created");
    expect(history[1]!.state).toBe("configured");
    expect(history[2]!.state).toBe("initializing");
    expect(history[3]!.state).toBe("ready");
  });

  it("should call lifecycle hooks", async () => {
    const calls: string[] = [];

    const lifecycle = new Lifecycle({
      onConfigure: () => calls.push("configure"),
      onReady: () => calls.push("ready"),
      onStart: () => calls.push("start"),
      onStop: () => calls.push("stop"),
    });

    await lifecycle.configure();
    await lifecycle.initialize();
    await lifecycle.ready();
    await lifecycle.start();
    await lifecycle.stop();

    expect(calls).toEqual(["configure", "ready", "start", "stop"]);
  });

  it("should handle async hooks", async () => {
    const lifecycle = new Lifecycle({
      onConfigure: async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
      },
    });

    await lifecycle.configure();
    expect(lifecycle.getState()).toBe("configured");
  });
});
