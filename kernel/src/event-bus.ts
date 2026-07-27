/**
 * EventBus — Central communication mechanism for KnowledgeOS
 *
 * The EventBus is the only communication mechanism between subsystems.
 * Subsystems never communicate directly — all messages go through the EventBus.
 *
 * @see specs/Knowledge-Graph-Event-Specification.md
 */

export interface Event<T = unknown> {
  readonly type: string;
  readonly source: string;
  readonly timestamp: string;
  readonly data: T;
  readonly metadata?: Record<string, string>;
}

export type EventHandler<T = unknown> = (event: Event<T>) => void | Promise<void>;

export interface EventSubscription {
  readonly id: string;
  readonly eventType: string;
  readonly unsubscribe: () => void;
}

export class EventBus {
  private readonly handlers = new Map<string, Set<EventHandler>>();
  private readonly subscriptions = new Map<string, EventSubscription>();

  /**
   * Subscribe to an event type
   */
  on<T = unknown>(eventType: string, handler: EventHandler<T>): EventSubscription {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, new Set());
    }

    const handlerSet = this.handlers.get(eventType)!;
    handlerSet.add(handler as EventHandler);

    const subscriptionId = crypto.randomUUID();

    const subscription: EventSubscription = {
      id: subscriptionId,
      eventType,
      unsubscribe: () => {
        handlerSet.delete(handler as EventHandler);
        this.subscriptions.delete(subscriptionId);
        if (handlerSet.size === 0) {
          this.handlers.delete(eventType);
        }
      },
    };

    this.subscriptions.set(subscriptionId, subscription);
    return subscription;
  }

  /**
   * Publish an event to all subscribers
   */
  async emit<T = unknown>(event: Event<T>): Promise<void> {
    const handlers = this.handlers.get(event.type);
    if (!handlers) {
      return;
    }

    const promises: Promise<void>[] = [];
    for (const handler of handlers) {
      promises.push(Promise.resolve().then(() => handler(event)));
    }

    await Promise.all(promises);
  }

  /**
   * Remove all subscriptions
   */
  clear(): void {
    this.handlers.clear();
    this.subscriptions.clear();
  }

  /**
   * Get the number of subscribers for an event type
   */
  listenerCount(eventType: string): number {
    return this.handlers.get(eventType)?.size ?? 0;
  }

  /**
   * Get all registered event types
   */
  eventTypes(): string[] {
    return Array.from(this.handlers.keys());
  }
}
