import type { Agent, AgentConfig, Environment } from '../types.ts'
import { MonteCarloAgent } from './monteCarlo.ts'
import { ExpectedSarsaAgent, QLearningAgent, SarsaAgent } from './td.ts'

const constructors = {
  'q-learning': QLearningAgent,
  sarsa: SarsaAgent,
  'expected-sarsa': ExpectedSarsaAgent,
  'monte-carlo': MonteCarloAgent,
}

export function createAgent(env: Environment, config: AgentConfig): Agent {
  return new constructors[config.kind](env.stateCount, env.actionCount, config)
}
