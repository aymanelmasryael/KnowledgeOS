/**
 * KnowledgeOS TypeScript SDK — Operations
 *
 * Thin operation bindings over the Public API Contract Layer.
 * Each SDK method delegates to the API — no business logic here.
 */

import type { SDKResponse } from "./types";
import type { SDKTransport } from "./transport";
import type {
  KnowledgeObjectDTO,
  CreateKnowledgeObjectRequest,
  UpdateKnowledgeObjectRequest,
  KnowledgeObjectFilter,
  NodeDTO,
  TraversalRequest,
  TraversalResultDTO,
  SearchRequest,
  SearchResponseDTO,
  EventDTO,
  SystemStatusDTO,
  PaginatedResponse,
} from "@knowledgeos/api";

// ─── Knowledge Operations ────────────────────────────────────

export class KnowledgeOperations {
  constructor(private _transport: SDKTransport) {}

  async get(id: string): Promise<SDKResponse<KnowledgeObjectDTO>> {
    return this._transport.execute<KnowledgeObjectDTO>("GET", `/knowledge/${id}`);
  }

  async create(request: CreateKnowledgeObjectRequest): Promise<SDKResponse<KnowledgeObjectDTO>> {
    return this._transport.execute<KnowledgeObjectDTO>("POST", "/knowledge", request);
  }

  async update(id: string, request: UpdateKnowledgeObjectRequest): Promise<SDKResponse<KnowledgeObjectDTO>> {
    return this._transport.execute<KnowledgeObjectDTO>("PUT", `/knowledge/${id}`, request);
  }

  async delete(id: string): Promise<SDKResponse<void>> {
    return this._transport.execute<void>("DELETE", `/knowledge/${id}`);
  }

  async list(filter?: Partial<KnowledgeObjectFilter>): Promise<SDKResponse<PaginatedResponse<KnowledgeObjectDTO>>> {
    return this._transport.execute<PaginatedResponse<KnowledgeObjectDTO>>("GET", "/knowledge", filter);
  }

  async exists(id: string): Promise<SDKResponse<boolean>> {
    const response = await this._transport.execute<KnowledgeObjectDTO>("GET", `/knowledge/${id}`);
    return {
      success: response.success,
      data: response.success,
      error: response.error,
      metadata: response.metadata,
    };
  }
}

// ─── Graph Operations ────────────────────────────────────────

export class GraphOperations {
  constructor(private _transport: SDKTransport) {}

  async getNode(id: string): Promise<SDKResponse<NodeDTO>> {
    return this._transport.execute<NodeDTO>("GET", `/graph/nodes/${id}`);
  }

  async createNode(request: {
    type: string;
    labels: string[];
    properties: Record<string, unknown>;
    graphId?: string;
  }): Promise<SDKResponse<NodeDTO>> {
    return this._transport.execute<NodeDTO>("POST", "/graph/nodes", request);
  }

  async updateNode(id: string, request: {
    properties: Record<string, unknown>;
  }): Promise<SDKResponse<NodeDTO>> {
    return this._transport.execute<NodeDTO>("PUT", `/graph/nodes/${id}`, request);
  }

  async deleteNode(id: string): Promise<SDKResponse<void>> {
    return this._transport.execute<void>("DELETE", `/graph/nodes/${id}`);
  }

  async traverse(request: Partial<TraversalRequest>): Promise<SDKResponse<TraversalResultDTO>> {
    return this._transport.execute<TraversalResultDTO>("POST", "/graph/traverse", request);
  }

  async getNeighbors(nodeId: string, direction?: string): Promise<SDKResponse<TraversalResultDTO>> {
    const query = direction ? `?direction=${direction}` : "";
    return this._transport.execute<TraversalResultDTO>(
      "GET",
      `/graph/nodes/${nodeId}/neighbors${query}`,
    );
  }

  async findPath(from: string, to: string, maxDepth?: number): Promise<SDKResponse<TraversalResultDTO>> {
    const query: Record<string, string> = { from, to };
    if (maxDepth !== undefined) query.maxDepth = String(maxDepth);
    return this._transport.execute<TraversalResultDTO>("GET", "/graph/path", undefined);
  }
}

// ─── Search Operations ───────────────────────────────────────

export class SearchOperations {
  constructor(private _transport: SDKTransport) {}

  async search(request: SearchRequest): Promise<SDKResponse<SearchResponseDTO>> {
    return this._transport.execute<SearchResponseDTO>("POST", "/search", request);
  }

  async suggest(query: string, options?: {
    fields?: string[];
    maxSuggestions?: number;
    fuzzy?: boolean;
  }): Promise<SDKResponse<string[]>> {
    return this._transport.execute<string[]>("POST", "/search/suggest", { query, ...options });
  }
}

// ─── Event Operations ────────────────────────────────────────

export class EventOperations {
  constructor(private _transport: SDKTransport) {}

  async list(options?: {
    type?: string;
    since?: string;
    limit?: number;
  }): Promise<SDKResponse<EventDTO[]>> {
    return this._transport.execute<EventDTO[]>("GET", "/events", options);
  }

  async get(id: string): Promise<SDKResponse<EventDTO>> {
    return this._transport.execute<EventDTO>("GET", `/events/${id}`);
  }

  async subscribe(type: string): Promise<SDKResponse<string>> {
    return this._transport.execute<string>("POST", "/events/subscribe", { type });
  }
}

// ─── System Operations ───────────────────────────────────────

export class SystemOperations {
  constructor(private _transport: SDKTransport) {}

  async status(): Promise<SDKResponse<SystemStatusDTO>> {
    return this._transport.execute<SystemStatusDTO>("GET", "/system/status");
  }

  async health(): Promise<SDKResponse<{ status: string }>> {
    return this._transport.execute<{ status: string }>("GET", "/system/health");
  }

  async describe(): Promise<SDKResponse<unknown>> {
    return this._transport.execute<unknown>("GET", "/system/describe");
  }
}
