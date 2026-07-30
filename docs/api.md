# Public API

The Public API (Layer 2) is the official contract between applications/sdks and the KnowledgeOS platform. Every operation goes through this layer. Nothing accesses the kernel or subsystems directly.

## Operations — 27 total

| Group | Operations |
|-------|------------|
| **Knowledge** (8) | create, get, update, delete, list, exists, bulk_create, search_by_properties |
| **Graph** (7) | get_node, add_node, add_edge, delete_node, traverse, get_neighbors, find_path |
| **Search** (4) | query, suggest, index_build, index_clear |
| **Event** (5) | emit, subscribe, unsubscribe, list_types, history |
| **System** (3) | status, describe, shutdown |

## Error Codes — 29 total

| Category | Codes | Examples |
|----------|-------|---------|
| Authentication | 3 | API-AUTH-001 (AuthenticationRequired), API-AUTH-002 (InvalidToken) |
| Authorization | 3 | API-AUTHZ-001 (InsufficientPermissions), API-AUTHZ-003 (ScopeViolation) |
| Validation | 5 | API-VAL-001 (RequestValidationFailed), API-VAL-005 (ConstraintViolation) |
| Not Found | 3 | API-NF-001 (OperationNotFound), API-NF-002 (ResourceNotFound) |
| Conflict | 3 | API-CF-001 (Conflict), API-CF-002 (VersionConflict) |
| Rate Limit | 2 | API-RL-001 (RateLimitExceeded), API-RL-002 (QuotaExceeded) |
| Timeout | 2 | API-TO-001 (RequestTimeout), API-TO-002 (OperationTimeout) |
| Internal | 3 | API-INT-001 (InternalServerError), API-INT-003 (DependencyFailure) |
| Transport | 2 | API-TR-001 (UnsupportedTransport), API-TR-002 (SerializationError) |
| Contract | 3 | API-CT-001 (ContractViolation), API-CT-002 (DeprecatedOperation), API-CT-003 (ExperimentalOperation) |

## Architecture

```
Request → Transport Adapter → Request Context → Validation Pipeline
  → Middleware Chain → Interceptor Chain → Operation Handler → Response
```

## Key Features

- **Self-describing**: `api.describe()` returns all operations, error codes, capabilities, permissions, and transport support
- **Contract-based**: Every operation has a registered contract with input/output field schemas
- **Multi-transport**: REST and GraphQL transport adapters (implemented); gRPC (interface ready)
- **Lifecycle events**: 8 pipeline events (request_received → before_validation → validation_completed → before_execution → execution_started → execution_completed → response_created → response_sent)
- **Pluggable**: Middleware, interceptors, and transport adapters are all pluggable

## Tests

167 tests across 11 test files.

## Generated API Reference

A complete HTML API Reference is available at [docs/api/index.html](api/index.html), generated from TypeScript source via TypeDoc. It covers all 7 workspaces: Kernel, Persistence, Graph, Search, Plugins, Public API, and TypeScript SDK.

Regenerate with:

```bash
npm run docs:api
```

## Specifications

- [Public API Architecture](../specs/Public-API-Architecture-Specification.md)
- [Public API Data Model](../specs/Public-API-Data-Model-Specification.md)
- [Public API Operations](../specs/Public-API-Operations-Specification.md)
- [Public API Runtime](../specs/Public-API-Runtime-Specification.md)
- [Public API Validation](../specs/Public-API-Validation-Specification.md)
