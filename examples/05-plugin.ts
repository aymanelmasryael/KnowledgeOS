/**
 * Example 05: Plugin System — Registration, Lifecycle, Capabilities
 *
 * Run: npx tsx examples/05-plugin.ts
 *
 * Demonstrates:
 *   1. Creating a PluginAPI instance
 *   2. Installing plugins from manifests
 *   3. Lifecycle: load → initialize → activate
 *   4. PluginContext: eventBus, graph, search, logger proxies
 *   5. Capability negotiation and permission model
 *   6. Suspending and resuming plugins
 *   7. Deactivating and uninstalling
 */

import { PluginAPI } from "../plugins/src/index.js";
import type { PluginManifest, PluginContext } from "../plugins/src/index.js";

async function main() {
  console.log("╔════════════════════════════════════════════╗");
  console.log("║   Example 05: Plugin System                  ║");
  console.log("╚════════════════════════════════════════════╝\n");

  // 1. Create PluginAPI
  console.log("1. Creating PluginAPI...");
  const plugins = new PluginAPI();
  console.log(`   Active plugins: ${plugins.getActive().length}\n`);

  // 2. Define plugin manifests
  console.log("2. Defining plugin manifests...");

  const analyticsPlugin: PluginManifest = {
    id: "analytics-tracker",
    name: "Analytics Tracker",
    version: "1.0.0",
    type: "service",
    description: "Tracks graph access patterns and emits analytics events",
    author: "KnowledgeOS Team",
    platform: { minVersion: "1.0.0", maxVersion: "2.0.0" },
    capabilities: ["graph:read", "event:publish"],
    dependencies: [],
    entryPoint: "./analytics.js",
    permissions: {
      graph: { read: true, write: false, traverse: true },
      runtime: { create: false, read: false, update: false, delete: false },
      search: { query: false, index: false },
      persistence: { read: false, write: false },
      event: { publish: true, subscribe: true },
      ui: { render: false, interact: false },
    },
  };

  const searchEnhancerPlugin: PluginManifest = {
    id: "search-enhancer",
    name: "Search Enhancer",
    version: "1.0.0",
    type: "service",
    description: "Enhances search results with synonym expansion and re-ranking",
    author: "KnowledgeOS Team",
    platform: { minVersion: "1.0.0", maxVersion: "2.0.0" },
    capabilities: ["search:query", "search:index"],
    dependencies: [{ pluginId: "analytics-tracker", versionRange: ">=1.0.0", required: false }],
    entryPoint: "./search-enhancer.js",
    permissions: {
      graph: { read: false, write: false, traverse: false },
      runtime: { create: false, read: false, update: false, delete: false },
      search: { query: true, index: true },
      persistence: { read: false, write: false },
      event: { publish: false, subscribe: false },
      ui: { render: false, interact: false },
    },
  };

  console.log(`   Defined: ${analyticsPlugin.id}, ${searchEnhancerPlugin.id}\n`);

  // 3. Install plugins
  console.log("3. Installing plugins...");
  const installed1 = plugins.install(analyticsPlugin);
  const installed2 = plugins.install(searchEnhancerPlugin);
  console.log(`   Installed: ${installed1.name} (${installed1.state})`);
  console.log(`   Installed: ${installed2.name} (${installed2.state})`);
  console.log(`   Total installed: ${plugins.getAll().length}\n`);

  // 4. Lifecycle: load → initialize → activate
  console.log("4. Activating Analytics Tracker...");
  plugins.load(installed1.pluginId);
  plugins.initialize(installed1.pluginId);

  const ctx1: PluginContext = plugins.activate(installed1.pluginId);
  console.log(`   State: ${plugins.get(installed1.pluginId)?.state}`);
  console.log(`   Capabilities granted: ${ctx1.capabilities.join(", ")}`);

  // Use the plugin context
  ctx1.logger.info("Analytics tracker activated");
  ctx1.eventBus.publish("analytics.page_view", { page: "/docs", userId: "user-123" });
  console.log();

  // 5. Activate search enhancer
  console.log("5. Activating Search Enhancer...");
  plugins.load(installed2.pluginId);
  plugins.initialize(installed2.pluginId);
  const ctx2: PluginContext = plugins.activate(installed2.pluginId);
  console.log(`   State: ${plugins.get(installed2.pluginId)?.state}`);
  ctx2.logger.info("Search enhancer activated");

  // Use search proxy
  const searchResults = ctx2.search.search("knowledge", { maxResults: 5 });
  console.log(`   Search proxy returned: ${searchResults.length} results`);
  console.log();

  // 6. Suspending and resuming
  console.log("6. Suspending Analytics Tracker...");
  plugins.suspend(installed1.pluginId);
  console.log(`   State: ${plugins.get(installed1.pluginId)?.state}`);

  console.log("   Resuming...");
  plugins.resume(installed1.pluginId);
  console.log(`   State: ${plugins.get(installed1.pluginId)?.state}\n`);

  // 7. Plugin info
  console.log("7. Plugin info:");
  const info1 = plugins.getInfo(installed1.pluginId);
  console.log(`   ${info1?.name}: ${info1?.state} (uptime: ${info1?.uptime}ms)`);

  const info2 = plugins.getInfo(installed2.pluginId);
  console.log(`   ${info2?.name}: ${info2?.state} (uptime: ${info2?.uptime}ms)\n`);

  // 8. Clean shutdown
  console.log("8. Shutting down all plugins...");
  plugins.shutdown();
  console.log(`   Active plugins: ${plugins.getActive().length}`);
  console.log(`   Total plugins: ${plugins.getAll().length}`);
  console.log(`   Done ✓`);
}

main().catch((err) => {
  console.error("Example failed:", err);
  process.exit(1);
});
