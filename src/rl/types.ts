/** Returns a uniform number in [0, 1). */
export type Rng = () => number

export interface StepOutcome {
  next: number
  reward: number
  done: boolean
}

export interface Environment {
  readonly stateCount: number
  readonly actionCount: number
  reset(rng: Rng): number
  step(state: number, action: number, rng: Rng): StepOutcome
}

export interface Transition {
  state: number
  action: number
  reward: number
  next: number
  /** The action already chosen for `next`. Null unless the agent asks for it, or when the episode is over. */
  nextAction: number | null
  /** True only for real terminal states, not for episodes cut off by the step cap. */
  done: boolean
}

export interface Agent {
  /** SARSA must pick its next action before learning; the others pick it afterwards. */
  readonly needsNextAction: boolean
  readonly q: Float64Array
  readonly epsilon: number
  act(state: number, rng: Rng): number
  observe(transition: Transition): void
  endEpisode(): void
}

export const AGENT_KINDS = ['q-learning', 'sarsa', 'expected-sarsa', 'monte-carlo'] as const
export type AgentKind = (typeof AGENT_KINDS)[number]

export interface AgentConfig {
  kind: AgentKind
  /** Learning rate. */
  alpha: number
  /** Discount factor. */
  gamma: number
  /** Exploration rate in the first episode. */
  epsilon: number
  /** Epsilon is multiplied by this after every episode. */
  epsilonDecay: number
}

/** One character per cell, so a map serializes compactly and reads clearly in source. */
export const CELL = {
  floor: '.',
  wall: '#',
  start: 'S',
  goal: 'G',
  hazard: 'X',
} as const
export type Cell = (typeof CELL)[keyof typeof CELL]

/** Whether stepping on a hazard ends the episode or sends the agent back to the start. */
export type HazardMode = 'end' | 'restart'

export interface GridMap {
  /** Equal-length strings of `CELL` characters, top row first. */
  rows: string[]
  /** Upward push for each column. */
  wind: number[]
  stepReward: number
  goalReward: number
  hazardReward: number
  hazardMode: HazardMode
  /** Rewards for entering specific cells, keyed by state index. These replace the defaults above. */
  cellRewards: Record<string, number>
}
