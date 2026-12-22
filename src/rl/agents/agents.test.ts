import { describe, expect, it } from 'vitest'
import type { AgentConfig, AgentKind, Environment, Transition } from '../types.ts'
import { createAgent } from './index.ts'

const env = { stateCount: 3, actionCount: 2 } as Environment

function agent(kind: AgentKind, overrides: Partial<AgentConfig> = {}) {
  const created = createAgent(env, { kind, alpha: 0.5, gamma: 0.9, epsilon: 0.2, epsilonDecay: 1, ...overrides })
  // Q(1, ·) = [2, 4]; everything else starts at zero.
  created.q.set([0, 0, 2, 4, 0, 0])
  return created
}

const toState1: Transition = { state: 0, action: 0, reward: 1, next: 1, nextAction: null, done: false }

describe('single updates, worked by hand', () => {
  it('Q-learning uses the best next value', () => {
    const a = agent('q-learning')
    a.observe(toState1)
    expect(a.q[0]).toBeCloseTo(0.5 * (1 + 0.9 * 4)) // 2.3
  })

  it('SARSA uses the next action it was given', () => {
    const a = agent('sarsa')
    a.observe({ ...toState1, nextAction: 0 })
    expect(a.q[0]).toBeCloseTo(0.5 * (1 + 0.9 * 2)) // 1.4
  })

  it('SARSA refuses a missing next action instead of learning the wrong thing', () => {
    expect(() => agent('sarsa').observe(toState1)).toThrow(/next action/)
  })

  it('Expected SARSA weights next actions by the policy', () => {
    const a = agent('expected-sarsa')
    a.observe(toState1)
    // Greedy action: 0.8 + 0.1; other action: 0.1. Expectation = 0.9 * 4 + 0.1 * 2 = 3.8.
    expect(a.q[0]).toBeCloseTo(0.5 * (1 + 0.9 * 3.8))
  })

  it('ignores future value after a terminal step', () => {
    for (const kind of ['q-learning', 'sarsa', 'expected-sarsa'] as const) {
      const a = agent(kind)
      a.observe({ ...toState1, done: true })
      expect(a.q[0]).toBeCloseTo(0.5)
    }
  })

  it('Monte Carlo updates each first visit from its own return, at the end of the episode', () => {
    const a = agent('monte-carlo', { gamma: 0.5 })
    a.q.fill(0)
    const step = { next: 0, nextAction: null, done: false }
    a.observe({ ...step, state: 0, action: 0, reward: 1 })
    a.observe({ ...step, state: 1, action: 1, reward: 2 })
    a.observe({ ...step, state: 0, action: 0, reward: 4, done: true })
    expect(Array.from(a.q)).toEqual([0, 0, 0, 0, 0, 0])
    a.endEpisode()
    // Return from step 0 = 1 + 0.5 * (2 + 0.5 * 4) = 3; from step 1 = 4. The repeat visit is skipped.
    expect(a.q[0]).toBeCloseTo(1.5)
    expect(a.q[3]).toBeCloseTo(2)
  })
})

describe('epsilon-greedy behaviour', () => {
  it('takes the greedy action when not exploring', () => {
    expect(agent('q-learning', { epsilon: 0 }).act(1, () => 0.99)).toBe(1)
  })

  it('explores uniformly when the first draw is below epsilon', () => {
    const draws = [0.1, 0.4]
    expect(agent('q-learning').act(1, () => draws.shift() ?? 0)).toBe(0)
  })

  it('breaks ties at random', () => {
    const a = agent('q-learning', { epsilon: 0 })
    expect(a.act(0, () => 0)).toBe(0)
    expect(a.act(0, () => 0.9)).toBe(1)
  })

  it('decays epsilon once per episode for every agent', () => {
    for (const kind of ['q-learning', 'monte-carlo'] as const) {
      const a = agent(kind, { epsilonDecay: 0.5 })
      a.endEpisode()
      a.endEpisode()
      expect(a.epsilon).toBeCloseTo(0.05)
    }
  })
})
