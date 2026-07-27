/**
 * Lifecycle — Component lifecycle management for KnowledgeOS
 *
 * All components follow well-defined lifecycle states.
 * Lifecycle transitions are deterministic and auditable.
 *
 * @see specs/Kernel-Specification.md
 */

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

export class Lifecycle {
  private state: LifecycleState = "created";
  private readonly hooks: LifecycleHooks;
  private readonly stateHistory: Array<{ state: LifecycleState; timestamp: string }> = [];

  constructor(hooks: LifecycleHooks = {}) {
    this.hooks = hooks;
    this.recordState("created");
  }

  /**
   * Get the current lifecycle state
   */
  getState(): LifecycleState {
    return this.state;
  }

  /**
   * Get the full state history
   */
  getHistory(): ReadonlyArray<{ state: LifecycleState; timestamp: string }> {
    return this.stateHistory;
  }

  /**
   * Transition to configured state
   */
  async configure(): Promise<void> {
    this.validateTransition("configured");
    await this.hooks.onConfigure?.();
    this.transition("configured");
  }

  /**
   * Transition to initializing state
   */
  async initialize(): Promise<void> {
    this.validateTransition("initializing");
    this.transition("initializing");
  }

  /**
   * Transition to ready state
   */
  async ready(): Promise<void> {
    this.validateTransition("ready");
    await this.hooks.onReady?.();
    this.transition("ready");
  }

  /**
   * Transition to running state
   */
  async start(): Promise<void> {
    this.validateTransition("running");
    await this.hooks.onStart?.();
    this.transition("running");
  }

  /**
   * Transition to stopped state
   */
  async stop(): Promise<void> {
    this.validateTransition("stopping");
    this.transition("stopping");
    await this.hooks.onStop?.();
    this.transition("stopped");
  }

  /**
   * Transition to error state
   */
  async error(err: Error): Promise<void> {
    this.transition("error");
    await this.hooks.onError?.(err);
  }

  /**
   * Validate that a transition is allowed
   */
  private validateTransition(target: LifecycleState): void {
    const validTransitions: Record<LifecycleState, LifecycleState[]> = {
      created: ["configured"],
      configured: ["initializing"],
      initializing: ["ready", "error"],
      ready: ["running"],
      running: ["stopping", "error"],
      stopping: ["stopped", "error"],
      stopped: [],
      error: ["created"],
    };

    const allowed = validTransitions[this.state];
    if (!allowed.includes(target)) {
      throw new Error(`Invalid lifecycle transition: ${this.state} → ${target}`);
    }
  }

  /**
   * Execute a state transition
   */
  private transition(state: LifecycleState): void {
    this.state = state;
    this.recordState(state);
  }

  /**
   * Record state transition in history
   */
  private recordState(state: LifecycleState): void {
    this.stateHistory.push({
      state,
      timestamp: new Date().toISOString(),
    });
  }
}
