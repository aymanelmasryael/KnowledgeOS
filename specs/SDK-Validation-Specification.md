# Document 12.5 — SDK Validation Specification

**Layer:** SDK  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** SDK validation rules — configuration, authentication, request, response, runtime, and transport validation  
**Part of:** KnowledgeOS Architecture — SDK Layer  
**Depends On:** 12.1 (SDK Architecture), 12.2 (SDK Data Model), 12.3 (SDK Runtime), 12.4 (SDK API), 11.5 (Public API Validation), 7.7 (Graph Validation), 8.6 (Persistence Validation), 9.5 (Search Validation), 10.5 (Plugin Validation)

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [Validation Principles](#2-validation-principles)
3. [Validation Layers](#3-validation-layers)
4. [Validation Constraints](#4-validation-constraints)
5. [Validation Lifecycle](#5-validation-lifecycle)
6. [Validation Result Model](#6-validation-result-model)
7. [Layer 1 — Configuration Validation](#7-layer-1--configuration-validation)
8. [Layer 2 — Authentication Validation](#8-layer-2--authentication-validation)
9. [Layer 3 — Request Validation](#9-layer-3--request-validation)
10. [Layer 4 — Serialization Validation](#10-layer-4--serialization-validation)
11. [Layer 5 — Response Validation](#11-layer-5--response-validation)
12. [Layer 6 — Runtime Validation](#12-layer-6--runtime-validation)
13. [Error Classification](#13-error-classification)
14. [Validation Summary](#14-validation-summary)

---

## 1. Purpose

This document defines the validation architecture for the SDK layer. It specifies validation rules that ensure configuration, authentication, requests, serialization, responses, and runtime behavior conform to the SDK contracts defined in Documents 12.1 through 12.4. SDK validation is the client-side quality gate that prevents invalid data from reaching the Public API.

---

## 2. Validation Principles

| ID | Principle | Description |
|----|-----------|-------------|
| VP-1 | Deterministic | Validation produces the same result for the same input. |
| VP-2 | Fail-Fast | Invalid inputs are rejected at the earliest failing layer. |
| VP-3 | Layered | Validation progresses through defined layers in order. |
| VP-4 | Comprehensive | All inputs are validated against SDK contracts. |
| VP-5 | Non-Duplicative | SDK validation references 11.5 (API Validation) rather than duplicating platform rules. |
| VP-6 | Transparent | Validation errors provide clear, actionable feedback. |
| VP-7 | Observable | Validation failures are logged for diagnostics. |
| VP-8 | Language-Adaptive | Validation behavior follows language conventions (errors vs exceptions). |

---

## 3. Validation Layers

### 3.1 Layer Order

```text
Layer 1 — Configuration Validation
        ↓
Layer 2 — Authentication Validation
        ↓
Layer 3 — Request Validation
        ↓
Layer 4 — Serialization Validation
        ↓
Layer 5 — Response Validation
        ↓
Layer 6 — Runtime Validation
```

### 3.2 Layer Descriptions

| Layer | Owner | Scope | Rejects With |
|-------|-------|-------|-------------|
| Configuration Validation | SDK | SDK configuration correctness | `ValidationError` |
| Authentication Validation | SDK | Authentication credentials | `AuthenticationError` |
| Request Validation | SDK | Operation input parameters | `ValidationError` |
| Serialization Validation | SDK | Request/response serialization | `SerializationError` |
| Response Validation | SDK | Response structure and types | `ValidationError` |
| Runtime Validation | SDK | Ongoing operational correctness | `NetworkError`, `TimeoutError` |

---

## 4. Validation Constraints

| ID | Constraint | Description |
|----|------------|-------------|
| VD-1 | Layer Order | Validation must proceed through layers in the defined order. |
| VD-2 | Early Rejection | Invalid inputs must be rejected at the earliest failing layer. |
| VD-3 | No Network on Config Failure | Configuration failures must not trigger network requests. |
| VD-4 | No Network on Auth Failure | Authentication failures must not trigger network requests. |
| VD-5 | Error Collection | Multiple validation errors within a layer are collected, not short-circuited. |
| VD-6 | Deterministic | Same input must always produce the same validation result. |
| VD-7 | Observable | All validation failures must be logged. |
| VD-8 | Language-Native | Validation behavior follows language conventions. |
| VD-9 | Performance | Client-side validation must be fast (no network interaction). |
| VD-10 | Dry Run Compatible | Validation runs in dry run mode without API dispatch. |

---

## 5. Validation Lifecycle

### 5.1 Lifecycle Integration

Validation is integrated into the SDK request pipeline defined in 12.3:

```text
Application Code
        ↓
Layer 1 — Configuration Validation ← Client creation
        ↓
Layer 2 — Authentication Validation ← Client configuration
        ↓
Layer 3 — Request Validation ← Before each operation
        ↓
Layer 4 — Serialization Validation ← Before transport
        ↓
[ API Dispatch — validated request is sent ]
        ↓
Layer 5 — Response Validation ← After receiving response
        ↓
Layer 6 — Runtime Validation ← Continuous monitoring
        ↓
Return to Application Code
```

### 5.2 Lifecycle Rules

| Rule | Description |
|------|-------------|
| Layers 1–2 execute at client creation/configuration | Fail fast on invalid setup |
| Layer 3 executes before every operation | Validate inputs before dispatch |
| Layer 4 executes during serialization | Validate before encoding |
| Layer 5 executes after receiving response | Validate before returning to application |
| Layer 6 executes continuously | Monitor connections, timeouts, retries |
| Validation failures return typed SDK errors | Application handles errors |
| Validation failures are logged | For diagnostics |

---

## 6. Validation Result Model

### 6.1 Validation Status

```typescript
type ValidationStatus = "valid" | "invalid" | "warning";
```

### 6.2 Validation Violation

```typescript
interface ValidationViolation {
  ruleId: string;
  layer: string;
  severity: ValidationSeverity;
  message: string;
  field?: string;
  expected?: string;
  received?: string;
  suggestion?: string;
}

type ValidationSeverity = "error" | "warning" | "info";
```

### 6.3 Validation Result

```typescript
interface ValidationResult {
  status: ValidationStatus;
  violations: ValidationViolation[];
  layers: LayerValidationResult[];
  duration: number;
}

interface LayerValidationResult {
  layer: string;
  status: ValidationStatus;
  violations: ValidationViolation[];
  duration: number;
}
```

### 6.4 Validation Rules

| Rule | Description |
|------|-------------|
| Every validation result has a status | valid, invalid, or warning |
| Every violation has a ruleId | Unique identifier for the validation rule |
| Every violation has a layer | Which validation layer produced it |
| Every violation has a severity | error, warning, or info |
| Every violation has a message | Human-readable description |
| Results include per-layer breakdowns | For diagnostics |

---

## 7. Layer 1 — Configuration Validation

### 7.1 Scope

Validates SDK configuration at client creation time.

### 7.2 Rules

| Rule ID | Severity | Rule |
|---------|----------|------|
| `SvC-001` | Error | `baseUrl` MUST be a valid URL. |
| `SvC-002` | Error | `baseUrl` MUST use `https` in production. |
| `SvC-003` | Error | `apiVersion` MUST follow semantic versioning format. |
| `SvC-004` | Warning | `timeout` SHOULD be positive if specified. |
| `SvC-005` | Warning | `maxRetries` SHOULD be non-negative if specified. |
| `SvC-006` | Warning | `retryDelay` SHOULD be positive if specified. |
| `SvC-007` | Warning | `maxRetryDelay` SHOULD be greater than `retryDelay`. |
| `SvC-008` | Error | `transport` MUST be one of: `http`, `websocket`, `in-process`. |
| `SvC-009` | Error | `baseUrl` MUST NOT be empty. |
| `SvC-010` | Warning | `headers` SHOULD NOT contain sensitive data in plain text. |
| `SvC-011` | Error | Configuration MUST be valid before `connect()` is called. |

### 7.3 Validation Errors

| SDK Error Type | Description |
|----------------|-------------|
| `ValidationError` | Configuration does not conform to SDKConfiguration schema |

---

## 8. Layer 2 — Authentication Validation

### 8.1 Scope

Validates authentication credentials at client configuration time.

### 8.2 Rules

| Rule ID | Severity | Rule |
|---------|----------|------|
| `SvA-001` | Error | `type` MUST be one of: `api_key`, `token`, `credentials`, `none`. |
| `SvA-002` | Error | `apiKey` MUST be provided if `type` is `api_key`. |
| `SvA-003` | Error | `token` MUST be provided if `type` is `token`. |
| `SvA-004` | Error | `credentials` MUST be provided if `type` is `credentials`. |
| `SvA-005` | Error | `clientId` MUST be non-empty in `credentials`. |
| `SvA-006` | Error | `clientSecret` MUST be non-empty in `credentials`. |
| `SvA-007` | Warning | `apiKey` SHOULD be at least 16 characters. |
| `SvA-008` | Warning | `token` SHOULD be at least 32 characters. |
| `SvA-009` | Error | Authentication configuration MUST NOT be empty for authenticated operations. |

### 8.3 Validation Errors

| SDK Error Type | Description |
|----------------|-------------|
| `AuthenticationError` | Authentication credentials are invalid or missing |

---

## 9. Layer 3 — Request Validation

### 9.1 Scope

Validates operation input parameters before each API call.

### 9.2 Rules

| Rule ID | Severity | Rule |
|---------|----------|------|
| `SvR-001` | Error | Required parameters MUST be present. |
| `SvR-002` | Error | Parameter types MUST match the expected type. |
| `SvR-003` | Error | Enum parameters MUST have valid enum values. |
| `SvR-004` | Error | Numeric parameters MUST be within valid ranges. |
| `SvR-005` | Error | String parameters MUST not exceed maximum length. |
| `SvR-006` | Error | Array parameters MUST not exceed maximum length. |
| `SvR-007` | Warning | Unknown parameters SHOULD trigger a warning. |
| `SvR-008` | Error | `id` parameters MUST be valid UUID v4 strings. |
| `SvR-009` | Error | `query` parameters MUST be non-empty strings. |
| `SvR-010` | Error | `depth` parameters MUST be positive integers. |
| `SvR-011` | Error | `pageSize` MUST be between 1 and 100. |
| `SvR-012` | Error | `page` MUST be ≥ 1. |
| `SvR-013` | Error | Filter field names MUST be valid for the resource type. |
| `SvR-014` | Error | Filter operators MUST be compatible with the field type. |
| `SvR-015` | Error | Sort field names MUST be valid for the resource type. |
| `SvR-016` | Error | `expectedVersion` MUST be a positive integer if specified. |
| `SvR-017` | Error | `weight` MUST be a non-negative number if specified. |
| `SvR-018` | Warning | `maxNodes` SHOULD be positive if specified. |
| `SvR-019` | Error | `direction` MUST be one of: `outgoing`, `incoming`, `both`. |
| `SvR-020` | Error | `eventType` MUST be a non-empty string. |

### 9.3 Validation Errors

| SDK Error Type | Description |
|----------------|-------------|
| `ValidationError` | Request parameters do not conform to operation input schema |

---

## 10. Layer 4 — Serialization Validation

### 10.1 Scope

Validates request body serialization before transport.

### 10.2 Rules

| Rule ID | Severity | Rule |
|---------|----------|------|
| `SvS-001` | Error | Request body MUST be serializable to JSON. |
| `SvS-002` | Error | Serialized data MUST be valid UTF-8. |
| `SvS-003` | Error | Content-Type header MUST be set correctly. |
| `SvS-004` | Warning | Serialized size SHOULD not exceed 1MB. |
| `SvS-005` | Error | Binary data MUST be base64-encoded. |
| `SvS-006` | Error | Timestamps MUST be serialized as ISO 8601 strings. |
| `SvS-007` | Error | Null values MUST be preserved during serialization. |
| `SvS-008` | Error | Empty arrays and objects MUST be preserved. |
| `SvS-009` | Warning | Nested objects beyond 1 level SHOULD trigger a warning. |
| `SvS-010` | Error | Circular references MUST be detected and rejected. |

### 10.3 Validation Errors

| SDK Error Type | Description |
|----------------|-------------|
| `SerializationError` | Request body cannot be serialized to the target format |

---

## 11. Layer 5 — Response Validation

### 11.1 Scope

Validates response structure and types after receiving from the API.

### 11.2 Rules

| Rule ID | Severity | Rule |
|---------|----------|------|
| `SvV-001` | Error | Response MUST conform to the ResponseWrapper structure. |
| `SvV-002` | Error | `requestId` MUST echo the request ID. |
| `SvV-003` | Error | `status` MUST be a valid ResponseStatus. |
| `SvV-004` | Error | `timestamp` MUST be a valid ISO 8601 string. |
| `SvV-005` | Error | `duration` MUST be non-negative. |
| `SvV-006` | Error | `result` MUST be present if `status` is `success` or `partial`. |
| `SvV-007` | Error | `error` MUST be present if `status` is `error`. |
| `SvV-008` | Error | `result` and `error` MUST NOT both be present. |
| `SvV-009` | Error | Response MUST be deserializable to the expected type. |
| `SvV-010` | Warning | Unknown fields SHOULD be ignored. |
| `SvV-011` | Error | `error` MUST have a valid `code` and `message`. |

### 11.3 Validation Errors

| SDK Error Type | Description |
|----------------|-------------|
| `ValidationError` | Response does not conform to expected structure |
| `SerializationError` | Response cannot be deserialized |

---

## 12. Layer 6 — Runtime Validation

### 12.1 Scope

Continuous validation of SDK runtime behavior during operation.

### 12.2 Rules

| Rule ID | Severity | Rule |
|---------|----------|------|
| `SvT-001` | Error | Client MUST be in `Ready` state before making requests. |
| `SvT-002` | Error | Request MUST NOT exceed timeout. |
| `SvT-003` | Error | Retry MUST NOT exceed `maxRetries`. |
| `SvT-004` | Error | Connection MUST be established before sending requests. |
| `SvT-005` | Error | `dispose()` MUST complete in-flight requests before cleanup. |
| `SvT-006` | Error | `dispose()` MUST close all transport connections. |
| `SvT-007` | Error | A `Disposed` client MUST NOT be reused. |
| `SvT-008` | Warning | Retry attempts SHOULD be logged. |
| `SvT-009` | Warning | Connection failures SHOULD trigger reconnection. |
| `SvT-010` | Error | Concurrent requests MUST be isolated. |

### 12.3 Validation Errors

| SDK Error Type | Description |
|----------------|-------------|
| `NetworkError` | Connection failures, DNS errors |
| `TimeoutError` | Request timeout exceeded |
| `InternalError` | Client state violations |

---

## 13. Error Classification

### 13.1 Error Levels

| Level | Action | Description |
|-------|--------|-------------|
| **Error** | Reject | Request or configuration is rejected |
| **Warning** | Allow with warning | Request proceeds but caller is notified |
| **Info** | Allow | Informational; no action needed |

### 13.2 Layer-to-Error Mapping

| Layer | Error Type | Description |
|-------|------------|-------------|
| Configuration | `ValidationError` | Invalid SDK configuration |
| Authentication | `AuthenticationError` | Invalid or missing credentials |
| Request | `ValidationError` | Invalid operation parameters |
| Serialization | `SerializationError` | Serialization/deserialization failure |
| Response | `ValidationError` | Invalid response structure |
| Runtime | `NetworkError`, `TimeoutError`, `InternalError` | Transport and runtime failures |

### 13.3 Warning Scenarios

| Rule | Layer | Description |
|------|-------|-------------|
| `SvC-004` | 1 | Timeout not positive |
| `SvC-005` | 1 | Max retries not non-negative |
| `SvC-006` | 1 | Retry delay not positive |
| `SvC-007` | 1 | Max retry delay not greater than retry delay |
| `SvC-010` | 1 | Headers contain sensitive data |
| `SvA-007` | 2 | API key too short |
| `SvA-008` | 2 | Token too short |
| `SvR-007` | 3 | Unknown parameter |
| `SvR-018` | 3 | maxNodes not positive |
| `SvS-004` | 4 | Serialized size large |
| `SvS-009` | 4 | Deeply nested objects |
| `SvV-010` | 5 | Unknown fields in response |
| `SvT-008` | 6 | Retry attempt logged |
| `SvT-009` | 6 | Connection failure triggers reconnection |

---

## 14. Validation Summary

### 14.1 Rule Distribution

| Layer | Prefix | Rules | Errors | Warnings |
|-------|--------|-------|--------|----------|
| Configuration Validation | `SvC-` | 11 | 5 | 6 |
| Authentication Validation | `SvA-` | 9 | 5 | 4 |
| Request Validation | `SvR-` | 20 | 16 | 4 |
| Serialization Validation | `SvS-` | 10 | 7 | 3 |
| Response Validation | `SvV-` | 11 | 9 | 2 |
| Runtime Validation | `SvT-` | 10 | 7 | 3 |
| **Total** | | **71** | **49** | **22** |

### 14.2 Cross-Subsystem References

| Subsystem | Reference | Rules Avoided |
|-----------|-----------|---------------|
| Public API | 11.5 (API Validation) | API-level validation rules |
| Knowledge Graph | 7.7 (Graph Validation) | Graph node/edge validation |
| Persistence | 8.6 (Persistence Validation) | Persistence backend validation |
| Search | 9.5 (Search Validation) | Search index validation |
| Plugin | 10.5 (Plugin Validation) | Plugin manifest/capability validation |

### 14.3 SDK Validation Invariants

| ID | Invariant |
|----|-----------|
| INV-SV-1 | Validation MUST proceed through layers in the defined order. |
| INV-SV-2 | Invalid inputs MUST be rejected at the earliest failing layer. |
| INV-SV-3 | Configuration failures MUST NOT trigger network requests. |
| INV-SV-4 | Authentication failures MUST NOT trigger network requests. |
| INV-SV-5 | Multiple violations within a layer MUST be collected. |
| INV-SV-6 | Validation results MUST include per-layer breakdowns. |
| INV-SV-7 | Validation MUST be deterministic. |
| INV-SV-8 | Validation failures MUST be logged. |
| INV-SV-9 | Validation MUST be fast (no network interaction). |
| INV-SV-10 | Validation behavior MUST follow language conventions. |
| INV-SV-11 | Every validation rule MUST have a unique ID. |
| INV-SV-12 | Every validation rule MUST have a severity. |
| INV-SV-13 | Error-level rules MUST reject the input. |
| INV-SV-14 | Warning-level rules MUST allow the input with a warning. |
| INV-SV-15 | SDK validation MUST NOT duplicate platform validation rules. |
