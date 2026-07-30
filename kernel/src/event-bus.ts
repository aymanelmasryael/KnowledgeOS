/**
 * EventBus — Central communication mechanism for KnowledgeOS
 *
 * The EventBus is the only communication mechanism between subsystems.
 * Subsystems never communicate directly — all messages go through the EventBus.
 *
 * Features:
 * - Publish/Subscribe pattern
 * - Priority-based handler execution
 * - Async dispatch with error isolation
 * - Event type filtering
 * - Subscription management
 *
 * @see specs/Knowledge-Graph-Event-Specification.md
 */

import { EventError } from "./errors.js";

export interface Event<T = unknown> {
  readonly type: string;
  readonly source: string;
  readonly timestamp: string;
  readonly data: T;
  readonly metadata?: Record<string, string>;
  readonly id: string;
}

export type EventHandler<T = unknown> = (event: Event<T>) => void | Promise<void>;

export interface EventSubscription {
  readonly id: string;
  readonly eventType: string;
  readonly priority: number;
  readonly unsubscribe: () => void;
}

export interface EventBusOptions {
  readonly maxRetries?: number;
  readonly errorIsolation?: boolean;
}

interface HandlerEntry {
  handler: EventHandler;
  priority: number;
  id: string;
}

export class EventBus {
  private readonly handlers = new Map<string, HandlerEntry[]>();
  private readonly subscriptions = new Map<string, EventSubscription>();
  private readonly options: Required<EventBusOptions>;
  private emitCount = 0;
  private errorCount = 0;

  constructor(options: EventBusOptions = {}) {
    this.options = {
      maxRetries: options.maxRetries ?? 0,
      errorIsolation: options.errorIsolation ?? true,
    };
  }

  /**
   * Subscribe to an event type with optional priority
   * Higher priority handlers execute first
   */
  on<T = unknown>(
    eventType: string,
    handler: EventHandler<T>,
    priority: number = 0,
  ): EventSubscription {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }

    const entry: HandlerEntry = {
      handler: handler as EventHandler,
      priority,
      id: crypto.randomUUID(),
    };

    const handlers = this.handlers.get(eventType)!;
    handlers.push(entry);
    handlers.sort((a, b) => b.priority - a.priority);

    const subscriptionId = entry.id;

    const subscription: EventSubscription = {
      id: subscriptionId,
      eventType,
      priority,
      unsubscribe: () => {
        this.removeHandler(eventType, subscriptionId);
        this.subscriptions.delete(subscriptionId);
      },
    };

    this.subscriptions.set(subscriptionId, subscription);
    return subscription;
  }

  /**
   * Subscribe to an event type (alias for on)
   */
  subscribe<T = unknown>(
    eventType: string,
    handler: EventHandler<T>,
    priority?: number,
  ): EventSubscription {
    return this.on(eventType, handler, priority);
  }

  /**
   * Publish an event to all subscribers
   * Handlers execute in priority order (highest first)
   */
  async emit<T = unknown>(event: Omit<Event<T>, "id" | "timestamp">): Promise<Event<T>> {
    const fullEvent: Event<T> = {
      ...event,
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
    };

    this.emitCount++;

    const handlers = this.handlers.get(fullEvent.type);
    if (!handlers || handlers.length === 0) {
      return fullEvent;
    }

    const errors: Error[] = [];

    for (const entry of handlers) {
      let retries = 0;
      let lastError: Error | undefined;

      while (retries <= this.options.maxRetries) {
        try {
          await Promise.resolve().then(() => entry.handler(fullEvent));
          lastError = undefined;
          break;
        } catch (err) {
          lastError = err instanceof Error ? err : new Error(String(err));
          retries++;
        }
      }

      if (lastError) {
        this.errorCount++;
        errors.push(lastError);

        if (!this.options.errorIsolation) {
          throw new EventError(
            `Event handler failed for "${fullEvent.type}": ${lastError.message}`,
            { cause: lastError },
          );
        }
      }
    }

    if (errors.length > 0 && !this.options.errorIsolation) {
      throw new EventError(
        `${errors.length} handler(s) failed for event "${fullEvent.type}"`,
      );
    }

    return fullEvent;
  }

  /**
   * Remove a specific handler
   */
  private removeHandler(eventType: string, handlerId: string): void {
    const handlers = this.handlers.get(eventType);
    if (!handlers) {
      return;
    }

    const index = handlers.findIndex((h) => h.id === handlerId);
    if (index !== -1) {
      handlers.splice(index, 1);
    }

    if (handlers.length === 0) {
      this.handlers.delete(eventType);
    }
  }

  /**
   * Remove all handlers for an event type
   */
  off(eventType: string): void {
    this.handlers.delete(eventType);
  }

  /**
   * Clear all subscriptions
   */
  clear(): void {
    this.handlers.clear();
    this.subscriptions.clear();
  }

  /**
   * Get the number of subscribers for an event type
   */
  listenerCount(eventType: string): number {
    return this.handlers.get(eventType)?.length ?? 0;
  }

  /**
   * Get all registered event types
   */
  eventTypes(): string[] {
    return Array.from(this.handlers.keys());
  }

  /**
   * Get total number of subscriptions
   */
  totalSubscriptions(): number {
    return this.subscriptions.size;
  }

  /**
   * Get emit count
   */
  getEmitCount(): number {
    return this.emitCount;
  }

  /**
   * Get error count
   */
  getErrorCount(): number {
    return this.errorCount;
  }

  /**
   * Get statistics
   */
  getStats(): {
    eventTypes: number;
    totalSubscriptions: number;
    emitCount: number;
    errorCount: number;
  } {
    return {
      eventTypes: this.handlers.size,
      totalSubscriptions: this.subscriptions.size,
      emitCount: this.emitCount,
      errorCount: this.errorCount,
    };
  }
}
