# Document 12.1 — SDK Architecture Specification

**Layer:** SDK  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** SDK architectural boundaries, responsibilities, principles, platform targets, and constraints  
**Part of:** KnowledgeOS Architecture — SDK Layer  
**Depends On:** 11.1 (Public API Architecture), 11.2 (Public API Data Contracts), 11.4 (Public API Operations)

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [Architectural Position](#2-architectural-position)
3. [Design Principles](#3-design-principles)
4. [SDK Role](#4-sdk-role)
5. [Responsibilities](#5-responsibilities)
6. [Non-Responsibilities](#6-non-responsibilities)
7. [Platform Targets](#7-platform-targets)
8. [SDK Structure](#8-sdk-structure)
9. [Layer Relationships](#9-layer-relationships)
10. [Design Constraints](#10-design-constraints)
11. [SDK Surface Overview](#11-sdk-surface-overview)
12. [Transport Binding](#12-transport-binding)
13. [Versioning Strategy](#13-versioning-strategy)
14. [Future Extensibility](#14-future-extensibility)

---

## 1. Purpose

This document defines the architectural boundaries, responsibilities, and design principles of the SDK layer within KnowledgeOS. The SDK wraps the Public API into ergonomic, language-native client libraries that application and plugin developers use to interact with the platform.

---

## 2. Architectural Position

### 2.1 Layer Diagram

```text
┌─────────────────────────────────────────────────────┐
│                  Application Code                    │
│  ┌────────────┬────────────┬────────────────────┐   │
│  │ Web Apps   │ CLI Tools  │ IDE Extensions     │   │
│  └────────────┴────────────┴────────────────────┘   │
├─────────────────────────────────────────────────────┤
│                       SDK                            │
│  ┌──────────────────────────────────────────────┐   │
│  │          KnowledgeOS Client Libraries         │   │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────────┐  │   │
│  │  │  Client   │ │  Models  │ │  Transport   │  │   │
│  │  └──────────┘ └──────────┘ └──────────────┘  │   │
│  └──────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────┤
│                    Public API                        │
│  ┌──────────────────────────────────────────────┐   │
│  │           KnowledgeOS API Facade              │   │
│  └──────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────┤
│                      Kernel                         │
├─────────────────────────────────────────────────────┤
│                 Knowledge Object                    │
├─────────────────────────────────────────────────────┤
│             Knowledge Object Runtime                │
├─────────────────────────────────────────────────────┤
│              Knowledge Graph (Model)                │
├─────────────────────────────────────────────────────┤
│          Knowledge Graph Runtime (Execution)        │
├─────────────────────────────────────────────────────┤
│     ┌──────────────┬──────────────┬──────────────┐  │
│     │  Persistence  │    Search    │    Plugin    │  │
│     └──────────────┴──────────────┴──────────────┘  │
├─────────────────────────────────────────────────────┤
│                      Domains                        │
├─────────────────────────────────────────────────────┤
│                      Engines                        │
└─────────────────────────────────────────────────────┘
```

### 2.2 Positional Rules

| Rule | Description |
|------|-------------|
| SDK sits **above** the Public API | It consumes the API as a client |
| SDK sits **below** application code | Applications consume the SDK |
| SDK **depends on** the Public API | All operations go through the API |
| SDK **does not** depend on internal subsystems | No direct Kernel, Graph, or Persistence access |
| SDK is **language-native** | Follows idioms of the target language |
| SDK is **transport-bound** | Binds to one transport (HTTP, WebSocket, In-Process) |

---

## 3. Design Principles

| ID | Principle | Description |
|----|-----------|-------------|
| SK-1 | API Wrapper | The SDK wraps the Public API; it does not reimplement platform logic. |
| SK-2 | Language-Native | The SDK follows idioms, patterns, and conventions of the target language. |
| SK-3 | Type-Safe | The SDK provides strong typing for all operations, models, and errors. |
| SK-4 | Transport-Bound | Each SDK targets a specific transport (HTTP, WebSocket, In-Process). |
| SK-5 | Fail-Safe | The SDK handles network errors, timeouts, and retries gracefully. |
| SK-6 | Discoverable | The SDK exposes capabilities and operations through self-documenting interfaces. |
| SK-7 | Observable | The SDK provides hooks for logging, tracing, and metrics. |
| SK-8 | Minimal Footprint | The SDK has no external dependencies beyond the target language standard library. |
| SK-9 | Backward Compatible | The SDK follows semantic versioning with backward compatibility guarantees. |
| SK-10 | Offline-Aware | The SDK handles connectivity loss gracefully where possible. |

---

## 4. SDK Role

### 4.1 What the SDK Is

The SDK is a **client library** that wraps the KnowledgeOS Public API into ergonomic, language-native interfaces. It provides:

- Typed client classes for every API operation
- Model classes for every API resource
- Transport-specific networking (HTTP, WebSocket, In-Process)
- Error handling with structured error types
- Configuration and authentication management
- Retry and timeout logic
- Serialization and deserialization

### 4.2 What the SDK Is Not

- The SDK is **not** the Public API — it consumes the API
- The SDK is **not** the Platform — it does not execute business logic
- The SDK is **not** a Plugin — it does not run inside the platform
- The SDK is **not** a Runtime — it does not manage Knowledge Objects directly
- The SDK is **not** a Framework — it does not impose application architecture

---

## 5. Responsibilities

| Responsibility | Description |
|----------------|-------------|
| **API Client** | Provide typed client classes for all 24 API operations |
| **Model Binding** | Provide model classes matching API data contracts (11.2) |
| **Transport** | Handle HTTP/WebSocket/In-Process networking |
| **Serialization** | Serialize requests and deserialize responses (JSON, MessagePack) |
| **Authentication** | Manage API keys, tokens, and authentication context |
| **Configuration** | Manage SDK configuration (base URL, timeout, retries) |
| **Error Handling** | Translate API errors into typed, language-native error types |
| **Retry Logic** | Implement configurable retry with backoff for transient failures |
| **Timeout Management** | Enforce per-request and per-operation timeouts |
| **Connection Management** | Manage connection pools, keep-alive, and cleanup |
| **Logging** | Provide hooks for request/response logging |
| **Tracing** | Propagate correlation IDs and request IDs |
| **Versioning** | Manage API version negotiation |
| **Capability Discovery** | Query available operations and capabilities at runtime |

---

## 6. Non-Responsibilities

| Non-Responsibility | Owner | Reason |
|--------------------|-------|--------|
| Business logic | Application Code | SDK is a transport layer |
| Platform execution | Public API / Kernel | SDK delegates all operations to the API |
| Knowledge Object management | Application Code | SDK provides access, not management |
| Graph traversal logic | Application Code | SDK provides API access, not graph algorithms |
| Search indexing | Application Code | SDK provides search operations, not indexing |
| Plugin lifecycle | Plugin Subsystem | SDK is not a plugin |
| Session management | Application Code | SDK is stateless per request (like the API) |
| Caching | Application Code | SDK does not cache (optional caching layer may be added) |

---

## 7. Platform Targets

### 7.1 Primary Platforms

| Platform | Language | Transport | Package Manager | Priority |
|----------|----------|-----------|-----------------|----------|
| JavaScript/TypeScript | TypeScript | HTTP + WebSocket | npm | Primary |
| Python | Python 3.12+ | HTTP | pip | Primary |
| Swift | Swift 5.9+ | HTTP + In-Process | Swift Package Manager | Primary |

### 7.2 Secondary Platforms

| Platform | Language | Transport | Package Manager | Priority |
|----------|----------|-----------|-----------------|----------|
| Java | Java 17+ | HTTP | Maven/Gradle | Secondary |
| Go | Go 1.22+ | HTTP | Go Modules | Secondary |
| Rust | Rust 2024+ | HTTP | Cargo | Secondary |

### 7.3 Platform Rules

| Rule | Description |
|------|-------------|
| Primary platforms are fully supported | All 24 operations, full type safety |
| Secondary platforms are supported | All 24 operations, language-appropriate typing |
| All platforms share the same API contract | Operations, models, and errors are identical |
| All platforms follow language idioms | Naming conventions, error handling, async patterns |
| All platforms have minimal dependencies | Standard library preferred |

### 7.4 Language-Specific Conventions

| Language | Naming | Async Pattern | Error Pattern | Type System |
|----------|--------|---------------|---------------|-------------|
| TypeScript | camelCase | Promises / async-await | Typed errors | Interfaces + types |
| Python | snake_case | async/await | Exceptions | Dataclasses + enums |
| Swift | camelCase | async/await | throws | Structs + enums |
| Java | camelCase | CompletableFuture | checked exceptions | Records + enums |
| Go | camelCase | channels / goroutines | error interface | structs + interfaces |
| Rust | snake_case | async/await | Result<T, E> | structs + enums |

---

## 8. SDK Structure

### 8.1 High-Level Components

```text
┌─────────────────────────────────────────────────────────┐
│                     KnowledgeOS SDK                      │
│                                                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │                  Client                           │   │
│  │  (main entry point; delegates to operation groups)│   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │              Operation Groups                      │   │
│  │  ┌──────────┐ ┌───────┐ ┌────────┐ ┌─────────┐  │   │
│  │  │Knowledge │ │ Graph │ │ Search │ │ System  │  │   │
│  │  └──────────┘ └───────┘ └────────┘ └─────────┘  │   │
│  │  ┌──────────┐ ┌───────────┐                       │   │
│  │  │  Event   │ │  Domain   │                       │   │
│  │  └──────────┘ └───────────┘                       │   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │                  Models                           │   │
│  │  (typed request/response/resource models)         │   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │                  Transport                        │   │
│  │  (HTTP, WebSocket, In-Process adapters)           │   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │                  Errors                           │   │
│  │  (typed error hierarchy mapping API errors)       │   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │                  Configuration                    │   │
│  │  (base URL, auth, timeout, retries, logging)      │   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

### 8.2 Component Responsibilities

| Component | Description |
|-----------|-------------|
| **Client** | Main entry point; delegates to operation group classes |
| **Operation Groups** | Typed interfaces for each API operation group |
| **Models** | Language-native model classes matching API data contracts |
| **Transport** | Networking layer; handles HTTP/WebSocket/In-Process |
| **Errors** | Typed error hierarchy mapping API error codes |
| **Configuration** | SDK configuration and authentication management |

---

## 9. Layer Relationships

### 9.1 Dependency Graph

```text
Application Code
  ↓
SDK (Client → Operation Groups → Transport)
  ↓
Public API (API Facade)
  ↓
Kernel
  ↓
Platform Subsystems
```

### 9.2 Relationship Rules

| Rule | Description |
|------|-------------|
| Application Code depends on the SDK | The SDK is the primary interface |
| The SDK depends on the Public API | All operations go through the API |
| The SDK does NOT depend on internal subsystems | No direct Kernel, Graph, or Persistence access |
| The SDK does NOT depend on the Kernel | The SDK is an external client |
| The SDK is a thin wrapper | It adds type safety and convenience, not logic |

---

## 10. Design Constraints

| ID | Constraint | Description |
|----|------------|-------------|
| DC-SK-1 | API Wrapper Only | The SDK must not reimplement platform logic. |
| DC-SK-2 | No Internal Access | The SDK must not access internal subsystems directly. |
| DC-SK-3 | Type Safety | The SDK must provide strong typing for all interfaces. |
| DC-SK-4 | Minimal Dependencies | The SDK must not require external dependencies beyond the standard library. |
| DC-SK-5 | Language-Native | The SDK must follow idioms of the target language. |
| DC-SK-6 | Transport-Specific | Each SDK targets a specific transport. |
| DC-SK-7 | Backward Compatible | The SDK must follow semantic versioning. |
| DC-SK-8 | Observable | The SDK must provide hooks for logging and tracing. |
| DC-SK-9 | Fail-Safe | The SDK must handle network errors gracefully. |
| DC-SK-10 | Deterministic | The SDK must produce consistent results for the same inputs. |

---

## 11. SDK Surface Overview

### 11.1 Client Surface

| Component | Description |
|-----------|-------------|
| `KnowledgeOSClient` | Main client class; entry point for all operations |
| `KnowledgeOperations` | CRUD operations on Knowledge Objects |
| `GraphOperations` | Graph traversal and mutation operations |
| `SearchOperations` | Full-text search and discovery operations |
| `EventOperations` | Event subscription and publishing operations |
| `DomainOperations` | Domain-specific operation execution |
| `SystemOperations` | Platform introspection operations |

### 11.2 Configuration Surface

| Component | Description |
|-----------|-------------|
| `SDKConfiguration` | Base URL, API version, timeout, retries |
| `AuthenticationConfiguration` | API keys, tokens, credentials |
| `TransportConfiguration` | HTTP/WebSocket/In-Process settings |
| `LoggingConfiguration` | Log level, log destination |

### 11.3 Error Surface

| Component | Description |
|-----------|-------------|
| `SDKError` | Base error class for all SDK errors |
| `ValidationError` | Request validation errors |
| `AuthenticationError` | Authentication failures |
| `AuthorizationError` | Authorization failures |
| `NotFoundError` | Resource not found errors |
| `ConflictError` | Resource conflict errors |
| `RateLimitError` | Rate limit exceeded errors |
| `TimeoutError` | Request timeout errors |
| `NetworkError` | Network connectivity errors |
| `InternalError` | Internal SDK errors |

---

## 12. Transport Binding

### 12.1 Transport Selection

| Transport | Use Case | SDK Target |
|-----------|----------|------------|
| HTTP/REST | Web applications, general purpose | TypeScript, Python, Java, Go, Rust |
| WebSocket | Real-time applications, event subscriptions | TypeScript, Python |
| In-Process | Same-process applications, testing | TypeScript, Swift |

### 12.2 Transport Rules

| Rule | Description |
|------|-------------|
| Each SDK targets one primary transport | Transport is a build-time selection |
| All transports share the same API contract | Operations and models are identical |
| Transport-specific features are optional | WebSocket for events, In-Process for testing |
| Transport selection does not affect the API surface | Same Client class, same operations |
| Transport adapters are pluggable | Future transports can be added |

---

## 13. Versioning Strategy

### 13.1 SDK Version

| Artifact | Version | Description |
|----------|---------|-------------|
| SDK (all platforms) | `1.0.0` | Initial stable release |

### 13.2 Versioning Rules

- SDK version follows semantic versioning (`MAJOR.MINOR.PATCH`).
- MAJOR: Breaking changes to the SDK surface.
- MINOR: New operations, new optional parameters, new features.
- PATCH: Bug fixes, documentation, non-functional changes.

### 13.3 Compatibility Matrix

| SDK Version | API Version | Compatibility |
|-------------|-------------|---------------|
| 1.0.x | 1.0.x | Full |
| 1.1.x | 1.0.x, 1.1.x | Forward compatible |
| 2.0.x | 2.0.x | Major breaking change |

---

## 14. Future Extensibility

### 14.1 Additional Platforms

Future versions may add SDKs for:
- Kotlin
- C#
- Ruby
- PHP

### 14.2 Additional Transports

Future versions may support:
- gRPC
- GraphQL
- Server-Sent Events (SSE)

### 14.3 Additional Features

Future versions may add:
- Automatic retry with exponential backoff
- Request/response caching
- Batch operations
- Streaming results
- Offline mode with sync
- Webhook integration
