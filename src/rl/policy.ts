import { CELL } from './types.ts'
import { ACTION_COUNT, type GridEnvironment } from './envs/grid.ts'

/** The four action values of one state. */
export function actionValues(q: Float64Array, state: number): number[] {
  return Array.from(q.subarray(state * ACTION_COUNT, (state + 1) * ACTION_COUNT))
}

/** True once any action in this state has been updated away from its initial zero. */
export function isLearned(q: Float64Array, state: number): boolean {
  return actionValues(q, state).some((value) => value !== 0)
}

export function stateValue(q: Float64Array, state: number): number {
  return Math.max(...actionValues(q, state))
}

/** Every action tied for best. */
export function greedyActions(q: Float64Array, state: number): number[] {
  const values = actionValues(q, state)
  const best = Math.max(...values)
  return values.flatMap((value, action) => (value === best ? [action] : []))
}

/**
 * States visited when following the learned policy with no exploration, or null when that policy
 * loops, touches a hazard, or walks into a state it has not learned about.
 */
export function greedyPath(env: GridEnvironment, q: Float64Array): number[] | null {
  const path = [env.start]
  const seen = new Set(path)
  let state = env.start
  while (isLearned(q, state)) {
    const action = greedyActions(q, state)[0] ?? 0
    const { next, done } = env.step(state, action)
    if (done) return env.cellAt(next) === CELL.goal ? [...path, next] : null
    if (seen.has(next)) return null
    path.push(next)
    seen.add(next)
    state = next
  }
  return null
}
