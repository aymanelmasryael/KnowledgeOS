import { describe, it, expect } from "vitest";
import { Config } from "./config.js";

describe("Config", () => {
  it("should create an instance", () => {
    const config = new Config({ name: "test" });
    expect(config).toBeDefined();
  });

  it("should get values by key", () => {
    const config = new Config({ name: "test", port: 3000 });

    expect(config.get("name")).toBe("test");
    expect(config.get("port")).toBe(3000);
  });

  it("should get nested values by path", () => {
    const config = new Config({
      server: { host: "localhost", port: 3000 },
    });

    expect(config.getByPath("server.host")).toBe("localhost");
    expect(config.getByPath("server.port")).toBe(3000);
  });

  it("should return undefined for missing paths", () => {
    const config = new Config({ name: "test" });

    expect(config.getByPath("missing")).toBeUndefined();
    expect(config.getByPath("nested.missing")).toBeUndefined();
  });

  it("should return all keys", () => {
    const config = new Config({ name: "test", port: 3000 });

    expect(config.keys()).toEqual(["name", "port"]);
  });

  it("should check key existence", () => {
    const config = new Config({ name: "test" });

    expect(config.has("name")).toBe(true);
    expect(config.has("missing")).toBe(false);
  });

  it("should return immutable object", () => {
    const config = new Config({ name: "test" });
    const obj = config.toObject();

    expect(() => {
      (obj as Record<string, unknown>).name = "changed";
    }).toThrow();
  });

  it("should not be modified after creation", () => {
    const data = { name: "test" };
    const config = new Config(data);

    data.name = "changed";

    expect(config.get("name")).toBe("test");
  });
});
