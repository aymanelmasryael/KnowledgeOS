<div align="center">
  <img src="ael-logo.svg" alt="AEL Digital Studio" width="80">
  <br><br>
  <h1>KnowledgeOS</h1>
  <em>Knowledge Operating System</em>
  <br><br>
  <strong>Created by Ayman Elmasry</strong><br>
  <em>AEL Digital Studio™</em>
</div>

---

## What is KnowledgeOS?

KnowledgeOS is a Knowledge Operating System built with a layered architecture and a disciplined, evidence-governed engineering process.

```
Application
    ↓
SDK (TypeScript)
    ↓
Public API Contract Layer
    ↓
Kernel + Subsystems
```

## Architecture

| Layer | Component | Status |
|-------|-----------|--------|
| Foundation | Kernel | ✅ v1.0.0-alpha.1 |
| Subsystem | Persistence | ✅ v1.0.0-alpha.1 |
| Subsystem | Graph | ✅ v1.0.0-alpha.1 |
| Subsystem | Search & Indexing | ✅ v1.0.0-alpha.1 |
| Subsystem | Plugin System | ✅ v1.0.0-alpha.1 |
| Contract | Public API | ✅ v1.0.0-alpha.1 |
| SDK | TypeScript SDK | ✅ v1.0.0-alpha.1 |

## Metrics

| Metric | Value |
|--------|-------|
| Source Files | 74 |
| Test Files | 55 |
| Tests | 794/794 |
| Workspaces | 7 |
| tsc --noEmit | ✅ Clean |
| eslint | ✅ Clean |

## Quick Start

```typescript
import { KnowledgeClient } from "@knowledgeos/sdk";

const client = KnowledgeClient.builder()
  .endpoint("http://localhost:3000")
  .tokenAuth("your-token")
  .build();

// Knowledge
const result = await client.knowledge().get("object-id");

// Graph
const node = await client.graph().getNode("node-id");

// Search
const results = await client.search().search({
  query: "your query",
  graphId: "graph-id",
});

// Discovery
const platform = await client.discovery().describe();
console.log(platform.operations);
```

## Engineering Charter

```text
No implementation without justified requirements.
No requirements without verified evidence.
No decision outranks evidence.
```

Read the full charter: [ENGINEERING-CHARTER.md](docs/ENGINEERING-CHARTER.md)

## Project Status

```
KnowledgeOS

Engineering Charter:   v1.0 Adopted
Foundation Cycle:      Closed
Operating State:       Operational

Engineering:           Closed
Operations:            Active
Evidence Collection:   Active

Next Cycle:            Pending verified evidence
```

## Documentation

- [Architecture Specification](specs/)
- [Engineering Charter](docs/ENGINEERING-CHARTER.md)
- [Stage Reports](docs/)
- [ADRs](docs/)

## License

© 2026 AEL Digital Studio — Ayman Elmasry. All rights reserved.

---

<div align="center">
  <sub>────────────────────────────────</sub>
  <br><br>
  <strong>KnowledgeOS</strong><br>
  <em>Designed and engineered by Ayman Elmasry</em>
  <br><br>
  <strong>AEL Digital Studio™</strong><br>
  <em>AEL Vision Framework v2.2</em><br>
  <em>AEL Prompt IP System v1.0</em>
  <br><br>
  <sub>© 2026 AEL Digital Studio — Ayman Elmasry. All rights reserved.</sub>
</div>
