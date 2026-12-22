import type { AgentKind } from '../rl/types.ts'

export const AGENT_INFO: Record<AgentKind, { name: string; summary: string; target: string }> = {
  'q-learning': {
    name: 'Q-learning',
    summary: 'Assumes it will act perfectly from the next step on.',
    target: 'r + γ max Q(s′, a)',
  },
  sarsa: {
    name: 'SARSA',
    summary: 'Learns from the action it really takes next, mistakes included.',
    target: 'r + γ Q(s′, a′)',
  },
  'expected-sarsa': {
    name: 'Expected SARSA',
    summary: 'Averages over everything it might do next, so it is less noisy than SARSA.',
    target: 'r + γ Σ π(a|s′) Q(s′, a)',
  },
  'monte-carlo': {
    name: 'Monte Carlo',
    summary: 'Waits for the episode to end, then learns from the rewards it collected.',
    target: 'full return G',
  },
}

/** Letter, colour and line style. The three always appear together, so colour is never the only cue. */
export const AGENT_STYLES = [
  { letter: 'A', color: 'var(--agent-a)', dash: undefined },
  { letter: 'B', color: 'var(--agent-b)', dash: '5 3' },
] as const
