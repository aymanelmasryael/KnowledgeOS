/**
 * Example 01: Kernel Boot, Lifecycle & Configuration
 *
 * Run: npx tsx examples/01-basic.ts
 *
 * Demonstrates:
 *   1. Creating a Kernel with configuration
 *   2. Boot and start lifecycle
 *   3. Service registration and DI container
 *   4. State transitions and stats
 *   5. Graceful shutdown
 */

import { Kernel } from "../kernel/src/index.js";

async function main() {
  console.log("╔════════════════════════════════════════════╗");
  console.log("║   Example 01: Kernel Boot & Lifecycle      ║");
  console.log("╚════════════════════════════════════════════╝\n");

  // 1. Create Kernel with configuration
  console.log("1. Creating Kernel with configuration...");

  const kernel = new Kernel({
    config: {
      appName: "Example 01",
      debug: false,
      version: "1.0.0",
    },
  });

  console.log(`   Initial state: ${kernel.getState()}\n`);

  // 2. Boot and start
  console.log("2. Booting...");
  await kernel.run();
  console.log(`   State after run: ${kernel.getState()}`);
  console.log(`   Uptime: ${kernel.getStats().uptime}ms\n`);

  // 3. Register services
  console.log("3. Registering services...");

  kernel.registerService({
    name: "greeter",
    version: "1.0.0",
    description: "A simple greeting service",
    capabilities: ["greeting"],
    factory: () => ({
      hello: (name: string) => `Hello, ${name}!`,
      goodbye: (name: string) => `Goodbye, ${name}!`,
    }),
  });

  kernel.registerService({
    name: "calculator",
    version: "1.0.0",
    description: "Basic arithmetic operations",
    capabilities: ["math"],
    factory: () => ({
      add: (a: number, b: number) => a + b,
      multiply: (a: number, b: number) => a * b,
    }),
  });

  console.log(`   Services registered: ${kernel.getStats().servicesRegistered}\n`);

  // 4. Dependency Injection
  console.log("4. Dependency Injection...");

  kernel.register("config.appName", () => "Example 01 - Basic");
  const appName = await kernel.resolve("config.appName");
  console.log(`   Resolved appName: ${appName}\n`);

  // 5. Kernel stats
  console.log("5. Kernel Statistics:");
  const stats = kernel.getStats();
  console.log(`   State:              ${stats.state}`);
  console.log(`   Uptime:             ${stats.uptime}ms`);
  console.log(`   Services:           ${stats.servicesRegistered}`);
  console.log(`   Event types:        ${stats.eventTypes}`);
  console.log(`   Total events:       ${stats.totalEvents}`);
  console.log(`   Event errors:       ${stats.eventErrors}\n`);

  // 6. Lifecycle history
  console.log("6. Lifecycle history (last 3 transitions):");
  const history = kernel.getLifecycleHistory
    ? kernel.getLifecycleHistory()
    : [];
  for (const t of history.slice(-3)) {
    console.log(`   ${t.from} → ${t.to}`);
  }

  // 7. Graceful stop
  console.log("\n7. Shutting down...");
  await kernel.stop();
  console.log(`   State: ${kernel.getState()}`);
  console.log("   Done ✓");
}

main().catch((err) => {
  console.error("Example failed:", err);
  process.exit(1);
});
