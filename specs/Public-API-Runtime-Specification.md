# Document 11.3 — Public API Runtime Specification

**Layer:** Public API  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** Public API runtime behavior — request processing, authentication, routing, validation, rate limiting, error translation, concurrency, lifecycle, and shutdown  
**Part of:** KnowledgeOS Architecture — Public API Layer  
**Depends On:** 11.1 (Public API Architecture), 11.2 (Public API Data Contracts), Kernel Specification

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [Runtime Principles](#2-runtime-principles)
3. [Request Processing Pipeline](#3-request-processing-pipeline)
4. [Transport Normalization](#4-transport-normalization)
5. [Authentication Flow](#5-authentication-flow)
6. [Authorization Flow](#6-authorization-flow)
7. [Routing and Dispatch](#7-routing-and-dispatch)
8. [Validation Sequence](#8-validation-sequence)
9. [Rate Limiting](#9-rate-limiting)
10. [Request Execution](#10-request-execution)
11. [Response Construction](#11-response-construction)
12. [Error Translation](#12-error-error-translation)
13. [Concurrency Model](#13-concurrency-model)
14. [Request Lifecycle](#14-request-lifecycle)
15. [Timeout Handling](#15-timeout-handling)
16. [Dry Run Mode](#16-dry-run-mode)
17. [Audit Logging](#17-audit-logging)
18. [Platform Lifecycle Integration](#18-platform-lifecycle-integration)
19. [Shutdown Behavior](#19-shutdown-behavior)
20. [Runtime Constraints](#20-runtime-constraints)
21. [Runtime Invariants](#21-runtime-invariants)

---

## 1. Purpose

This document specifies the runtime behavior of the Public API. It defines how the API processes requests from receipt through authentication, validation, routing, execution, error translation, and response construction. The API remains a Facade that delegates to the Kernel — it never executes business logic directly.

---

## 2. Runtime Principles

| ID | Principle | Description |
|----|-----------|-------------|
| RP-1 | Facade Pattern | The API is a Facade — it delegates all execution to the Kernel. |
| RP-2 | Stateless Execution | Each request is processed independently with no implicit session state. |
| RP-3 | Deterministic Pipeline | The request processing pipeline executes in a fixed, predictable order. |
| RP-4 | Fail-Fast | Invalid requests are rejected as early as possible in the pipeline. |
| RP-5 | Graceful Degradation | Non-critical failures (rate limiting, audit logging) must not block request processing. |
| RP-6 | Error Translation | Internal errors are translated to public API errors. Internal details are never exposed. |
| RP-7 | Audit Completeness | Every request that reaches the Kernel is logged. Rejected requests are also logged. |
| RP-8 | Timeout Enforcement | Every request is subject to a maximum processing time. |

---

## 3. Request Processing Pipeline

### 3.1 Pipeline Stages

Every request flows through the following stages in order:

```text
Transport Adapter
        ↓
  1. Normalize
        ↓
  2. Authenticate
        ↓
  3. Authorize
        ↓
  4. Rate Limit Check
        ↓
  5. Validate Structure
        ↓
  6. Route
        ↓
  7. Dispatch to Kernel
        ↓
  8. Receive Result
        ↓
  9. Construct Response
        ↓
  10. Audit Log
        ↓
  Return to Caller
```

### 3.2 Stage Descriptions

| Stage | Description | Failure Behavior |
|-------|-------------|------------------|
| Normalize | Convert transport-specific request to canonical APIRequest | Return error immediately |
| Authenticate | Verify caller identity | Return AUTH error, reject |
| Authorize | Check caller permissions | Return AUTHZ error, reject |
| Rate Limit Check | Check caller rate limits | Return RATE_LIMIT error, reject |
| Validate Structure | Validate request structure against 11.2 | Return VALIDATION error, reject |
| Route | Route to appropriate operation handler | Return NOT_FOUND error |
| Dispatch to Kernel | Forward to Kernel via internal interface | Kernel processes |
| Receive Result | Receive Kernel execution result | — |
| Construct Response | Build APIResponse from Kernel result | — |
| Audit Log | Log request/response for audit | Non-blocking; failure does not affect response |

### 3.3 Early Rejection

| Rejection Point | Condition | Result |
|-----------------|-----------|--------|
| Normalize | Malformed request | VAL-001: Invalid request structure |
| Authenticate | Missing or invalid auth | AUTH-001: Authentication required |
| Authorize | Insufficient permissions | AUTHZ-001: Permission denied |
| Rate Limit | Rate limit exceeded | RL-001: Rate limit exceeded |
| Validate Structure | Structural validation failure | VAL-002: Invalid field value |
| Route | Unknown operation | NF-001: Operation not found |

---

## 4. Transport Normalization

### 4.1 Normalization Rules

| Rule | Description |
|------|-------------|
| All transport-specific requests are normalized to APIRequest | HTTP, WebSocket, CLI, In-Process |
| Missing optional fields use defaults | Per 11.2 specification |
| Transport-specific metadata is mapped to request metadata | Headers, query params, etc. |
| Request IDs are generated if not provided | UUID v4 |
| Timestamps are set if not provided | Current UTC time |

### 4.2 Transport Adapter Responsibilities

| Transport | Adapter Responsibility |
|-----------|----------------------|
| HTTP/REST | Map HTTP method + path + body to APIRequest |
| WebSocket | Map WebSocket message to APIRequest |
| CLI | Map CLI arguments to APIRequest |
| In-Process | Direct function call; no normalization needed |

---

## 5. Authentication Flow

### 5.1 Authentication Stages

```text
Request
  ↓
Extract Authentication Context
  ↓
Validate Authentication Context
  ↓
  ├── Valid → Continue to Authorization
  └── Invalid → Return AUTH-001 error
```

### 5.2 Authentication Rules

| Rule | Description |
|------|-------------|
| Every request must have a valid AuthenticationContext | Per 11.2 Section 9 |
| `callerId` must be non-empty | Empty caller IDs are rejected |
| `callerType` must be valid | One of: application, plugin, internal, system |
| Authentication is performed before authorization | Authentication determines who the caller is |
| Authentication failures are logged | For security audit |
| Authentication failures are fast | No Kernel interaction |

### 5.3 Authentication Errors

| Error Code | Description |
|------------|-------------|
| `AUTH-001` | Authentication required — no auth context provided |
| `AUTH-002` | Invalid credentials — auth context could not be verified |
| `AUTH-003` | Expired credentials — auth context has expired |
| `AUTH-004` | Suspicious activity — auth context flagged |
| `AUTH-005` | Authentication service unavailable — try again later |

---

## 6. Authorization Flow

### 6.1 Authorization Stages

```text
Authenticated Request
  ↓
Extract Required Permissions
  ↓
Check Caller Permissions
  ↓
  ├── Authorized → Continue to Rate Limit
  └── Unauthorized → Return AUTHZ-001 error
```

### 6.2 Authorization Rules

| Rule | Description |
|------|-------------|
| Authorization is performed after authentication | Must know who the caller is first |
| Required permissions are determined by the operation | Each operation defines its required permissions |
| Permissions are checked against the caller's permission set | From AuthenticationContext |
| Missing permissions result in authorization failure | AUTHZ-001 error |
| Authorization failures are logged | For security audit |
| Authorization failures are fast | No Kernel interaction |

### 6.3 Authorization Errors

| Error Code | Description |
|------------|-------------|
| `AUTHZ-001` | Permission denied — caller lacks required permission |
| `AUTHZ-002` | Resource access denied — caller cannot access this resource |
| `AUTHZ-003` | Operation not permitted — caller cannot perform this operation |
| `AUTHZ-004` | Rate limit exceeded — caller has exceeded permission scope |
| `AUTHZ-005` | Authorization service unavailable — try again later |

---

## 7. Routing and Dispatch

### 7.1 Routing Rules

| Rule | Description |
|------|-------------|
| Routing is based on operation name | From the request |
| Routes are registered at startup | All available operations are known |
| Unknown routes return NF-001 | Operation not found |
| Routes include operation metadata | Required permissions, rate limits, timeout |

### 7.2 Dispatch Rules

| Rule | Description |
|------|-------------|
| Dispatch goes through the Kernel | The API never bypasses the Kernel |
| The Kernel is the sole execution authority | Per 11.1 and Kernel Specification |
| Dispatch includes the full APIRequest | Kernel receives the normalized request |
| Dispatch includes caller context | For Kernel authorization and audit |
| Dispatch is synchronous for request-response operations | Caller waits for result |
| Dispatch is asynchronous for event subscriptions | Subscription returns immediately |

### 7.3 Routing Errors

| Error Code | Description |
|------------|-------------|
| `NF-001` | Operation not found — unknown operation name |
| `NF-002` | Resource not found — resource does not exist |
| `NF-003` | Domain not found — specified domain is not registered |
| `NF-004` | Engine not found — specified engine is not registered |

---

## 8. Validation Sequence

### 8.1 Validation Stages

```text
Request
  ↓
1. Structure Validation (API-level)
  ↓
2. Parameter Validation (operation-level)
  ↓
3. Business Validation (Kernel-level)
  ↓
  ├── Valid → Execute
  └── Invalid → Return validation error
```

### 8.2 Validation Levels

| Level | Owner | Description |
|-------|-------|-------------|
| Structure Validation | API Facade | Validates request structure against 11.2 |
| Parameter Validation | API Facade | Validates operation-specific parameters |
| Business Validation | Kernel | Validates business rules and domain constraints |

### 8.3 Validation Rules

| Rule | Description |
|------|-------------|
| Structure validation is performed first | Fail fast on invalid structure |
| Parameter validation is performed after structure | Only if structure is valid |
| Business validation is performed by the Kernel | After dispatch |
| Validation errors are translated to public API errors | Internal validation details are hidden |
| Validation errors are fast | No Kernel interaction for structure/parameter validation |
| Multiple validation errors are collected | Return all errors, not just the first |

---

## 9. Rate Limiting

### 9.1 Rate Limit Model

```text
Caller
  ↓
Check Rate Limit Store
  ↓
  ├── Under Limit → Continue, increment counter
  └── Over Limit → Return RL-001 error
```

### 9.2 Rate Limit Rules

| Rule | Description |
|------|-------------|
| Rate limits are per-caller | Based on `callerId` |
| Rate limits are configurable | Default limits per caller type |
| Rate limit windows are time-based | Rolling window (e.g., per minute, per hour) |
| Rate limit counters are in-memory | Fast, non-persistent |
| Rate limit headers are included in response | `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` |
| Rate limit failures are logged | For abuse detection |

### 9.3 Default Rate Limits

| Caller Type | Requests per Minute | Requests per Hour |
|-------------|--------------------|--------------------|
| `application` | 100 | 1000 |
| `plugin` | 500 | 5000 |
| `internal` | 10000 | 100000 |
| `system` | unlimited | unlimited |

### 9.4 Rate Limit Errors

| Error Code | Description |
|------------|-------------|
| `RL-001` | Rate limit exceeded — too many requests |
| `RL-002` | Rate limit window exceeded — wait before retrying |
| `RL-003` | Rate limit service unavailable — requests allowed |

---

## 10. Request Execution

### 10.1 Execution Rules

| Rule | Description |
|------|-------------|
| Execution is delegated to the Kernel | The API never executes business logic |
| The Kernel is the sole execution authority | Per 11.1 and Kernel Specification |
| Execution is synchronous for request-response operations | Caller waits for result |
| Execution is asynchronous for event subscriptions | Subscription returns immediately |
| Execution is subject to timeout | Per caller-specified or default timeout |
| Execution failures are translated to public API errors | Internal details are hidden |

### 10.2 Execution Context

```text
APIRequest
  ↓
Kernel receives:
  - Operation name
  - Parameters
  - AuthenticationContext
  - RequestOptions
  ↓
Kernel executes:
  - Routes to appropriate subsystem
  - Subsystem processes operation
  - Returns result
  ↓
API receives:
  - Execution result OR error
  - Duration
  - Metadata
```

---

## 11. Response Construction

### 11.1 Response Rules

| Rule | Description |
|------|-------------|
| Every request produces exactly one response | No partial responses |
| Responses follow the APIResponse structure | Per 11.2 Section 4 |
| Success responses include `result` | The operation result |
| Error responses include `error` | The translated error |
| `result` and `error` are mutually exclusive | Never both present |
| `duration` is the total pipeline time | From normalize to response |
| `requestId` echoes the request ID | For correlation |
| `timestamp` is the response creation time | ISO 8601 UTC |

### 11.2 Response Headers (HTTP Transport)

| Header | Description |
|--------|-------------|
| `X-Request-ID` | Echo of the request ID |
| `X-RateLimit-Limit` | Maximum requests in window |
| `X-RateLimit-Remaining` | Remaining requests in window |
| `X-RateLimit-Reset` | Window reset time (ISO 8601) |
| `X-API-Version` | API version used |
| `X-Duration` | Processing duration in ms |

---

## 12. Error Error Translation

### 12.1 Translation Rules

| Rule | Description |
|------|-------------|
| Internal errors are never exposed | Internal error messages, stack traces, etc. are hidden |
| Internal errors are mapped to public error codes | Per 11.2 Section 8 |
| Error translation is deterministic | Same internal error always produces same public error |
| Error translation preserves category and severity | From the internal error |
| Error translation may add suggestion | Helpful guidance for the caller |
| Error translation may add documentation link | For detailed error documentation |

### 12.2 Translation Table

| Internal Error | Public Error Code | Category |
|----------------|-------------------|----------|
| Validation failure | VAL-002 | validation |
| Authentication failure | AUTH-001 | authentication |
| Authorization failure | AUTHZ-001 | authorization |
| Resource not found | NF-002 | not_found |
| Resource conflict | CONFLICT-001 | conflict |
| Rate limit exceeded | RL-001 | rate_limit |
| Kernel error | INT-001 | internal |
| Subsystem error | INT-002 | internal |
| Timeout | INT-003 | internal |
| Not implemented | NI-001 | not_implemented |

### 12.3 Error Logging

| Rule | Description |
|------|-------------|
| Internal errors are logged with full details | For debugging |
| Public errors are logged without internal details | For audit |
| Error logs include request ID | For correlation |
| Error logs include caller ID | For security |
| Error logs include timestamp | For diagnostics |

---

## 13. Concurrency Model

### 13.1 Concurrency Rules

| Rule | Description |
|------|-------------|
| The API processes multiple requests concurrently | One request does not block another |
| Each request is independent | No shared state between requests |
| Concurrency is transport-managed | HTTP connections, WebSocket messages, etc. |
| The API does not manage threads | Thread management is transport-specific |
| Concurrent requests to the Kernel are serialized by the Kernel | The Kernel manages its own concurrency |

### 13.2 Concurrency Guarantees

| Guarantee | Description |
|-----------|-------------|
| Request isolation | One request's failure does not affect another |
| Deterministic execution | Same request produces same result regardless of concurrency |
| No race conditions | No shared mutable state between requests |
| Rate limiting is concurrent-safe | Rate limit counters are atomic |
| Audit logging is concurrent-safe | Logs are append-only |

---

## 14. Request Lifecycle

### 14.1 Lifecycle States

```text
Received
  ↓
Normalizing
  ↓
Authenticating
  ↓
Authorizing
  ↓
RateLimiting
  ↓
Validating
  ↓
Routing
  ↓
Dispatching
  ↓
Executing
  ↓
Constructing
  ↓
Logging
  ↓
Completed
```

### 14.2 Lifecycle State Descriptions

| State | Description |
|-------|-------------|
| Received | Request received by transport adapter |
| Normalizing | Converting to canonical APIRequest |
| Authenticating | Verifying caller identity |
| Authorizing | Checking caller permissions |
| RateLimiting | Checking rate limits |
| Validating | Validating request structure |
| Routing | Determining operation handler |
| Dispatching | Forwarding to Kernel |
| Executing | Kernel is processing |
| Constructing | Building APIResponse |
| Logging | Writing audit log |
| Completed | Response sent to caller |

### 14.3 Lifecycle Transitions

| From | To | Condition |
|------|----|-----------|
| Any | Error | Authentication, authorization, rate limit, or validation failure |
| Any | Timeout | Request exceeded timeout |
| Executing | Error | Kernel execution failed |
| Constructing | Completed | Response sent successfully |
| Logging | Completed | Audit log written (or failed non-blockingly) |

---

## 15. Timeout Handling

### 15.1 Timeout Rules

| Rule | Description |
|------|-------------|
| Every request has a maximum processing time | Default: 30 seconds |
| Callers may specify a custom timeout | Via `RequestOptions.timeout` |
| Timeout applies to the entire pipeline | From normalize to response |
| Timeout includes Kernel execution time | Kernel cannot exceed caller timeout |
| Timeout failures return INT-003 error | Internal timeout error |
| Timeout failures are logged | For diagnostics |

### 15.2 Timeout Defaults

| Operation Category | Default Timeout |
|-------------------|-----------------|
| Knowledge Operations | 30 seconds |
| Graph Operations | 30 seconds |
| Search Operations | 10 seconds |
| Domain Operations | 60 seconds |
| Event Operations | 5 seconds |
| System Operations | 5 seconds |

### 15.3 Timeout Errors

| Error Code | Description |
|------------|-------------|
| `INT-003` | Request timeout — processing exceeded maximum time |

---

## 16. Dry Run Mode

### 16.1 Dry Run Rules

| Rule | Description |
|------|-------------|
| Dry run is enabled via `RequestOptions.dryRun` | Default: `false` |
| Dry run validates the request without executing | All validation stages run |
| Dry run does not dispatch to the Kernel | No business logic executed |
| Dry run returns the validation result | Success or validation errors |
| Dry run is useful for testing and previewing | Callers can verify requests safely |
| Dry run is logged | For audit and debugging |

### 16.2 Dry Run Behavior

| Stage | Dry Run Behavior |
|-------|-----------------|
| Normalize | Executes normally |
| Authenticate | Executes normally |
| Authorize | Executes normally |
| Rate Limit | Executes normally |
| Validate Structure | Executes normally |
| Route | Executes normally |
| Dispatch | **Skipped** — no Kernel interaction |
| Construct Response | Returns validation success |
| Audit Log | Logs as dry run |

---

## 17. Audit Logging

### 17.1 Audit Log Entry

```typescript
interface AuditLogEntry {
  requestId: string;
  timestamp: string;
  callerId: string;
  callerType: CallerType;
  operation: string;
  status: ResponseStatus;
  duration: number;
  errorCode?: string;
  dryRun: boolean;
  transport: string;
  ipAddress?: string;
}
```

### 17.2 Audit Log Rules

| Rule | Description |
|------|-------------|
| Every request is logged | Including rejected requests |
| Audit log is non-blocking | Logging failures do not affect responses |
| Audit log entries include request ID | For correlation |
| Audit log entries include caller ID | For security |
| Audit log entries include operation | For diagnostics |
| Audit log entries include status | For monitoring |
| Audit log entries include duration | For performance analysis |
| Audit log entries include error code | For error tracking |

---

## 18. Platform Lifecycle Integration

### 18.1 Platform States and API Behavior

| Platform State | API Behavior |
|----------------|--------------|
| `initializing` | Returns NI-001 for all operations |
| `ready` | Normal operation |
| `degraded` | Normal operation with reduced capacity |
| `read_only` | Rejects mutation operations; allows reads |
| `shutting_down` | Returns NI-001 for new requests; processes in-flight |

### 18.2 Platform State Rules

| Rule | Description |
|------|-------------|
| The API checks platform state before dispatch | Rejects if platform cannot process |
| Platform state changes are propagated to the API | API is notified of state transitions |
| Read-only mode rejects mutations | Creates, updates, deletes are rejected |
| Degraded mode allows all operations | Caller accepts reduced capacity |
| Shutting down rejects new requests | In-flight requests are completed |

---

## 19. Shutdown Behavior

### 19.1 Shutdown Stages

```text
Shutdown Initiated
  ↓
Stop Accepting New Requests
  ↓
Wait for In-Flight Requests (grace period)
  ↓
Force-Cancel Remaining Requests
  ↓
Close Transport Connections
  ↓
Shutdown Complete
```

### 19.2 Shutdown Rules

| Rule | Description |
|------|-------------|
| New requests are rejected immediately | Returns NI-001: Shutting down |
| In-flight requests are given a grace period | Default: 10 seconds |
| After grace period, remaining requests are cancelled | Force-cancel with INT-004 error |
| Transport connections are closed | Graceful close |
| Shutdown is logged | For diagnostics |

### 19.3 Shutdown Errors

| Error Code | Description |
|------------|-------------|
| `NI-001` | Not available — platform is shutting down |
| `INT-004` | Request cancelled — platform shutdown forced cancellation |

---

## 20. Runtime Constraints

| ID | Constraint | Description |
|----|------------|-------------|
| DC-RT-1 | Pipeline Order | The request processing pipeline must execute stages in the defined order. |
| DC-RT-2 | Early Rejection | Invalid requests must be rejected as early as possible. |
| DC-RT-3 | No Business Logic | The API must not execute any business logic. |
| DC-RT-4 | Kernel Delegation | All execution must be delegated to the Kernel. |
| DC-RT-5 | Error Translation | Internal errors must be translated to public API errors. |
| DC-RT-6 | Timeout Enforcement | Every request must be subject to a maximum processing time. |
| DC-RT-7 | Audit Completeness | Every request that reaches the API must be logged. |
| DC-RT-8 | Concurrency Safety | The API must handle concurrent requests safely. |
| DC-RT-9 | Graceful Shutdown | The API must complete in-flight requests before shutting down. |
| DC-RT-10 | Dry Run Safety | Dry run must not execute any business logic. |

---

## 21. Runtime Invariants

### 21.1 Pipeline Invariants

| ID | Invariant |
|----|-----------|
| INV-PL-1 | Every request MUST pass through all pipeline stages in order. |
| INV-PL-2 | A request MUST NOT skip any pipeline stage. |
| INV-PL-3 | A request MUST be rejected at the earliest failing stage. |
| INV-PL-4 | A rejected request MUST NOT proceed to subsequent stages. |
| INV-PL-5 | A request that passes all stages MUST be dispatched to the Kernel. |

### 21.2 Authentication Invariants

| ID | Invariant |
|----|-----------|
| INV-AU-1 | Every request MUST have a valid AuthenticationContext. |
| INV-AU-2 | Authentication MUST be performed before authorization. |
| INV-AU-3 | Authentication failures MUST be logged. |
| INV-AU-4 | Authentication failures MUST NOT reach the Kernel. |

### 21.3 Authorization Invariants

| ID | Invariant |
|----|-----------|
| INV-AZ-1 | Authorization MUST be performed after authentication. |
| INV-AZ-2 | Authorization MUST check caller permissions against operation requirements. |
| INV-AZ-3 | Authorization failures MUST be logged. |
| INV-AZ-4 | Authorization failures MUST NOT reach the Kernel. |

### 21.4 Rate Limit Invariants

| ID | Invariant |
|----|-----------|
| INV-RL-1 | Rate limits MUST be checked before request execution. |
| INV-RL-2 | Rate limit counters MUST be incremented for every request that passes. |
| INV-RL-3 | Rate limit failures MUST return RL-001 error. |
| INV-RL-4 | Rate limit headers MUST be included in every response. |

### 21.5 Validation Invariants

| ID | Invariant |
|----|-----------|
| INV-VA-1 | Structure validation MUST be performed before parameter validation. |
| INV-VA-2 | Parameter validation MUST be performed before business validation. |
| INV-VA-3 | Validation errors MUST be collected, not short-circuited. |
| INV-VA-4 | Validation errors MUST be translated to public API errors. |

### 21.6 Execution Invariants

| ID | Invariant |
|----|-----------|
| INV-EX-1 | The API MUST NOT execute any business logic. |
| INV-EX-2 | All execution MUST be delegated to the Kernel. |
| INV-EX-3 | Execution MUST be subject to timeout enforcement. |
| INV-EX-4 | Execution failures MUST be translated to public API errors. |

### 21.7 Response Invariants

| ID | Invariant |
|----|-----------|
| INV-RS-1 | Every request MUST produce exactly one response. |
| INV-RS-2 | Responses MUST follow the APIResponse structure. |
| INV-RS-3 | `result` and `error` MUST be mutually exclusive. |
| INV-RS-4 | `duration` MUST reflect total pipeline time. |
| INV-RS-5 | `requestId` MUST echo the request ID. |

### 21.8 Lifecycle Invariants

| ID | Invariant |
|----|-----------|
| INV-LC-1 | The API MUST process requests through all lifecycle states. |
| INV-LC-2 | Lifecycle state transitions MUST be deterministic. |
| INV-LC-3 | Timeout failures MUST return INT-003 error. |
| INV-LC-4 | Shutdown MUST complete in-flight requests before closing. |
| INV-LC-5 | Dry run MUST NOT dispatch to the Kernel. |
