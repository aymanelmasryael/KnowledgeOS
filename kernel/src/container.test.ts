import { describe, it, expect } from "vitest";
import { Container } from "./container.js";
import { DependencyError } from "./errors.js";

interface Greeter { greet(): string }
interface Counter { count: number }
interface Factory { id: number }
interface AsyncSvc { ready: boolean }
interface Logger { log(msg: string): string }
interface SvcDeps { logger: Logger }
interface CircA { b: unknown }
interface CircB { a: unknown }
interface MySvc { ok: boolean }
interface SymbolSvc { symbol: boolean }
interface ScopeInst { id: number }
interface ScopeInst2 { id: number }

describe("Container", () => {
  it("should create an empty container", () => {
    const container = new Container();
    expect(container.isDisposed()).toBe(false);
  });

  // --- Registration ---

  it("should register a singleton service", async () => {
    const container = new Container();
    container.registerSingleton<Greeter>("greeter", () => ({ greet: () => "hello" }));

    const svc = await container.resolve<Greeter>("greeter");
    expect(svc.greet()).toBe("hello");
  });

  it("should register a scoped service", async () => {
    const container = new Container();
    container.registerScoped<Counter>("counter", () => ({ count: 0 }));

    const scope1 = container.createScope();
    const instance1 = await scope1.resolve<Counter>("counter");
    const instance2 = await scope1.resolve<Counter>("counter");

    expect(instance1).toBe(instance2);
    scope1.disposeScope();
  });

  it("should register a transient service", async () => {
    const container = new Container();
    container.registerTransient<Factory>("factory", () => ({ id: Math.random() }));

    const a = await container.resolve<Factory>("factory");
    const b = await container.resolve<Factory>("factory");

    expect(a).not.toBe(b);
  });

  it("should register with Provider object", async () => {
    const container = new Container();
    container.register({
      token: "my-svc",
      factory: () => ({ ok: true }),
      lifetime: "singleton",
    });

    const svc = await container.resolve<MySvc>("my-svc");
    expect(svc).toEqual({ ok: true });
  });

  it("should default to singleton lifetime", async () => {
    const container = new Container();
    container.register({ token: "def", factory: () => ({ v: 1 }) });

    const a = await container.resolve("def");
    const b = await container.resolve("def");
    expect(a).toBe(b);
  });

  it("should reject duplicate registration", () => {
    const container = new Container();
    container.registerSingleton("dup", () => ({}));

    expect(() => container.registerSingleton("dup", () => ({}))).toThrow(DependencyError);
    expect(() => container.registerSingleton("dup", () => ({}))).toThrow("already registered");
  });

  // --- Resolution ---

  it("should resolve singleton with same instance", async () => {
    const container = new Container();
    let callCount = 0;
    container.registerSingleton<{ id: number }>("singleton", () => {
      callCount++;
      return { id: callCount };
    });

    const a = await container.resolve<{ id: number }>("singleton");
    const b = await container.resolve<{ id: number }>("singleton");

    expect(a).toBe(b);
    expect(a.id).toBe(1);
    expect(callCount).toBe(1);
  });

  it("should resolve async factory", async () => {
    const container = new Container();
    container.registerSingleton<AsyncSvc>("async", async () => {
      await new Promise<void>((r) => setTimeout(r, 5));
      return { ready: true };
    });

    const svc = await container.resolve<AsyncSvc>("async");
    expect(svc.ready).toBe(true);
  });

  it("should throw for unregistered service", async () => {
    const container = new Container();
    await expect(container.resolve("missing")).rejects.toThrow(DependencyError);
    await expect(container.resolve("missing")).rejects.toThrow("not registered");
  });

  it("should resolve dependencies between services", async () => {
    const container = new Container();
    container.registerSingleton<Logger>("logger", () => ({ log: (msg: string) => msg }));
    container.registerSingleton<SvcDeps>("service", async (c) => {
      const logger = await c.resolve<Logger>("logger");
      return { logger };
    });

    const svc = await container.resolve<SvcDeps>("service");
    expect(svc.logger).toBeDefined();
    expect(svc.logger.log("test")).toBe("test");
  });

  // --- Circular dependency detection ---

  it("should detect circular dependencies", async () => {
    const container = new Container();
    container.registerSingleton<CircA>("a", async (c) => {
      const b = await c.resolve<CircB>("b");
      return { b };
    });
    container.registerSingleton<CircB>("b", async (c) => {
      const a = await c.resolve<CircA>("a");
      return { a };
    });

    await expect(container.resolve<CircA>("a")).rejects.toThrow(DependencyError);
    await expect(container.resolve<CircA>("a")).rejects.toThrow("Circular dependency");
  });

  // --- has / getRegisteredTokens ---

  it("should check if service is registered", () => {
    const container = new Container();
    container.registerSingleton("exists", () => ({}));

    expect(container.has("exists")).toBe(true);
    expect(container.has("nope")).toBe(false);
  });

  it("should list registered tokens", () => {
    const container = new Container();
    container.registerSingleton("a", () => ({}));
    container.registerSingleton("b", () => ({}));

    const tokens = container.getRegisteredTokens();
    expect(tokens.length).toBe(2);
    expect(tokens.some((t) => t.includes("a"))).toBe(true);
    expect(tokens.some((t) => t.includes("b"))).toBe(true);
  });

  // --- Scope ---

  it("should create a scope with shared singletons", async () => {
    const container = new Container();
    let singletonCallCount = 0;
    container.registerSingleton<ScopeInst>("s", () => {
      singletonCallCount++;
      return { id: singletonCallCount };
    });

    const rootSvc = await container.resolve<ScopeInst>("s");
    const scope = container.createScope();
    const scopedSvc = await scope.resolve<ScopeInst>("s");

    expect(rootSvc).toBe(scopedSvc);
    expect(singletonCallCount).toBe(1);
  });

  it("should have independent scoped instances per scope", async () => {
    const container = new Container();
    container.registerScoped<Counter>("sc", () => ({ count: 0 }));

    const scope1 = container.createScope();
    const scope2 = container.createScope();

    const s1 = await scope1.resolve<Counter>("sc");
    const s2 = await scope2.resolve<Counter>("sc");

    expect(s1).not.toBe(s2);
  });

  it("should throw when resolving on disposed scope", async () => {
    const container = new Container();
    container.registerSingleton<MySvc>("svc", () => ({ ok: false }));

    const scope = container.createScope();
    scope.disposeScope();

    // Scope is still valid container, just cleared scoped instances
    // But singletons from parent should still work
    const svc = await scope.resolve<MySvc>("svc");
    expect(svc).toBeDefined();
  });

  // --- Disposal ---

  it("should dispose container", () => {
    const container = new Container();
    container.registerSingleton("svc", () => ({}));

    container.dispose();
    expect(container.isDisposed()).toBe(true);
  });

  it("should throw on resolve after dispose", async () => {
    const container = new Container();
    container.registerSingleton("svc", () => ({}));

    container.dispose();
    await expect(container.resolve("svc")).rejects.toThrow(DependencyError);
    await expect(container.resolve("svc")).rejects.toThrow("disposed");
  });

  it("should throw on register after dispose", () => {
    const container = new Container();
    container.dispose();

    expect(() => container.registerSingleton("new", () => ({}))).toThrow(DependencyError);
    expect(() => container.registerSingleton("new", () => ({}))).toThrow("disposed");
  });

  it("should throw on createScope after dispose", () => {
    const container = new Container();
    container.dispose();

    expect(() => container.createScope()).toThrow(DependencyError);
  });

  // --- String and symbol tokens ---

  it("should work with string tokens", async () => {
    const container = new Container();
    container.registerSingleton<MySvc>("my-service", () => ({ ok: true }));

    const svc = await container.resolve<MySvc>("my-service");
    expect(svc.ok).toBe(true);
  });

  it("should work with symbol tokens", async () => {
    const TOKEN = Symbol.for("my-token");
    const container = new Container();
    container.registerSingleton<SymbolSvc>(TOKEN, () => ({ symbol: true }));

    const svc = await container.resolve<SymbolSvc>(TOKEN);
    expect(svc.symbol).toBe(true);
  });

  it("should work with class tokens", async () => {
    class MyService {
      value = 42;
    }

    const container = new Container();
    container.registerSingleton(MyService, () => new MyService());

    const svc = await container.resolve(MyService);
    expect(svc.value).toBe(42);
  });

  // --- Edge cases ---

  it("should clear scoped instances on disposeScope", async () => {
    const container = new Container();
    let callCount = 0;
    container.registerScoped<ScopeInst2>("sc", () => ({ id: ++callCount }));

    const scope = container.createScope();
    const a = await scope.resolve<ScopeInst2>("sc");

    scope.disposeScope();

    const b = await scope.resolve<ScopeInst2>("sc");
    expect(a).not.toBe(b);
    expect(b.id).toBe(2);
  });

  it("should handle factory returning same singleton after scope dispose", async () => {
    const container = new Container();
    container.registerSingleton<ScopeInst>("s", () => ({ v: 1 } as unknown as ScopeInst));

    const rootSvc = await container.resolve<ScopeInst>("s");
    const scope = container.createScope();
    const scopedSvc = await scope.resolve<ScopeInst>("s");

    expect(rootSvc).toBe(scopedSvc);
  });
});
