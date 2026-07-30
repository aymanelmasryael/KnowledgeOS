/**
 * KnowledgeOS TypeScript SDK — Serializers
 *
 * Contract ↔ JSON serialization layer.
 * Ensures round-trip fidelity: Descriptor → JSON → Descriptor.
 */

// ─── JSON Serializer ─────────────────────────────────────────

export interface Serializer<T> {
  serialize(data: T): string;
  deserialize(json: string): T;
}

export class TypedJSONSerializer<T> implements Serializer<T> {
  serialize(data: T): string {
    return JSON.stringify(data);
  }

  deserialize(json: string): T {
    return JSON.parse(json) as T;
  }
}

// ─── DTO Serializers ─────────────────────────────────────────

export interface DTOSerializer<TInput, TOutput> {
  toDTO(input: TInput): TOutput;
  fromDTO(output: TOutput): TInput;
}

export class IdentityDTOSerializer<T> implements DTOSerializer<T, T> {
  toDTO(input: T): T {
    return input;
  }

  fromDTO(output: T): T {
    return output;
  }
}

// ─── Contract Serialization ──────────────────────────────────

export interface ContractSchema {
  readonly type: "object" | "array" | "string" | "number" | "boolean" | "null";
  readonly properties?: Record<string, ContractSchema>;
  readonly items?: ContractSchema;
  readonly required?: string[];
  readonly description?: string;
}

export function serializeSchema(schema: ContractSchema): string {
  return JSON.stringify(schema);
}

export function deserializeSchema(json: string): ContractSchema {
  return JSON.parse(json) as ContractSchema;
}

export function schemasEqual(a: ContractSchema, b: ContractSchema): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

// ─── Round-Trip Verification ─────────────────────────────────

export function verifyRoundTrip<T>(data: T, serializer: Serializer<T>): boolean {
  const serialized = serializer.serialize(data);
  const deserialized = serializer.deserialize(serialized);
  return JSON.stringify(data) === JSON.stringify(deserialized);
}

export function verifyDTORoundTrip<TInput, TOutput>(
  input: TInput,
  dtoSerializer: DTOSerializer<TInput, TOutput>,
): boolean {
  const dto = dtoSerializer.toDTO(input);
  const back = dtoSerializer.fromDTO(dto);
  return JSON.stringify(input) === JSON.stringify(back);
}
