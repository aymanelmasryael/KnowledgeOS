# FAQ

## General

**What is KnowledgeOS?**  
KnowledgeOS is a platform for managing knowledge infrastructure — providing graph, search, persistence, plugins, and a unified SDK. It is not an application, database, or note-taking tool. It is an operating system for knowledge.

**Why "Operating System"?**  
Just as Windows manages files and Linux manages processes, KnowledgeOS manages knowledge objects, their relationships, search, and extensibility. Applications build on top of it rather than rebuilding these services.

**Is it production-ready?**  
KnowledgeOS v1.0.0-alpha.1 is the Foundation Cycle. It is tested (794 tests), audited, and certified for public alpha. It is ready for experimentation and feedback but not yet for production workloads.

## Technical

**What storage backends are available?**  
Currently: in-memory (MemoryBackend) and no-op (NullBackend). SQLite and PostgreSQL backends are planned pending community evidence.

**Can I run KnowledgeOS as a server?**  
Not yet. The Public API defines transport adapters (REST, GraphQL) but a running server has not been implemented. Currently, the platform is used as a library.

**Is the SDK published on npm?**  
Not yet. The TypeScript SDK is part of the monorepo and can be used via workspace references. npm publication is planned when justified by usage demand.

**What languages does the SDK support?**  
Only TypeScript. Go, Java, Python, Rust, and Swift stubs were removed from the alpha — they will be added when community evidence justifies them.

## Architecture

**Why does the API depend on the Kernel?**  
The Public API uses Kernel types (error hierarchy) and the EventBus. This is a pragmatic design choice — API errors extend KernelError, and the API emits lifecycle events through the Kernel's EventBus. Pure layering would separate these, but the coupling is minimal and deliberate.

**How do subsystems communicate?**  
Exclusively through the EventBus. No subsystem imports another subsystem directly. This is verified by automated dependency cycle checks (madge) and architectural audits.

**Can I add a new storage backend?**  
Yes. Implement the `PersistenceBackend` interface and pass it to `PersistenceAPI.initialize()`. The interface defines 8 methods: init, save, load, appendEvent, loadEvents, clear, health, close.

## Contributing

**How do I contribute?**  
Open an issue first, discuss your proposal, then submit a PR. See [CONTRIBUTING.md](../CONTRIBUTING.md) for details.

**What is the Engineering Charter?**  
Three principles: (1) No implementation without justified requirements. (2) No requirements without verified evidence. (3) No decision outranks evidence. Full charter: [ENGINEERING-CHARTER.md](ENGINEERING-CHARTER.md).

**What kind of contributions are needed?**  
Feedback, bug reports, usage experience, and documented evidence of what works and what doesn't. The next engineering cycle will be driven by community evidence.

## Status

**What is the current version?**  
v1.0.0-alpha.1.

**What is the Foundation Cycle?**  
The first engineering cycle that built all 4 layers (Kernel, Subsystems, Public API, SDK). It is now closed. Engineering is idle; operations and evidence collection are active.

**When is the next release?**  
When verified community evidence justifies it. See the Engineering Charter for the decision process.
