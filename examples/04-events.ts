/**
 * Example 04: EventBus — Publish/Subscribe, Event History, Priority
 *
 * Run: npx tsx examples/04-events.ts
 *
 * Demonstrates:
 *   1. Creating an EventBus directly
 *   2. Subscribing with different priorities
 *   3. Publishing events with data
 *   4. Async event handlers
 *   5. Error isolation (one bad handler doesn't break others)
 *   6. Event statistics
 *   7. Unsubscribing and cleanup
 *
 * Note: The Kernel wraps an EventBus internally.
 * This example uses it standalone for clarity.
 */

import { EventBus } from "../kernel/src/index.js";

async function main() {
  console.log("╔════════════════════════════════════════════╗");
  console.log("║   Example 04: EventBus                      ║");
  console.log("╚════════════════════════════════════════════╝\n");

  // 1. Create EventBus
  console.log("1. Creating EventBus with error isolation...");
  const bus = new EventBus({ maxRetries: 2, errorIsolation: true });
  console.log(`   Event types: ${bus.eventTypes().length}\n`);

  // 2. Subscribe with different priorities
  console.log("2. Subscribing to 'user.login' events...");

  const received: string[] = [];

  bus.on("user.login", (event) => {
    const msg = `[HIGH] User ${event.data} logged in at ${new Date(event.timestamp).toISOString()}`;
    received.push(msg);
    console.log(`   ${msg}`);
  }, 100);

  bus.on("user.login", (event) => {
    const msg = `[LOW] Login event: ${event.data}`;
    received.push(msg);
    console.log(`   ${msg}`);
  }, 0);

  const asyncSub = bus.on("user.login", async (event) => {
    await new Promise((r) => setTimeout(r, 50));
    const msg = `[ASYNC] Processed login for ${event.data}`;
    received.push(msg);
    console.log(`   ${msg}`);
  }, 50);

  console.log(`   Subscriptions: ${bus.totalSubscriptions()}\n`);

  // 3. Emit events
  console.log("3. Emitting events...");

  await bus.emit({
    type: "user.login",
    source: "auth-service",
    data: "alice",
    metadata: { ip: "192.168.1.100", userAgent: "ExampleApp/1.0" },
  });

  await bus.emit({
    type: "user.login",
    source: "auth-service",
    data: "bob",
  });

  await bus.emit({
    type: "user.logout",
    source: "auth-service",
    data: "alice",
  });

  console.log();

  // 4. Error isolation demo
  console.log("4. Error isolation (bad handler doesn't break others):");

  bus.on("test.errors", () => {
    throw new Error("Handler failed!");
  });

  bus.on("test.errors", (event) => {
    console.log(`   ✓ Good handler received: ${event.data}`);
  });

  await bus.emit({ type: "test.errors", source: "demo", data: "after error" });
  console.log(`   Event errors: ${bus.getErrorCount()}\n`);

  // 5. Event stats
  console.log("5. EventBus statistics:");
  const stats = bus.getStats();
  console.log(`   Event types:       ${stats.eventTypes}`);
  console.log(`   Total subscriptions: ${stats.totalSubscriptions}`);
  console.log(`   Emit count:        ${stats.emitCount}`);
  console.log(`   Error count:       ${stats.errorCount}\n`);

  // 6. Unsubscribe and verify
  console.log("6. Unsubscribing...");
  asyncSub.unsubscribe();
  const afterUnsub = bus.totalSubscriptions();
  console.log(`   Subscriptions remaining: ${afterUnsub}`);
  console.log(`   Events received total: ${received.length}\n`);

  // 7. Clear all
  console.log("7. Clearing all subscriptions...");
  bus.clear();
  console.log(`   Subscriptions after clear: ${bus.totalSubscriptions()}`);
  console.log(`   Done ✓`);
}

main().catch((err) => {
  console.error("Example failed:", err);
  process.exit(1);
});
