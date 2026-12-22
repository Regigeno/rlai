import { describe, expect, it } from 'vitest'
import { GridEnvironment, shortestPathLength } from './envs/grid.ts'
import { PRESETS } from './envs/presets.ts'
import { greedyPath } from './policy.ts'
import { Runner, type RunnerOptions } from './runner.ts'
import { AGENT_KINDS, type AgentConfig, type AgentKind, type GridMap } from './types.ts'

const settings = (kind: AgentKind): AgentConfig => ({ kind, alpha: 0.5, gamma: 1, epsilon: 0.1, epsilonDecay: 1 })

const smallMap: GridMap = {
  rows: ['S..', '.#.', '..G'],
  wind: [0, 0, 0],
  stepReward: -1,
  goalReward: 0,
  hazardReward: 0,
  hazardMode: 'end',
  cellRewards: {},
}

function runner(overrides: Partial<RunnerOptions> = {}) {
  return new Runner({
    env: new GridEnvironment(smallMap),
    agent: settings('q-learning'),
    seed: 7,
    episodes: 200,
    maxSteps: 100,
    ...overrides,
  })
}

function runAll(r: Runner) {
  while (!r.finished) r.runEpisode()
  return r
}

describe('Runner', () => {
  it.each(AGENT_KINDS)('%s learns a shortest path on a small grid', (kind) => {
    const env = new GridEnvironment(smallMap)
    const r = runAll(runner({ env, agent: settings(kind) }))
    expect(greedyPath(env, r.agent.q)).toHaveLength((shortestPathLength(env) ?? 0) + 1)
  })

  it.each(AGENT_KINDS)('%s gives identical runs for equal seeds and different runs otherwise', (kind) => {
    const run = (seed: number) => runAll(runner({ seed, agent: settings(kind) }))
    const [a, b, c] = [run(1), run(1), run(2)]
    expect(a.results).toEqual(b.results)
    expect(a.agent.q).toEqual(b.agent.q)
    expect(a.results).not.toEqual(c.results)
  })

  it('gives the same run whether stepped or run by episode', () => {
    const stepped = runner({ episodes: 20 })
    while (!stepped.finished) stepped.step()
    expect(stepped.results).toEqual(runAll(runner({ episodes: 20 })).results)
  })

  it('cuts off episodes at the step cap when the goal is unreachable', () => {
    const env = new GridEnvironment({ ...smallMap, rows: ['S#G'] })
    const r = runAll(runner({ env, episodes: 3, maxSteps: 25 }))
    expect(r.results).toEqual([25, 25, 25].map((steps) => ({ steps, return: -steps })))
  })

  it('stops after the requested number of episodes', () => {
    const r = runAll(runner({ episodes: 2 }))
    expect(r.step()).toBe(false)
    expect(r.results).toHaveLength(2)
  })

  it('shows the textbook cliff result: Q-learning finds the shortest path but earns less while exploring', () => {
    const { map, maxSteps } = PRESETS[0]
    const env = new GridEnvironment(map)
    const mean = (kind: AgentKind) => {
      let total = 0
      for (let seed = 0; seed < 20; seed++) {
        const r = runAll(runner({ env, agent: settings(kind), seed, episodes: 500, maxSteps }))
        total += r.results.slice(-100).reduce((sum, e) => sum + e.return, 0) / 100
      }
      return total / 20
    }
    const qLearning = mean('q-learning')
    const sarsa = mean('sarsa')
    expect(sarsa).toBeGreaterThan(qLearning + 10)
  })
})
