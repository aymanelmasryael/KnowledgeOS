/**
 * KnowledgeOS Public API — Operation Metadata
 *
 * Self-describing operation descriptors for discovery, SDK generation,
 * CLI generation, documentation, and runtime introspection.
 *
 * @see specs/Public-API-Architecture-Specification.md
 */

// ─── Operation Kind ──────────────────────────────────────────

export type OperationKind =
  | "query"
  | "mutation"
  | "command"
  | "event"
  | "subscription"
  | "streaming";

// ─── Operation Group ─────────────────────────────────────────

export type OperationGroup =
  | "knowledge"
  | "graph"
  | "search"
  | "event"
  | "domain"
  | "system";

// ─── Validation Profile ──────────────────────────────────────

export interface ValidationProfile {
  readonly name: string;
  readonly layers: ValidationLayer[];
  readonly rules: ValidationRule[];
}

export interface ValidationLayer {
  readonly name: string;
  readonly order: number;
  readonly required: boolean;
}

export interface ValidationRule {
  readonly field: string;
  readonly type: ValidationRuleType;
  readonly required: boolean;
  readonly constraints: Record<string, unknown>;
  readonly message: string;
}

export type ValidationRuleType =
  | "required"
  | "type"
  | "pattern"
  | "range"
  | "length"
  | "enum"
  | "custom";

// ─── Permission Descriptor ───────────────────────────────────

export interface PermissionDescriptor {
  readonly action: string;
  readonly resource: string;
  readonly scope?: string;
}

// ─── Capability Descriptor ───────────────────────────────────

export interface CapabilityDescriptor {
  readonly name: string;
  readonly category: string;
  readonly required: boolean;
}

// ─── Operation Descriptor ────────────────────────────────────

export interface OperationDescriptor {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly category: OperationGroup;
  readonly kind: OperationKind;
  readonly version: string;
  readonly requestType: string | null;
  readonly responseType: string | null;
  readonly permissions: PermissionDescriptor[];
  readonly capabilities: CapabilityDescriptor[];
  readonly validationProfile: ValidationProfile;
  readonly timeout: number;
  readonly idempotent: boolean;
  readonly deprecated: boolean;
  readonly deprecatedMessage: string | null;
  readonly experimental: boolean;
  readonly tags: string[];
  readonly metadata: Record<string, unknown>;
}

// ─── Platform Description ────────────────────────────────────

export interface PlatformDescription {
  readonly version: string;
  readonly apiVersion: string;
  readonly capabilities: string[];
  readonly operationGroups: OperationGroupDescription[];
  readonly dtoSchemas: DtoSchemaDescription[];
  readonly errorCatalog: ErrorCatalogDescription;
  readonly validationProfiles: ValidationProfileDescription[];
  readonly permissions: PermissionDescription[];
  readonly deprecationMatrix: DeprecationEntry[];
  readonly transportSupport: TransportSupportDescription[];
}

export interface OperationGroupDescription {
  readonly group: OperationGroup;
  readonly operations: OperationDescriptor[];
  readonly count: number;
}

export interface DtoSchemaDescription {
  readonly name: string;
  readonly fields: DtoFieldDescription[];
  readonly readOnly: boolean;
}

export interface DtoFieldDescription {
  readonly name: string;
  readonly type: string;
  readonly required: boolean;
  readonly description: string;
}

export interface ErrorCatalogDescription {
  readonly totalErrors: number;
  readonly categories: Record<string, number>;
  readonly entries: ErrorCatalogEntryDescription[];
}

export interface ErrorCatalogEntryDescription {
  readonly code: string;
  readonly name: string;
  readonly category: string;
  readonly severity: string;
  readonly recoverable: boolean;
  readonly retryable: boolean;
  readonly description: string;
}

export interface ValidationProfileDescription {
  readonly name: string;
  readonly layerCount: number;
  readonly ruleCount: number;
}

export interface PermissionDescription {
  readonly action: string;
  readonly resource: string;
  readonly description: string;
}

export interface DeprecationEntry {
  readonly operationId: string;
  readonly since: string;
  readonly removedIn: string | null;
  readonly replacement: string | null;
  readonly message: string;
}

export interface TransportSupportDescription {
  readonly transport: string;
  readonly supported: boolean;
  readonly notes: string | null;
}

// ─── Metadata Builder Helpers ────────────────────────────────

export function createOperationDescriptor(
  overrides: Partial<OperationDescriptor> & Pick<OperationDescriptor, "id" | "name" | "category" | "kind">
): OperationDescriptor {
  return {
    description: "",
    version: "1.0.0",
    requestType: null,
    responseType: null,
    permissions: [],
    capabilities: [],
    validationProfile: { name: "default", layers: [], rules: [] },
    timeout: 30000,
    idempotent: false,
    deprecated: false,
    deprecatedMessage: null,
    experimental: false,
    tags: [],
    metadata: {},
    ...overrides,
  };
}

export function createValidationProfile(
  name: string,
  layers: ValidationLayer[],
  rules: ValidationRule[]
): ValidationProfile {
  return { name, layers, rules };
}

export function createPermissionDescriptor(action: string, resource: string, scope?: string): PermissionDescriptor {
  return scope ? { action, resource, scope } : { action, resource };
}
