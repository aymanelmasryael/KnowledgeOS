# Document 11.5 — Public API Validation Specification

**Layer:** Public API  
**Status:** Draft  
**Version:** 1.0  
**Date:** 2026-07-27  
**Author:** KnowledgeOS Architecture  
**Scope:** Public API validation rules — request, authentication, authorization, parameter, operation, response, and runtime validation  
**Part of:** KnowledgeOS Architecture — Public API Layer  
**Depends On:** 11.1 (Public API Architecture), 11.2 (Public API Data Contracts), 11.3 (Public API Runtime), 11.4 (Public API Operations), 7.7 (Graph Validation), 8.6 (Persistence Validation), 9.5 (Search Validation), 10.5 (Plugin Validation)

---

## Table of Contents

1. [Purpose](#1-purpose)
2. [Validation Principles](#2-validation-principles)
3. [Validation Layers](#3-validation-layers)
4. [Validation Constraints](#4-validation-constraints)
5. [Validation Lifecycle](#5-validation-lifecycle)
6. [Validation Result Model](#6-validation-result-model)
7. [Layer 1 — Request Validation](#7-layer-1--request-validation)
8. [Layer 2 — Authentication Validation](#8-layer-2--authentication-validation)
9. [Layer 3 — Authorization Validation](#9-layer-3--authorization-validation)
10. [Layer 4 — Parameter Validation](#10-layer-4--parameter-validation)
11. [Layer 5 — Operation Validation](#11-layer-5--operation-validation)
12. [Layer 6 — Response Validation](#12-layer-6--response-validation)
13. [Layer 7 — Runtime Validation](#13-layer-7--runtime-validation)
14. [Error and Warning Classification](#14-error-and-warning-classification)
15. [Validation Summary](#15-validation-summary)

---

## 1. Purpose

This document defines the validation architecture for the Public API layer. It specifies validation rules that ensure requests, authentication, authorization, parameters, operations, responses, and runtime behavior conform to the API contracts defined in Documents 11.1 through 11.4. Validation is the final quality gate before external consumers interact with the platform.

---

## 2. Validation Principles

| ID | Principle | Description |
|----|-----------|-------------|
| VP-1 | Deterministic | Validation produces the same result for the same input. |
| VP-2 | Fail-Fast | Requests are rejected at the earliest failing validation layer. |
| VP-3 | Layered | Validation progresses through defined layers in order. |
| VP-4 | Comprehensive | Every request is validated against all applicable layers. |
| VP-5 | Non-Duplicative | API validation references Graph (7.7), Persistence (8.6), Search (9.5), and Plugin (10.5) validation rather than duplicating rules. |
| VP-6 | Transparent | Validation errors provide clear, actionable feedback. |
| VP-7 | Observable | Validation failures are logged for diagnostics and monitoring. |

---

## 3. Validation Layers

### 3.1 Layer Order

```text
Layer 1 — Request Validation
        ↓
Layer 2 — Authentication Validation
        ↓
Layer 3 — Authorization Validation
        ↓
Layer 4 — Parameter Validation
        ↓
Layer 5 — Operation Validation
        ↓
Layer 6 — Response Validation
        ↓
Layer 7 — Runtime Validation
```

### 3.2 Layer Descriptions

| Layer | Owner | Scope | Rejects With |
|-------|-------|-------|-------------|
| Request Validation | API Facade | Request structure and metadata | VAL-001 |
| Authentication Validation | API Facade | Caller identity and credentials | AUTH-001 to AUTH-005 |
| Authorization Validation | API Facade | Caller permissions | AUTHZ-001 to AUTHZ-005 |
| Parameter Validation | API Facade | Operation-specific parameters | VAL-002 |
| Operation Validation | Kernel | Business rules and domain constraints | VAL-005, INT-002 |
| Response Validation | API Facade | Response structure and completeness | INT-001 |
| Runtime Validation | API Facade | Ongoing operational correctness | INT-003, RL-001 |

---

## 4. Validation Constraints

| ID | Constraint | Description |
|----|------------|-------------|
| VD-1 | Layer Order | Validation must proceed through layers in the defined order. |
| VD-2 | Early Rejection | A request must be rejected at the earliest failing layer. |
| VD-3 | No Kernel on Structure Failure | Structural validation failures must not reach the Kernel. |
| VD-4 | No Kernel on Auth Failure | Authentication and authorization failures must not reach the Kernel. |
| VD-5 | Error Collection | Multiple validation errors within a layer are collected, not short-circuited. |
| VD-6 | No Internal Leakage | Internal validation details must not be exposed to callers. |
| VD-7 | Deterministic | Same input must always produce the same validation result. |
| VD-8 | Observable | All validation failures must be logged. |
| VD-9 | Dry Run Compatible | Validation runs in dry run mode without Kernel dispatch. |
| VD-10 | Performance | Structural and parameter validation must be fast (no Kernel interaction). |

---

## 5. Validation Lifecycle

### 5.1 Lifecycle Integration

Validation is integrated into the request processing pipeline defined in 11.3:

```text
Request Received
        ↓
Layer 1 — Request Validation ← Normalize stage
        ↓
Layer 2 — Authentication Validation ← Authenticate stage
        ↓
Layer 3 — Authorization Validation ← Authorize stage
        ↓
Layer 4 — Parameter Validation ← Validate stage
        ↓
Layer 5 — Operation Validation ← Kernel execution
        ↓
Layer 6 — Response Validation ← Construct Response stage
        ↓
Layer 7 — Runtime Validation ← Continuous monitoring
```

### 5.2 Lifecycle Rules

| Rule | Description |
|------|-------------|
| Layers 1–4 execute before Kernel dispatch | Fail-fast; no Kernel interaction on failure |
| Layer 5 executes during Kernel dispatch | Business validation is Kernel-owned |
| Layer 6 executes after Kernel response | Response must conform to API contract |
| Layer 7 executes continuously | Runtime correctness is monitored |
| Validation state is per-request | No cross-request validation state |
| Dry run executes Layers 1–4 only | No Kernel dispatch means no Layers 5–7 |

---

## 6. Validation Result Model

### 6.1 Validation Status

```typescript
type ValidationStatus = "valid" | "invalid" | "warning";
```

| Status | Description |
|--------|-------------|
| `valid` | All validation rules passed |
| `invalid` | One or more Error-level rules failed |
| `warning` | Warning-level rules triggered but validation passed |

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
| Violations may have field, expected, received | For parameter-level errors |
| Violations may have suggestion | Helpful guidance for fixing the error |
| Results include per-layer breakdowns | For diagnostics and debugging |

---

## 7. Layer 1 — Request Validation

### 7.1 Scope

Validates the overall structure and metadata of the incoming request before any processing.

### 7.2 Rules

| Rule ID | Severity | Rule |
|---------|----------|------|
| `PvR-001` | Error | Request MUST have a non-empty `requestId`. |
| `PvR-002` | Error | Request MUST have a valid `version` string. |
| `PvR-003` | Error | Request MUST have a valid `timestamp` in ISO 8601 format. |
| `PvR-004` | Error | Request MUST have a valid `AuthenticationContext`. |
| `PvR-005` | Error | `requestId` MUST be a non-empty string. |
| `PvR-006` | Error | `version` MUST match the format `MAJOR.MINOR.PATCH`. |
| `PvR-007` | Error | `timestamp` MUST be a valid ISO 8601 string. |
| `PvR-008` | Warning | `options.timeout` SHOULD be positive if specified. |
| `PvR-009` | Warning | `options.correlationId` SHOULD be a non-empty string if specified. |
| `PvR-010` | Error | Request body MUST be valid JSON (or configured serialization format). |

### 7.3 Layer 1 Errors

| Error Code | Description |
|------------|-------------|
| `VAL-001` | Invalid request structure — request does not conform to APIRequest schema |

---

## 8. Layer 2 — Authentication Validation

### 8.1 Scope

Validates the caller's identity and credentials before authorization.

### 8.2 Rules

| Rule ID | Severity | Rule |
|---------|----------|------|
| `PvA-001` | Error | `callerId` MUST be a non-empty string. |
| `PvA-002` | Error | `callerType` MUST be one of: `application`, `plugin`, `internal`, `system`. |
| `PvA-003` | Error | Authentication credentials MUST be verifiable. |
| `PvA-004` | Error | Authentication credentials MUST NOT be expired. |
| `PvA-005` | Warning | `sessionId` SHOULD be present if the caller has an active session. |
| `PvA-006` | Warning | `ipAddress` SHOULD be present if available from transport. |

### 8.3 Layer 2 Errors

| Error Code | Description |
|------------|-------------|
| `AUTH-001` | Authentication required — no auth context provided |
| `AUTH-002` | Invalid credentials — auth context could not be verified |
| `AUTH-003` | Expired credentials — auth context has expired |
| `AUTH-004` | Suspicious activity — auth context flagged |
| `AUTH-005` | Authentication service unavailable — try again later |

---

## 9. Layer 3 — Authorization Validation

### 9.2 Scope

Validates the caller's permissions against the operation's requirements after authentication.

### 9.2 Rules

| Rule ID | Severity | Rule |
|---------|----------|------|
| `PvZ-001` | Error | Caller MUST have the permission required by the operation. |
| `PvZ-002` | Error | Caller MUST have access to the target resource (if resource-specific). |
| `PvZ-003` | Error | Caller MUST be authorized for the operation type (Query or Mutation). |
| `PvZ-004` | Warning | Deprecated operations SHOULD trigger a deprecation warning. |
| `PvZ-005` | Error | `permissions` array MUST be checked against operation requirements. |

### 9.3 Layer 3 Errors

| Error Code | Description |
|------------|-------------|
| `AUTHZ-001` | Permission denied — caller lacks required permission |
| `AUTHZ-002` | Resource access denied — caller cannot access this resource |
| `AUTHZ-003` | Operation not permitted — caller cannot perform this operation |
| `AUTHZ-004` | Rate limit exceeded — caller has exceeded permission scope |
| `AUTHZ-005` | Authorization service unavailable — try again later |

---

## 10. Layer 4 — Parameter Validation

### 10.1 Scope

Validates operation-specific parameters against the operation's input schema defined in 11.4.

### 10.2 Rules

| Rule ID | Severity | Rule |
|---------|----------|------|
| `PvP-001` | Error | Required parameters MUST be present. |
| `PvP-002` | Error | Parameter types MUST match the input schema. |
| `PvP-003` | Error | Enum parameters MUST have valid enum values. |
| `PvP-004` | Error | Numeric parameters MUST be within valid ranges. |
| `PvP-005` | Error | String parameters MUST not exceed maximum length. |
| `PvP-006` | Error | Array parameters MUST not exceed maximum length. |
| `PvP-007` | Warning | Unknown parameters SHOULD trigger a warning. |
| `PvP-008` | Error | `KnowledgeObjectID` parameters MUST be valid UUID v4. |
| `PvP-009` | Error | `GraphNodeID` parameters MUST be valid UUID v4. |
| `PvP-010` | Error | `GraphEdgeID` parameters MUST be valid UUID v4. |
| `PvP-011` | Error | `SearchIndexID` parameters MUST be valid UUID v4. |
| `PvP-012` | Error | `DomainID` parameters MUST be valid UUID v4. |
| `PvP-013` | Error | `EngineID` parameters MUST be valid UUID v4. |
| `PvP-014` | Error | `PluginID` parameters MUST be valid UUID v4. |
| `PvP-015` | Error | Filter field names MUST be valid for the resource type. |
| `PvP-016` | Error | Filter operators MUST be compatible with the field type. |
| `PvP-017` | Error | Sort field names MUST be valid for the resource type. |
| `PvP-018` | Warning | `pagination.page` SHOULD be ≥ 1 if specified. |
| `PvP-019` | Warning | `pagination.pageSize` SHOULD be between 1 and 100. |
| `PvP-020` | Error | `search.query` MUST be a non-empty string. |

### 10.3 Layer 4 Errors

| Error Code | Description |
|------------|-------------|
| `VAL-002` | Invalid field value — parameter does not conform to input schema |
| `VAL-003` | Invalid search query — search query is malformed |
| `VAL-004` | Invalid event type — event type is not recognized |
| `VAL-005` | Invalid domain operation input — domain operation parameters are invalid |

---

## 11. Layer 5 — Operation Validation

### 11.1 Scope

Validates business rules and domain constraints during Kernel execution. This layer is Kernel-owned and executes after dispatch.

### 11.2 Rules

| Rule ID | Severity | Rule |
|---------|----------|------|
| `PvO-001` | Error | Knowledge Object type MUST be valid for the specified domain. |
| `PvO-002` | Error | Knowledge Object data MUST conform to domain schema. |
| `PvO-003` | Error | Graph edge source and target MUST exist. |
| `PvO-004` | Error | Graph edge type MUST be valid for the domain. |
| `PvO-005` | Error | Search index MUST exist and be active. |
| `PvO-006` | Error | Domain operation MUST be registered and active. |
| `PvO-007` | Error | Plugin MUST be in an active state for domain operations. |
| `PvO-008` | Warning | Confidence values SHOULD be between 0 and 1. |
| `PvO-009` | Warning | Graph traversal depth SHOULD not exceed platform limits. |
| `PvO-010` | Error | Concurrency limits MUST NOT be exceeded. |

### 11.3 Layer 5 Errors

| Error Code | Description |
|------------|-------------|
| `VAL-005` | Invalid domain operation input — business rule violation |
| `CONFLICT-001` | Resource already exists — duplicate creation |
| `CONFLICT-002` | Version conflict — optimistic concurrency violation |
| `CONFLICT-003` | Edge already exists — duplicate edge |
| `NF-002` | Resource not found — referenced resource does not exist |
| `NF-003` | Domain not found — domain is not registered |
| `NF-004` | Search index not found — index does not exist |
| `INT-002` | Domain execution error — domain operation failed |

---

## 12. Layer 6 — Response Validation

### 12.1 Scope

Validates the structure and completeness of responses before returning to the caller.

### 12.2 Rules

| Rule ID | Severity | Rule |
|---------|----------|------|
| `PvS-001` | Error | Response MUST conform to the APIResponse structure. |
| `PvS-002` | Error | `requestId` MUST echo the request ID. |
| `PvS-003` | Error | `status` MUST be a valid ResponseStatus. |
| `PvS-004` | Error | `timestamp` MUST be a valid ISO 8601 string. |
| `PvS-005` | Error | `duration` MUST be non-negative. |
| `PvS-006` | Error | `result` MUST be present if `status` is `success` or `partial`. |
| `PvS-007` | Error | `error` MUST be present if `status` is `error`. |
| `PvS-008` | Error | `result` and `error` MUST NOT both be present. |
| `PvS-009` | Error | `error` MUST conform to the APIError structure. |
| `PvS-010` | Warning | Response size SHOULD not exceed 1MB. |
| `PvS-011` | Error | Response data MUST be serializable to the requested format. |

### 12.3 Layer 6 Errors

| Error Code | Description |
|------------|-------------|
| `INT-001` | Internal error — response does not conform to API contract |

---

## 13. Layer 7 — Runtime Validation

### 13.1 Scope

Continuous validation of ongoing operational correctness, including rate limiting, timeout enforcement, and platform state.

### 13.2 Rules

| Rule ID | Severity | Rule |
|---------|----------|------|
| `PvT-001` | Error | Request MUST NOT exceed rate limit. |
| `PvT-002` | Error | Request MUST NOT exceed timeout. |
| `PvT-003` | Error | Platform MUST be in a state that accepts the operation. |
| `PvT-004` | Warning | Platform in degraded mode SHOULD return a warning header. |
| `PvT-005` | Error | Dry run MUST NOT dispatch to the Kernel. |
| `PvT-006` | Error | In-flight requests MUST be completed before shutdown. |
| `PvT-007` | Warning | Audit log failures SHOULD be logged but not block responses. |
| `PvT-008` | Error | Request pipeline MUST execute all stages in order. |
| `PvT-009` | Error | Request MUST produce exactly one response. |
| `PvT-010` | Warning | Deprecated operations SHOULD return deprecation warnings. |

### 13.3 Layer 7 Errors

| Error Code | Description |
|------------|-------------|
| `RL-001` | Rate limit exceeded — too many requests |
| `INT-003` | Request timeout — processing exceeded maximum time |
| `INT-004` | Request cancelled — platform shutdown forced cancellation |
| `NI-001` | Not available — platform cannot process the request |

---

## 14. Error and Warning Classification

### 14.1 Error Levels

| Level | Action | Description |
|-------|--------|-------------|
| **Error** | Reject request | Request cannot proceed |
| **Warning** | Allow request with warning | Request proceeds but caller is notified |
| **Info** | Allow request | Informational; no action needed |

### 14.2 Error Category Mapping

| Category | Layers | Severity |
|----------|--------|----------|
| `validation` | 1, 4, 5, 6 | Error |
| `authentication` | 2 | Error |
| `authorization` | 3 | Error |
| `not_found` | 4, 5 | Error |
| `conflict` | 5 | Error |
| `rate_limit` | 7 | Error |
| `internal` | 5, 6, 7 | Error |
| `not_implemented` | 7 | Error |

### 14.3 Warning Scenarios

| Rule | Layer | Description |
|------|-------|-------------|
| `PvR-008` | 1 | Timeout not positive |
| `PvR-009` | 1 | Correlation ID not provided |
| `PvA-005` | 2 | Session ID missing |
| `PvA-006` | 2 | IP address missing |
| `PvZ-004` | 3 | Deprecated operation |
| `PvP-007` | 4 | Unknown parameter |
| `PvP-018` | 4 | Page < 1 |
| `PvP-019` | 4 | Page size out of range |
| `PvO-008` | 5 | Confidence out of range |
| `PvO-009` | 5 | Traversal depth high |
| `PvS-010` | 6 | Response size large |
| `PvT-004` | 7 | Platform degraded |
| `PvT-007` | 7 | Audit log failure |
| `PvT-010` | 7 | Deprecated operation |

---

## 15. Validation Summary

### 15.1 Rule Distribution

| Layer | Prefix | Rules | Errors | Warnings |
|-------|--------|-------|--------|----------|
| Request Validation | `PvR-` | 10 | 8 | 2 |
| Authentication Validation | `PvA-` | 6 | 4 | 2 |
| Authorization Validation | `PvZ-` | 5 | 4 | 1 |
| Parameter Validation | `PvP-` | 20 | 16 | 4 |
| Operation Validation | `PvO-` | 10 | 7 | 3 |
| Response Validation | `PvS-` | 11 | 9 | 2 |
| Runtime Validation | `PvT-` | 10 | 6 | 4 |
| **Total** | | **72** | **54** | **18** |

### 15.2 Cross-Subsystem References

| Subsystem | Reference | Rules Avoided |
|-----------|-----------|---------------|
| Knowledge Graph | 7.7 (Graph Validation) | Graph node/edge validation |
| Persistence | 8.6 (Persistence Validation) | Persistence backend validation |
| Search | 9.5 (Search Validation) | Search index validation |
| Plugin | 10.5 (Plugin Validation) | Plugin manifest/capability validation |

### 15.3 Error Code Summary

| Error Code | Category | Layers |
|------------|----------|--------|
| `VAL-001` | validation | 1 |
| `VAL-002` | validation | 4 |
| `VAL-003` | validation | 4 |
| `VAL-004` | validation | 4 |
| `VAL-005` | validation | 5 |
| `AUTH-001` to `AUTH-005` | authentication | 2 |
| `AUTHZ-001` to `AUTHZ-005` | authorization | 3 |
| `NF-001` to `NF-005` | not_found | 4, 5 |
| `CONFLICT-001` to `CONFLICT-003` | conflict | 5 |
| `RL-001` to `RL-003` | rate_limit | 7 |
| `INT-001` to `INT-004` | internal | 5, 6, 7 |
| `NI-001` | not_implemented | 7 |
| `TR-001` to `TR-005` | transport | 1 |

---

## Appendix A — Validation Invariants

### A.1 Layer Invariants

| ID | Invariant |
|----|-----------|
| INV-LY-1 | Validation MUST proceed through layers in the defined order. |
| INV-LY-2 | A request MUST be rejected at the earliest failing layer. |
| INV-LY-3 | Layers 1–4 MUST NOT dispatch to the Kernel on failure. |
| INV-LY-4 | Layer 5 MUST be executed by the Kernel. |
| INV-LY-5 | Layer 6 MUST execute after Kernel response. |
| INV-LY-6 | Layer 7 MUST execute continuously. |

### A.2 Rule Invariants

| ID | Invariant |
|----|-----------|
| INV-RU-1 | Every validation rule MUST have a unique ID. |
| INV-RU-2 | Every validation rule MUST have a severity (error, warning, info). |
| INV-RU-3 | Every validation rule MUST have a human-readable message. |
| INV-RU-4 | Error-level rules MUST reject the request. |
| INV-RU-5 | Warning-level rules MUST allow the request with a warning. |
| INV-RU-6 | Validation rules MUST be deterministic. |

### A.3 Result Invariants

| ID | Invariant |
|----|-----------|
| INV-RS-1 | Every validation result MUST have a status. |
| INV-RS-2 | Every validation result MUST include per-layer breakdowns. |
| INV-RS-3 | Every validation violation MUST include a rule ID. |
| INV-RU-4 | Every validation violation MUST include a severity. |
| INV-RU-5 | Every validation violation MUST include a message. |
| INV-RU-6 | Validation results MUST include duration. |

### A.4 Constraint Invariants

| ID | Invariant |
|----|-----------|
| INV-CN-1 | Multiple violations within a layer MUST be collected, not short-circuited. |
| INV-CN-2 | Validation failures MUST NOT expose internal details. |
| INV-CN-3 | Validation failures MUST be logged. |
| INV-CN-4 | Dry run MUST execute Layers 1–4 only. |
| INV-CN-5 | Structural validation MUST be fast (no Kernel interaction). |
