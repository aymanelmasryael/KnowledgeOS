/* ═══════════════════════════════════════════════════════════════
   AEL KnowledgeOS — System Kernel v1.0
   
   This is NOT a UI script.
   This is a System Kernel that manages all engines
   and orchestrates the KnowledgeOS Runtime.
   
   Rule: No encyclopedia logic. No data. No content.
   Rule: Every Engine is independent.
   Rule: Kernel knows all engines. Engines do not know each other.
   Rule: Engines communicate via Kernel or EventBus.
   ═══════════════════════════════════════════════════════════════ */

// ─── EventBus ───────────────────────────────────────────────────
// Central communication hub. No engine talks to another directly.

class EventBus {
    #listeners;
    #history;

    constructor() {
        this.#listeners = new Map();
        this.#history = [];
    }

    on(event, callback, options = {}) {
        if (!this.#listeners.has(event)) {
            this.#listeners.set(event, []);
        }
        this.#listeners.get(event).push({ callback, once: options.once || false });
        return () => this.off(event, callback);
    }

    once(event, callback) {
        return this.on(event, callback, { once: true });
    }

    off(event, callback) {
        if (!this.#listeners.has(event)) return;
        const entries = this.#listeners.get(event).filter(e => e.callback !== callback);
        this.#listeners.set(event, entries);
    }

    emit(event, data = {}) {
        this.#history.push({ event, data, timestamp: Date.now() });
        if (!this.#listeners.has(event)) return;
        const entries = this.#listeners.get(event);
        for (const entry of entries) {
            entry.callback(data);
            if (entry.once) this.off(event, entry.callback);
        }
    }

    getHistory(event = null) {
        if (event) return this.#history.filter(e => e.event === event);
        return [...this.#history];
    }

    clear() {
        this.#listeners.clear();
        this.#history = [];
    }
}


// ─── Logger ─────────────────────────────────────────────────────
// System-wide logging with levels and timestamps.

class Logger {
    #minLevel;
    #entries;

    static LEVELS = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3, FATAL: 4 };

    constructor(minLevel = 'INFO') {
        this.#minLevel = Logger.LEVELS[minLevel] ?? 1;
        this.#entries = [];
    }

    #log(level, component, message, data = null) {
        if (Logger.LEVELS[level] < this.#minLevel) return;
        const entry = {
            level,
            component,
            message,
            data,
            timestamp: Date.now()
        };
        this.#entries.push(entry);
        const tag = `[${level}][${component}]`;
        const style = level === 'ERROR' || level === 'FATAL'
            ? 'color: #EF4444'
            : level === 'WARN'
            ? 'color: #EAB308'
            : 'color: #94A3B8';
        console.log(`%c${tag} ${message}`, style, data ?? '');
        return entry;
    }

    debug(component, msg, data) { return this.#log('DEBUG', component, msg, data); }
    info(component, msg, data)  { return this.#log('INFO', component, msg, data); }
    warn(component, msg, data)  { return this.#log('WARN', component, msg, data); }
    error(component, msg, data) { return this.#log('ERROR', component, msg, data); }
    fatal(component, msg, data) { return this.#log('FATAL', component, msg, data); }

    getEntries(level = null) {
        if (level) return this.#entries.filter(e => e.level === level);
        return [...this.#entries];
    }

    clear() { this.#entries = []; }
}


// ─── Settings ───────────────────────────────────────────────────
// Global settings store with persistence hooks.

class Settings {
    #store;
    #defaults;
    #eventBus;

    constructor(eventBus) {
        this.#eventBus = eventBus;
        this.#defaults = {
            theme: 'dark',
            sidebarOpen: true,
            language: 'en',
            debugMode: false
        };
        this.#store = { ...this.#defaults };
    }

    get(key) {
        return this.#store[key] ?? this.#defaults[key] ?? null;
    }

    set(key, value) {
        const prev = this.#store[key];
        this.#store[key] = value;
        this.#eventBus.emit('settings:changed', { key, value, prev });
    }

    getAll() {
        return { ...this.#store };
    }

    reset() {
        this.#store = { ...this.#defaults };
        this.#eventBus.emit('settings:reset');
    }
}


// ─── ThemeManager ───────────────────────────────────────────────
// Manages light/dark theme and applies to DOM.

class ThemeManager {
    #settings;
    #eventBus;

    constructor(settings, eventBus) {
        this.#settings = settings;
        this.#eventBus = eventBus;
    }

    init() {
        const theme = this.#settings.get('theme');
        this.apply(theme);
        this.#eventBus.on('settings:changed', ({ key }) => {
            if (key === 'theme') this.apply(this.#settings.get('theme'));
        });
    }

    apply(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        this.#settings.set('theme', theme);
    }

    toggle() {
        const current = this.#settings.get('theme');
        this.apply(current === 'dark' ? 'light' : 'dark');
    }

    getCurrent() {
        return this.#settings.get('theme');
    }
}


// ─── Router ─────────────────────────────────────────────────────
// URL-based routing for module navigation.

class Router {
    #routes;
    #current;
    #eventBus;

    constructor(eventBus) {
        this.#eventBus = eventBus;
        this.#routes = new Map();
        this.#current = null;
    }

    register(path, config = {}) {
        this.#routes.set(path, config);
    }

    navigate(path) {
        if (!this.#routes.has(path)) return;
        this.#current = path;
        this.#eventBus.emit('router:navigated', { path, config: this.#routes.get(path) });
    }

    getCurrent() {
        return this.#current;
    }

    getRoutes() {
        return new Map(this.#routes);
    }
}


// ─── StateManager ───────────────────────────────────────────────
// Centralized state container with subscriptions.

class StateManager {
    #state;
    #subscribers;
    #eventBus;

    constructor(eventBus) {
        this.#eventBus = eventBus;
        this.#state = {};
        this.#subscribers = new Map();
    }

    get(key) {
        return key ? this.#state[key] : { ...this.#state };
    }

    set(key, value) {
        const prev = this.#state[key];
        this.#state[key] = value;
        this.#eventBus.emit('state:changed', { key, value, prev });
        this.#notify(key, value, prev);
    }

    subscribe(key, callback) {
        if (!this.#subscribers.has(key)) {
            this.#subscribers.set(key, []);
        }
        this.#subscribers.get(key).push(callback);
        return () => {
            const subs = this.#subscribers.get(key).filter(cb => cb !== callback);
            this.#subscribers.set(key, subs);
        };
    }

    #notify(key, value, prev) {
        const subs = this.#subscribers.get(key) ?? [];
        for (const cb of subs) cb(value, prev);
    }

    reset() {
        this.#state = {};
        this.#eventBus.emit('state:reset');
    }
}


// ─── Registry ───────────────────────────────────────────────────
// Central registry for all system components.

class Registry {
    #items;
    #eventBus;

    constructor(eventBus) {
        this.#eventBus = eventBus;
        this.#items = new Map();
    }

    register(name, instance, metadata = {}) {
        if (this.#items.has(name)) {
            throw new Error(`Registry: "${name}" is already registered`);
        }
        this.#items.set(name, { instance, metadata, registeredAt: Date.now() });
        this.#eventBus.emit('registry:registered', { name, metadata });
    }

    get(name) {
        const entry = this.#items.get(name);
        return entry ? entry.instance : null;
    }

    has(name) {
        return this.#items.has(name);
    }

    getAll() {
        const result = {};
        for (const [name, entry] of this.#items) {
            result[name] = entry.metadata;
        }
        return result;
    }

    getMetadata(name) {
        const entry = this.#items.get(name);
        return entry ? entry.metadata : null;
    }

    unregister(name) {
        if (!this.#items.has(name)) return;
        this.#items.delete(name);
        this.#eventBus.emit('registry:unregistered', { name });
    }
}


// ─── Loader ─────────────────────────────────────────────────────
// Handles loading and lifecycle of modules/plugins.

class Loader {
    #loaded;
    #eventBus;

    constructor(eventBus) {
        this.#eventBus = eventBus;
        this.#loaded = new Map();
    }

    async load(id, factory) {
        if (this.#loaded.has(id)) {
            return this.#loaded.get(id);
        }
        try {
            this.#eventBus.emit('loader:loading', { id });
            const instance = await factory();
            this.#loaded.set(id, { instance, loadedAt: Date.now() });
            this.#eventBus.emit('loader:loaded', { id });
            return instance;
        } catch (err) {
            this.#eventBus.emit('loader:error', { id, error: err });
            throw err;
        }
    }

    unload(id) {
        if (!this.#loaded.has(id)) return;
        this.#loaded.delete(id);
        this.#eventBus.emit('loader:unloaded', { id });
    }

    isLoaded(id) {
        return this.#loaded.has(id);
    }

    getLoaded() {
        return [...this.#loaded.keys()];
    }
}


// ─── ModuleManager ──────────────────────────────────────────────
// Manages registered knowledge modules.

class ModuleManager {
    #modules;
    #active;
    #eventBus;

    constructor(eventBus) {
        this.#eventBus = eventBus;
        this.#modules = new Map();
        this.#active = null;
    }

    register(id, config) {
        this.#modules.set(id, {
            id,
            ...config,
            status: 'registered'
        });
        this.#eventBus.emit('module:registered', { id, config });
    }

    activate(id) {
        if (!this.#modules.has(id)) return;
        if (this.#active) {
            const prev = this.#modules.get(this.#active);
            prev.status = 'idle';
            this.#eventBus.emit('module:deactivated', { id: this.#active });
        }
        this.#active = id;
        const mod = this.#modules.get(id);
        mod.status = 'active';
        this.#eventBus.emit('module:activated', { id, config: mod });
    }

    deactivate(id) {
        if (this.#active !== id) return;
        const mod = this.#modules.get(id);
        mod.status = 'idle';
        this.#active = null;
        this.#eventBus.emit('module:deactivated', { id });
    }

    getActive() {
        return this.#active;
    }

    getAll() {
        return [...this.#modules.values()];
    }
}


// ─── PluginManager ──────────────────────────────────────────────
// Manages plugins that extend system functionality.

class PluginManager {
    #plugins;
    #eventBus;

    constructor(eventBus) {
        this.#eventBus = eventBus;
        this.#plugins = new Map();
    }

    async register(id, pluginFactory) {
        if (this.#plugins.has(id)) return;
        try {
            const plugin = await pluginFactory();
            this.#plugins.set(id, {
                id,
                instance: plugin,
                status: 'registered'
            });
            if (typeof plugin.install === 'function') {
                plugin.install(this.#eventBus);
            }
            this.#eventBus.emit('plugin:registered', { id });
        } catch (err) {
            this.#eventBus.emit('plugin:error', { id, error: err });
        }
    }

    uninstall(id) {
        const plugin = this.#plugins.get(id);
        if (!plugin) return;
        if (typeof plugin.instance.uninstall === 'function') {
            plugin.instance.uninstall();
        }
        this.#plugins.delete(id);
        this.#eventBus.emit('plugin:uninstalled', { id });
    }

    get(id) {
        const entry = this.#plugins.get(id);
        return entry ? entry.instance : null;
    }

    getAll() {
        return [...this.#plugins.keys()];
    }
}


// ─── KnowledgeEngine ────────────────────────────────────────────
// Placeholder engine for future knowledge management.

class KnowledgeEngine {
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.name = 'KnowledgeEngine';
    }

    init() {}
    start() {}
    shutdown() {}
}


// ─── GraphEngine ────────────────────────────────────────────────
// Placeholder engine for graph/relationship data.

class GraphEngine {
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.name = 'GraphEngine';
    }

    init() {}
    start() {}
    shutdown() {}
}


// ─── SearchEngine ───────────────────────────────────────────────
// Placeholder engine for search functionality.

class SearchEngine {
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.name = 'SearchEngine';
    }

    init() {}
    start() {}
    shutdown() {}
}


// ─── VisualizationEngine ────────────────────────────────────────
// Placeholder engine for rendering visualizations.

class VisualizationEngine {
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.name = 'VisualizationEngine';
    }

    init() {}
    start() {}
    shutdown() {}
}


// ─── StorageEngine ──────────────────────────────────────────────
// Placeholder engine for data persistence.

class StorageEngine {
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.name = 'StorageEngine';
    }

    init() {}
    start() {}
    shutdown() {}
}


// ─── Renderer ───────────────────────────────────────────────────
// Manages DOM rendering and UI updates.

class Renderer {
    #eventBus;
    #container;

    constructor(eventBus) {
        this.#eventBus = eventBus;
        this.#container = null;
    }

    init(containerId) {
        this.#container = document.getElementById(containerId);
        this.#eventBus.emit('renderer:initialized');
    }

    render(html) {
        if (!this.#container) return;
        this.#container.innerHTML = html;
        this.#eventBus.emit('renderer:rendered');
    }

    clear() {
        if (!this.#container) return;
        this.#container.innerHTML = '';
    }

    getContainer() {
        return this.#container;
    }
}


// ═════════════════════════════════════════════════════════════════
// KERNEL
// ═════════════════════════════════════════════════════════════════

class Kernel {
    #eventBus;
    #logger;
    #settings;
    #themeManager;
    #router;
    #stateManager;
    #registry;
    #loader;
    #moduleManager;
    #pluginManager;
    #renderer;

    // Domain engines
    #knowledgeEngine;
    #graphEngine;
    #searchEngine;
    #visualizationEngine;
    #storageEngine;

    #booted;
    #startTime;

    constructor() {
        this.#booted = false;
        this.#startTime = null;

        // Core infrastructure
        this.#eventBus = new EventBus();
        this.#logger = new Logger('INFO');
        this.#settings = new Settings(this.#eventBus);
        this.#themeManager = new ThemeManager(this.#settings, this.#eventBus);
        this.#router = new Router(this.#eventBus);
        this.#stateManager = new StateManager(this.#eventBus);
        this.#registry = new Registry(this.#eventBus);
        this.#loader = new Loader(this.#eventBus);
        this.#moduleManager = new ModuleManager(this.#eventBus);
        this.#pluginManager = new PluginManager(this.#eventBus);
        this.#renderer = new Renderer(this.#eventBus);

        // Domain engines
        this.#knowledgeEngine = new KnowledgeEngine(this.#eventBus);
        this.#graphEngine = new GraphEngine(this.#eventBus);
        this.#searchEngine = new SearchEngine(this.#eventBus);
        this.#visualizationEngine = new VisualizationEngine(this.#eventBus);
        this.#storageEngine = new StorageEngine(this.#eventBus);
    }

    // ─── Boot Sequence ───────────────────────────────────────
    async boot() {
        this.#startTime = Date.now();
        this.#logger.info('Kernel', 'Boot sequence initiated');

        await this.#initialize();
        await this.#register();
        await this.#load();
        await this.#start();

        this.#booted = true;
        this.#eventBus.emit('kernel:ready');
        this.#logger.info('Kernel', 'System ready');
    }

    async #initialize() {
        this.#logger.info('Kernel', 'Initializing core systems');

        this.#renderer.init('kosViewport');
        this.#themeManager.init();

        this.#eventBus.on('settings:changed', ({ key, value }) => {
            this.#logger.debug('Kernel', `Setting changed: ${key}`, value);
        });

        this.#eventBus.on('module:activated', ({ id }) => {
            this.#updateStatusBar(id);
        });

        this.#setupUIEvents();

        this.#updateProgressBar(20);
        this.#updateBootText('Core systems initialized');
    }

    async #register() {
        this.#logger.info('Kernel', 'Registering engines');

        this.#registry.register('EventBus', this.#eventBus, { type: 'core', version: '1.0' });
        this.#registry.register('Logger', this.#logger, { type: 'core', version: '1.0' });
        this.#registry.register('Settings', this.#settings, { type: 'core', version: '1.0' });
        this.#registry.register('ThemeManager', this.#themeManager, { type: 'core', version: '1.0' });
        this.#registry.register('Router', this.#router, { type: 'core', version: '1.0' });
        this.#registry.register('StateManager', this.#stateManager, { type: 'core', version: '1.0' });
        this.#registry.register('Registry', this.#registry, { type: 'core', version: '1.0' });
        this.#registry.register('Loader', this.#loader, { type: 'core', version: '1.0' });
        this.#registry.register('ModuleManager', this.#moduleManager, { type: 'core', version: '1.0' });
        this.#registry.register('PluginManager', this.#pluginManager, { type: 'core', version: '1.0' });
        this.#registry.register('Renderer', this.#renderer, { type: 'core', version: '1.0' });

        this.#registry.register('KnowledgeEngine', this.#knowledgeEngine, { type: 'domain', version: '1.0' });
        this.#registry.register('GraphEngine', this.#graphEngine, { type: 'domain', version: '1.0' });
        this.#registry.register('SearchEngine', this.#searchEngine, { type: 'domain', version: '1.0' });
        this.#registry.register('VisualizationEngine', this.#visualizationEngine, { type: 'domain', version: '1.0' });
        this.#registry.register('StorageEngine', this.#storageEngine, { type: 'domain', version: '1.0' });

        this.#updateProgressBar(50);
        this.#updateBootText('Engines registered');
    }

    async #load() {
        this.#logger.info('Kernel', 'Loading modules');

        this.#updateProgressBar(75);
        this.#updateBootText('Modules loaded');
    }

    async #start() {
        this.#logger.info('Kernel', 'Starting engines');

        this.#knowledgeEngine.init();
        this.#graphEngine.init();
        this.#searchEngine.init();
        this.#visualizationEngine.init();
        this.#storageEngine.init();

        this.#knowledgeEngine.start();
        this.#graphEngine.start();
        this.#searchEngine.start();
        this.#visualizationEngine.start();
        this.#storageEngine.start();

        this.#updateStatusBarStart();

        this.#updateProgressBar(100);
        this.#updateBootText('System ready');

        this.#eventBus.emit('kernel:engines:started');
    }

    shutdown() {
        this.#logger.info('Kernel', 'Shutdown initiated');

        this.#storageEngine.shutdown();
        this.#visualizationEngine.shutdown();
        this.#searchEngine.shutdown();
        this.#graphEngine.shutdown();
        this.#knowledgeEngine.shutdown();

        this.#eventBus.emit('kernel:shutdown');
        this.#eventBus.clear();
        this.#booted = false;

        this.#logger.info('Kernel', 'System halted');
    }

    // ─── UI Boot Animation ───────────────────────────────────
    #updateBootText(text) {
        const el = document.getElementById('kosBootText');
        if (el) el.textContent = text;
    }

    #updateProgressBar(percent) {
        const bar = document.getElementById('kosProgressBar');
        if (bar) bar.style.width = `${percent}%`;
    }

    async #hideBootScreen() {
        const screen = document.getElementById('kosBootScreen');
        if (screen) {
            screen.setAttribute('data-state', 'hidden');
            await new Promise(r => setTimeout(r, 400));
            screen.style.display = 'none';
        }
    }

    #setupUIEvents() {
        const sidebarToggle = document.getElementById('kosSidebarToggle');
        const themeToggle = document.getElementById('kosThemeToggle');
        const statusIndicator = document.getElementById('kosStatusIndicator');

        if (sidebarToggle) {
            sidebarToggle.addEventListener('click', () => {
                const shell = document.getElementById('kos');
                const isOpen = shell.getAttribute('data-sidebar') === 'open';
                shell.setAttribute('data-sidebar', isOpen ? 'collapsed' : 'open');
                this.#settings.set('sidebarOpen', !isOpen);
            });
        }

        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
                this.#themeManager.toggle();
            });
        }

        if (statusIndicator) {
            statusIndicator.setAttribute('data-status', 'booting');
            this.#eventBus.on('kernel:ready', () => {
                statusIndicator.setAttribute('data-status', 'ready');
            });
        }

        setTimeout(() => this.#hideBootScreen(), 800);
    }

    #updateStatusBar(moduleId) {
        const el = document.getElementById('kosCurrentModule');
        if (el) el.textContent = moduleId;
    }

    #updateStatusBarStart() {
        const countEl = document.getElementById('kosEngineCount');
        if (countEl) {
            const engines = this.#registry.getAll();
            countEl.textContent = `${Object.keys(engines).length} engines`;
        }
        this.#startUptimeCounter();
    }

    #startUptimeCounter() {
        const update = () => {
            if (!this.#booted) return;
            const elapsed = Date.now() - this.#startTime;
            const h = String(Math.floor(elapsed / 3600000)).padStart(2, '0');
            const m = String(Math.floor((elapsed % 3600000) / 60000)).padStart(2, '0');
            const s = String(Math.floor((elapsed % 60000) / 1000)).padStart(2, '0');
            const el = document.getElementById('kosUptime');
            if (el) el.textContent = `${h}:${m}:${s}`;
            requestAnimationFrame(update);
        };
        requestAnimationFrame(update);
    }

    // ─── Public API ──────────────────────────────────────────
    getEventBus()       { return this.#eventBus; }
    getLogger()         { return this.#logger; }
    getSettings()       { return this.#settings; }
    getThemeManager()   { return this.#themeManager; }
    getRouter()         { return this.#router; }
    getStateManager()   { return this.#stateManager; }
    getRegistry()       { return this.#registry; }
    getLoader()         { return this.#loader; }
    getModuleManager()  { return this.#moduleManager; }
    getPluginManager()  { return this.#pluginManager; }
    getRenderer()       { return this.#renderer; }

    isBooted()          { return this.#booted; }
}


// ═════════════════════════════════════════════════════════════════
// BOOT SEQUENCE
// ═════════════════════════════════════════════════════════════════

const kernel = new Kernel();
kernel.boot();
