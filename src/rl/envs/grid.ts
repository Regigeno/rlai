import { CELL, type Cell, type Environment, type GridMap, type StepOutcome } from '../types.ts'

export const ACTIONS = [
  { name: 'up', dr: -1, dc: 0 },
  { name: 'right', dr: 0, dc: 1 },
  { name: 'down', dr: 1, dc: 0 },
  { name: 'left', dr: 0, dc: -1 },
] as const

export const ACTION_COUNT = ACTIONS.length

export class GridEnvironment implements Environment {
  readonly rowCount: number
  readonly colCount: number
  readonly stateCount: number
  readonly actionCount = ACTION_COUNT
  readonly start: number
  private readonly map: GridMap
  private readonly cells: string

  constructor(map: GridMap) {
    this.map = map
    this.cells = map.rows.join('')
    this.rowCount = map.rows.length
    this.colCount = map.rows[0]?.length ?? 0
    this.stateCount = this.cells.length
    this.start = this.cells.indexOf(CELL.start)
    if (this.start < 0) throw new Error('The map has no start cell')
  }

  cellAt(state: number): Cell {
    return this.cells[state] as Cell
  }

  reset(): number {
    return this.start
  }

  /**
   * The agent moves first, then the wind of the column it left pushes it up. Walls and edges stop
   * both. Only the cell where it comes to rest counts, so wind can carry it over a goal or hazard.
   */
  step(state: number, action: number): StepOutcome {
    const move = ACTIONS[action]
    if (!move) throw new RangeError(`Unknown action ${action}`)

    let next = this.shift(state, move.dr, move.dc)
    const wind = this.map.wind[state % this.colCount] ?? 0
    for (let i = 0; i < wind; i++) next = this.shift(next, -1, 0)

    if (next === state) return { next, reward: this.map.stepReward, done: false }

    const cell = this.cellAt(next)
    const reward = this.map.cellRewards[next] ?? this.defaultReward(cell)
    if (cell === CELL.goal) return { next, reward, done: true }
    if (cell === CELL.hazard) {
      return this.map.hazardMode === 'end' ? { next, reward, done: true } : { next: this.start, reward, done: false }
    }
    return { next, reward, done: false }
  }

  private shift(state: number, dr: number, dc: number): number {
    const row = Math.floor(state / this.colCount) + dr
    const col = (state % this.colCount) + dc
    if (row < 0 || row >= this.rowCount || col < 0 || col >= this.colCount) return state
    const next = row * this.colCount + col
    return this.cellAt(next) === CELL.wall ? state : next
  }

  private defaultReward(cell: Cell): number {
    if (cell === CELL.goal) return this.map.goalReward
    if (cell === CELL.hazard) return this.map.hazardReward
    return this.map.stepReward
  }
}

/** Fewest steps from start to a goal without touching a hazard, or null when no goal can be reached. */
export function shortestPathLength(env: GridEnvironment): number | null {
  const distance = new Map([[env.start, 0]])
  const queue = [env.start]
  for (const state of queue) {
    const steps = (distance.get(state) ?? 0) + 1
    for (let action = 0; action < env.actionCount; action++) {
      const { next, done } = env.step(state, action)
      if (done && env.cellAt(next) === CELL.goal) return steps
      if (done || distance.has(next)) continue
      distance.set(next, steps)
      queue.push(next)
    }
  }
  return null
}
