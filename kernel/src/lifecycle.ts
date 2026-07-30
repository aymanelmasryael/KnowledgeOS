/**
 * Lifecycle Engine — Deterministic state machine for KnowledgeOS components
 *
 * All components follow well-defined lifecycle states.
 * Lifecycle transitions are deterministic and auditable.
 *
 * States: created → configured → initializing → ready → running → stopping → stopped
 *                                                          ↓
 *                                                       error → created (recovery)
 *
 * @see specs/Kernel-Specification.md
 */

import { LifecycleError } from "./errors.js";

export type LifecycleState =
  | "created"
  | "configured"
  | "initializing"
  | "ready"
  | "running"
  | "stopping"
  | "stopped"
  | "error";

export interface LifecycleHooks {
  onConfigure?: () => Promise<void> | void;
  onInitialize?: () => Promise<void> | void;
  onReady?: () => Promise<void> | void;
  onStart?: () => Promise<void> | void;
  onStop?: () => Promise<void> | void;
  onError?: (error: Error) => Promise<void> | void;
}

export interface StateTransition {
  readonly from: LifecycleState;
  readonly to: LifecycleState;
  readonly timestamp: string;
  readonly duration?: number;
}

const VALID_TRANSITIONS: Record<LifecycleState, LifecycleState[]> = {
  created: ["configured"],
  configured: ["initializing"],
  initializing: ["ready", "error"],
  ready: ["running"],
  running: ["stopping", "error"],
  stopping: ["stopped", "error"],
  stopped: [],
  error: ["created"],
};

export class LifecycleEngine {
  private state: LifecycleState = "created";
  private readonly hooks: LifecycleHooks;
  private readonly history: StateTransition[] = [];
  private readonly componentName: string;

  constructor(componentName: string, hooks: LifecycleHooks = {}) {
    this.componentName = componentName;
    this.hooks = hooks;
    this.recordTransition("created", "created");
  }

  /**
   * Get the current lifecycle state
   */
  getState(): LifecycleState {
    return this.state;
  }

  /**
   * Get the component name
   */
  getComponentName(): string {
    return this.componentName;
  }

  /**
   * Get the full state transition history
   */
  getHistory(): ReadonlyArray<StateTransition> {
    return this.history;
  }

  /**
   * Check if a transition is valid
   */
  canTransition(target: LifecycleState): boolean {
    return VALID_TRANSITIONS[this.state]?.includes(target) ?? false;
  }

  /**
   * Get valid transitions from current state
   */
  getValidTransitions(): LifecycleState[] {
    return VALID_TRANSITIONS[this.state] ?? [];
  }

  /**
   * Transition to configured state
   */
  async configure(): Promise<void> {
    this.validateTransition("configured");
    const start = Date.now();
    try {
      await this.hooks.onConfigure?.();
    } catch (err) {
      await this.error(err instanceof Error ? err : new Error(String(err)));
      throw new LifecycleError(
        `Component "${this.componentName}" failed during configure: ${err instanceof Error ? err.message : String(err)}`,
        { cause: err instanceof Error ? err : undefined },
      );
    }
    this.transition("configured", Date.now() - start);
  }

  /**
   * Transition to initializing state
   */
  async initialize(): Promise<void> {
    this.validateTransition("initializing");
    const start = Date.now();
    try {
      await this.hooks.onInitialize?.();
    } catch (err) {
      await this.error(err instanceof Error ? err : new Error(String(err)));
      throw new LifecycleError(
        `Component "${this.componentName}" failed during initialize: ${err instanceof Error ? err.message : String(err)}`,
        { cause: err instanceof Error ? err : undefined },
      );
    }
    this.transition("initializing", Date.now() - start);
  }

  /**
   * Transition to ready state
   */
  async ready(): Promise<void> {
    this.validateTransition("ready");
    const start = Date.now();
    try {
      await this.hooks.onReady?.();
    } catch (err) {
      await this.error(err instanceof Error ? err : new Error(String(err)));
      throw new LifecycleError(
        `Component "${this.componentName}" failed during ready: ${err instanceof Error ? err.message : String(err)}`,
        { cause: err instanceof Error ? err : undefined },
      );
    }
    this.transition("ready", Date.now() - start);
  }

  /**
   * Transition to running state
   */
  async start(): Promise<void> {
    this.validateTransition("running");
    const start = Date.now();
    try {
      await this.hooks.onStart?.();
    } catch (err) {
      await this.error(err instanceof Error ? err : new Error(String(err)));
      throw new LifecycleError(
        `Component "${this.componentName}" failed during start: ${err instanceof Error ? err.message : String(err)}`,
        { cause: err instanceof Error ? err : undefined },
      );
    }
    this.transition("running", Date.now() - start);
  }

  /**
   * Transition to stopped state
   */
  async stop(): Promise<void> {
    this.validateTransition("stopping");
    const stopStart = Date.now();
    this.transition("stopping");

    try {
      await this.hooks.onStop?.();
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      await this.error(error);
      throw new LifecycleError(
        `Component "${this.componentName}" failed during stop: ${error.message}`,
        { cause: error },
      );
    }

    this.transition("stopped", Date.now() - stopStart);
  }

  /**
   * Transition to error state
   */
  async error(err: Error): Promise<void> {
    const currentState = this.state;
    if (currentState === "error" || currentState === "stopped") {
      return;
    }

    this.transition("error");

    try {
      await this.hooks.onError?.(err);
    } catch {
      // Error hook failure is non-blocking
    }
  }

  /**
   * Reset to created state (only from error state)
   */
  reset(): void {
    if (this.state !== "error") {
      throw new LifecycleError(
        `Cannot reset component "${this.componentName}": current state is ${this.state}, must be error`,
      );
    }
    this.transition("created");
  }

  /**
   * Validate that a transition is allowed
   */
  private validateTransition(target: LifecycleState): void {
    const allowed = VALID_TRANSITIONS[this.state];
    if (!allowed?.includes(target)) {
      throw new LifecycleError(
        `Invalid lifecycle transition for "${this.componentName}": ${this.state} → ${target}. ` +
          `Valid transitions: [${allowed?.join(", ") ?? "none"}]`,
      );
    }
  }

  /**
   * Execute a state transition
   */
  private transition(state: LifecycleState, duration?: number): void {
    this.recordTransition(state, this.state, duration);
    this.state = state;
  }

  /**
   * Record state transition in history
   */
  private recordTransition(to: LifecycleState, from: LifecycleState, duration?: number): void {
    this.history.push({
      from,
      to,
      timestamp: new Date().toISOString(),
      duration,
    });
  }
}
