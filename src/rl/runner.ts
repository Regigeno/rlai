import { createAgent } from './agents/index.ts'
import { createRng } from './rng.ts'
import type { Agent, AgentConfig, Environment, Rng } from './types.ts'

export interface RunnerOptions {
  env: Environment
  agent: AgentConfig
  seed: number
  episodes: number
  /** An episode is cut off after this many steps, so a sealed-off goal cannot loop forever. */
  maxSteps: number
}

export interface EpisodeResult {
  return: number
  steps: number
}

/** Runs one agent in one environment, one step at a time. Progress depends only on the options. */
export class Runner {
  readonly agent: Agent
  readonly results: EpisodeResult[] = []
  state: number
  stepInEpisode = 0
  returnSoFar = 0
  private readonly env: Environment
  private readonly rng: Rng
  private readonly episodes: number
  private readonly maxSteps: number
  private pendingAction: number | null = null

  constructor(options: RunnerOptions) {
    this.env = options.env
    this.agent = createAgent(options.env, options.agent)
    this.rng = createRng(options.seed)
    this.episodes = options.episodes
    this.maxSteps = options.maxSteps
    this.state = this.env.reset(this.rng)
  }

  get finished(): boolean {
    return this.results.length >= this.episodes
  }

  /** Advances one step. Returns true when that step ended an episode. */
  step(): boolean {
    if (this.finished) return false

    if (this.stepInEpisode === 0) this.state = this.env.reset(this.rng)
    const state = this.state
    const action = this.pendingAction ?? this.agent.act(state, this.rng)
    const { next, reward, done } = this.env.step(state, action, this.rng)
    const nextAction = this.agent.needsNextAction && !done ? this.agent.act(next, this.rng) : null
    this.agent.observe({ state, action, reward, next, nextAction, done })

    this.state = next
    this.stepInEpisode += 1
    this.returnSoFar += reward
    this.pendingAction = nextAction

    if (!done && this.stepInEpisode < this.maxSteps) return false

    this.agent.endEpisode()
    this.results.push({ return: this.returnSoFar, steps: this.stepInEpisode })
    this.stepInEpisode = 0
    this.returnSoFar = 0
    this.pendingAction = null
    return true
  }

  /** Runs to the end of the current episode, or through a whole new one. */
  runEpisode(): void {
    while (!this.finished && !this.step());
  }
}
