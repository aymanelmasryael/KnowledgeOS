import { describe, it, expect } from "vitest";
import { transition, canTransition, isTerminal, isActive, canSuspend, canResume, canDeactivate } from "./lifecycle.js";

describe("transition", () => {
  it("allows valid transitions", () => {
    expect(transition("installed", "loaded").state).toBe("loaded");
    expect(transition("loaded", "initialized").state).toBe("initialized");
    expect(transition("initialized", "active").state).toBe("active");
  });

  it("rejects invalid transitions", () => {
    const result = transition("installed", "active");
    expect(result.error).toBeDefined();
    expect(result.state).toBe("installed");
  });

  it("allows uninstall from any non-terminal state", () => {
    expect(transition("installed", "uninstalled").state).toBe("uninstalled");
    expect(transition("loaded", "uninstalled").state).toBe("uninstalled");
    expect(transition("active", "deactivated").state).toBe("deactivated");
  });

  it("rejects transition from uninstalled", () => {
    expect(transition("uninstalled", "loaded").error).toBeDefined();
  });
});

describe("canTransition", () => {
  it("returns true for valid transitions", () => {
    expect(canTransition("installed", "loaded")).toBe(true);
    expect(canTransition("active", "suspended")).toBe(true);
    expect(canTransition("suspended", "active")).toBe(true);
  });

  it("returns false for invalid transitions", () => {
    expect(canTransition("installed", "active")).toBe(false);
    expect(canTransition("uninstalled", "loaded")).toBe(false);
  });
});

describe("state helpers", () => {
  it("isTerminal", () => {
    expect(isTerminal("uninstalled")).toBe(true);
    expect(isTerminal("active")).toBe(false);
  });

  it("isActive", () => {
    expect(isActive("active")).toBe(true);
    expect(isActive("loaded")).toBe(false);
  });

  it("canSuspend", () => {
    expect(canSuspend("active")).toBe(true);
    expect(canSuspend("loaded")).toBe(false);
  });

  it("canResume", () => {
    expect(canResume("suspended")).toBe(true);
    expect(canResume("active")).toBe(false);
  });

  it("canDeactivate", () => {
    expect(canDeactivate("active")).toBe(true);
    expect(canDeactivate("initialized")).toBe(true);
    expect(canDeactivate("suspended")).toBe(true);
    expect(canDeactivate("loaded")).toBe(false);
  });
});
