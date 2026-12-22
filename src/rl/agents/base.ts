import type { Agent, AgentConfig, Rng, Transition } from '../types.ts'

/** Shared Q-table and epsilon-greedy behaviour. Subclasses only decide how to learn. */
export abstract class TabularAgent implements Agent {
  readonly needsNextAction: boolean = false
  readonly q: Float64Array
  protected readonly alpha: number
  protected readonly gamma: number
  protected readonly actionCount: number
  private readonly epsilonDecay: number
  private currentEpsilon: number

  constructor(stateCount: number, actionCount: number, config: AgentConfig) {
    this.q = new Float64Array(stateCount * actionCount)
    this.actionCount = actionCount
    this.alpha = config.alpha
    this.gamma = config.gamma
    this.currentEpsilon = config.epsilon
    this.epsilonDecay = config.epsilonDecay
  }

  get epsilon(): number {
    return this.currentEpsilon
  }

  act(state: number, rng: Rng): number {
    if (rng() < this.currentEpsilon) return Math.floor(rng() * this.actionCount)
    const best = this.maxQ(state)
    const ties = this.countAt(state, best)
    let pick = Math.floor(rng() * ties)
    for (let action = 0; action < this.actionCount; action++) {
      if (this.qAt(state, action) === best && pick-- === 0) return action
    }
    throw new Error(`Q-values for state ${state} are not finite`)
  }

  abstract observe(transition: Transition): void

  endEpisode(): void {
    this.currentEpsilon *= this.epsilonDecay
  }

  protected qAt(state: number, action: number): number {
    return this.q[state * this.actionCount + action] ?? 0
  }

  protected moveToward(state: number, action: number, target: number): void {
    const current = this.qAt(state, action)
    this.q[state * this.actionCount + action] = current + this.alpha * (target - current)
  }

  protected maxQ(state: number): number {
    let best = -Infinity
    for (let action = 0; action < this.actionCount; action++) best = Math.max(best, this.qAt(state, action))
    return best
  }

  protected countAt(state: number, value: number): number {
    let count = 0
    for (let action = 0; action < this.actionCount; action++) if (this.qAt(state, action) === value) count++
    return count
  }
}
