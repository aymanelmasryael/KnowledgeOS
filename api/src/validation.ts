/**
 * KnowledgeOS Public API — Contract-Based Validation
 *
 * Transport-agnostic validation that works against contracts, not transport.
 * 7-layer validation: Request, Authentication, Authorization, Parameter, Operation, Response, Runtime.
 *
 * @see specs/Public-API-Validation-Specification.md
 */

import type { RequestContext, ExecutionContext, ApiResponse } from "./types.js";
import type { OperationDescriptor } from "./metadata.js";
import type { ContractSchema } from "./contracts.js";

// ─── Validation Types ────────────────────────────────────────

export type ValidationLayer =
  | "request"
  | "authentication"
  | "authorization"
  | "parameter"
  | "operation"
  | "response"
  | "runtime";

export type ViolationSeverity = "error" | "warning" | "info";

export interface ValidationViolation {
  readonly layer: ValidationLayer;
  readonly field: string;
  readonly code: string;
  readonly message: string;
  readonly severity: ViolationSeverity;
}

export interface ValidationResult {
  readonly valid: boolean;
  readonly violations: ValidationViolation[];
  readonly layer: ValidationLayer;
}

// ─── Validation Helpers ──────────────────────────────────────

function violation(
  layer: ValidationLayer,
  field: string,
  code: string,
  message: string,
  severity: ViolationSeverity = "error"
): ValidationViolation {
  return { layer, field, code, message, severity };
}

// ─── Layer 1: Request Validation ─────────────────────────────

export function validateRequest(request: RequestContext): ValidationResult {
  const violations: ValidationViolation[] = [];

  if (!request.requestId || request.requestId.length === 0) {
    violations.push(violation("request", "requestId", "REQ-001", "Request ID is required"));
  }
  if (!request.timestamp || request.timestamp.length === 0) {
    violations.push(violation("request", "timestamp", "REQ-002", "Timestamp is required"));
  }
  if (!request.transport) {
    violations.push(violation("request", "transport", "REQ-003", "Transport type is required"));
  }
  const validTransports = ["rest", "graphql", "grpc", "cli", "sdk", "internal"];
  if (request.transport && !validTransports.includes(request.transport)) {
    violations.push(violation("request", "transport", "REQ-004", `Invalid transport type: ${request.transport}`));
  }
  if (request.timeout !== null && request.timeout !== undefined && request.timeout < 0) {
    violations.push(violation("request", "timeout", "REQ-005", "Timeout must be non-negative"));
  }

  return {
    valid: violations.length === 0,
    violations,
    layer: "request",
  };
}

// ─── Layer 2: Authentication Validation ──────────────────────

export function validateAuthentication(
  request: RequestContext,
  requiresAuth: boolean
): ValidationResult {
  const violations: ValidationViolation[] = [];

  if (requiresAuth && !request.authentication) {
    violations.push(violation("authentication", "authentication", "AUTH-001", "Authentication is required"));
    return { valid: false, violations, layer: "authentication" };
  }

  if (request.authentication) {
    if (!request.authentication.subject) {
      violations.push(violation("authentication", "subject", "AUTH-002", "Subject is required"));
    }
    if (!request.authentication.method) {
      violations.push(violation("authentication", "method", "AUTH-003", "Authentication method is required"));
    }
    if (request.authentication.expiresAt) {
      const expiresAt = new Date(request.authentication.expiresAt);
      if (expiresAt < new Date()) {
        violations.push(violation("authentication", "expiresAt", "AUTH-004", "Authentication token has expired", "warning"));
      }
    }
  }

  return {
    valid: violations.filter((v) => v.severity === "error").length === 0,
    violations,
    layer: "authentication",
  };
}

// ─── Layer 3: Authorization Validation ───────────────────────

export function validateAuthorization(
  request: RequestContext,
  operation: OperationDescriptor
): ValidationResult {
  const violations: ValidationViolation[] = [];

  if (operation.permissions.length === 0) {
    return { valid: true, violations: [], layer: "authorization" };
  }

  if (!request.authorization) {
    violations.push(violation("authorization", "authorization", "AUTHZ-001", "Authorization context is required"));
    return { valid: false, violations, layer: "authorization" };
  }

  for (const permission of operation.permissions) {
    const requiredPermission = `${permission.action}:${permission.resource}`;
    const hasPermission = request.authorization.permissions.some(
      (p) => p === requiredPermission || p === `${permission.action}:*` || p === "*:*"
    );
    if (!hasPermission) {
      violations.push(
        violation(
          "authorization",
          "permissions",
          "AUTHZ-002",
          `Missing required permission: ${requiredPermission}`
        )
      );
    }
  }

  return {
    valid: violations.length === 0,
    violations,
    layer: "authorization",
  };
}

// ─── Layer 4: Parameter Validation ───────────────────────────

export function validateParameters(
  parameters: Record<string, unknown>,
  contract: ContractSchema | undefined
): ValidationResult {
  const violations: ValidationViolation[] = [];

  if (!contract) {
    return { valid: true, violations: [], layer: "parameter" };
  }

  for (const field of contract.inputFields) {
    const value = parameters[field.name];

    if (field.required && (value === undefined || value === null)) {
      violations.push(
        violation("parameter", field.name, "PARAM-001", `Required field '${field.name}' is missing`)
      );
      continue;
    }

    if (value !== undefined && value !== null && field.constraints) {
      if (field.constraints.minLength !== undefined && typeof value === "string" && value.length < field.constraints.minLength) {
        violations.push(
          violation("parameter", field.name, "PARAM-002", `Field '${field.name}' must be at least ${field.constraints.minLength} characters`)
        );
      }
      if (field.constraints.maxLength !== undefined && typeof value === "string" && value.length > field.constraints.maxLength) {
        violations.push(
          violation("parameter", field.name, "PARAM-003", `Field '${field.name}' must be at most ${field.constraints.maxLength} characters`)
        );
      }
      if (field.constraints.minimum !== undefined && typeof value === "number" && value < field.constraints.minimum) {
        violations.push(
          violation("parameter", field.name, "PARAM-004", `Field '${field.name}' must be at least ${field.constraints.minimum}`)
        );
      }
      if (field.constraints.maximum !== undefined && typeof value === "number" && value > field.constraints.maximum) {
        violations.push(
          violation("parameter", field.name, "PARAM-005", `Field '${field.name}' must be at most ${field.constraints.maximum}`)
        );
      }
      if (field.constraints.enum !== undefined && !field.constraints.enum.includes(value)) {
        violations.push(
          violation("parameter", field.name, "PARAM-006", `Field '${field.name}' must be one of: ${field.constraints.enum.join(", ")}`)
        );
      }
    }
  }

  return {
    valid: violations.filter((v) => v.severity === "error").length === 0,
    violations,
    layer: "parameter",
  };
}

// ─── Layer 5: Operation Validation ───────────────────────────

export function validateOperation(
  operation: OperationDescriptor,
  context: ExecutionContext
): ValidationResult {
  const violations: ValidationViolation[] = [];

  if (operation.deprecated) {
    violations.push(
      violation("operation", operation.id, "OP-001", `Operation '${operation.id}' is deprecated${operation.deprecatedMessage ? `: ${operation.deprecatedMessage}` : ""}`, "warning")
    );
  }
  if (operation.experimental) {
    violations.push(
      violation("operation", operation.id, "OP-002", `Operation '${operation.id}' is experimental and may change`, "info")
    );
  }
  if (operation.timeout > 0 && context.timeout !== null && context.timeout !== undefined && context.timeout > operation.timeout) {
    violations.push(
      violation("operation", "timeout", "OP-003", `Requested timeout (${context.timeout}ms) exceeds operation maximum (${operation.timeout}ms)`)
    );
  }

  return {
    valid: violations.filter((v) => v.severity === "error").length === 0,
    violations,
    layer: "operation",
  };
}

// ─── Layer 6: Response Validation ────────────────────────────

export function validateResponse(
  response: ApiResponse,
  contract: ContractSchema | undefined
): ValidationResult {
  const violations: ValidationViolation[] = [];

  if (response.success && response.data === null && contract && contract.outputFields.length > 0) {
    violations.push(
      violation("response", "data", "RESP-001", "Response data is null for a successful operation")
    );
  }
  if (!response.success && response.error === null) {
    violations.push(
      violation("response", "error", "RESP-002", "Error is null for a failed operation")
    );
  }
  if (!response.metadata) {
    violations.push(
      violation("response", "metadata", "RESP-003", "Response metadata is missing")
    );
  }

  return {
    valid: violations.filter((v) => v.severity === "error").length === 0,
    violations,
    layer: "response",
  };
}

// ─── Layer 7: Runtime Validation ─────────────────────────────

export function validateRuntime(
  request: RequestContext,
  operation: OperationDescriptor
): ValidationResult {
  const violations: ValidationViolation[] = [];

  if (request.dryRun && operation.kind === "query") {
    violations.push(
      violation("runtime", "dryRun", "RUNTIME-001", "Dry run mode is not meaningful for query operations", "info")
    );
  }
  if (request.idempotencyKey && !operation.idempotent) {
    violations.push(
      violation("runtime", "idempotencyKey", "RUNTIME-002", "Idempotency key provided for a non-idempotent operation", "warning")
    );
  }

  return {
    valid: violations.filter((v) => v.severity === "error").length === 0,
    violations,
    layer: "runtime",
  };
}

// ─── Combined Validation ─────────────────────────────────────

export function validateAllLayers(
  request: RequestContext,
  operation: OperationDescriptor,
  parameters: Record<string, unknown>,
  contract: ContractSchema | undefined
): ValidationResult {
  const allViolations: ValidationViolation[] = [];

  const requestResult = validateRequest(request);
  allViolations.push(...requestResult.violations);

  const requiresAuth = operation.permissions.length > 0;
  const authResult = validateAuthentication(request, requiresAuth);
  allViolations.push(...authResult.violations);

  const authzResult = validateAuthorization(request, operation);
  allViolations.push(...authzResult.violations);

  const paramResult = validateParameters(parameters, contract);
  allViolations.push(...paramResult.violations);

  const opResult = validateOperation(operation, {
    requestId: request.requestId,
    operationId: operation.id,
    subject: request.authentication?.subject ?? null,
    permissions: request.authorization?.permissions ?? [],
    parameters,
    dryRun: request.dryRun,
    traceId: request.traceId,
    spanId: request.spanId,
    timeout: request.timeout,
    timestamp: request.timestamp,
  });
  allViolations.push(...opResult.violations);

  const runtimeResult = validateRuntime(request, operation);
  allViolations.push(...runtimeResult.violations);

  return {
    valid: allViolations.filter((v) => v.severity === "error").length === 0,
    violations: allViolations,
    layer: "request",
  };
}
