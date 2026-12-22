import { describe, expect, it } from 'vitest'
import type { GridMap } from '../types.ts'
import { GridEnvironment, shortestPathLength } from './grid.ts'
import { PRESETS } from './presets.ts'

const UP = 0
const RIGHT = 1
const DOWN = 2
const LEFT = 3

function env(rows: string[], overrides: Partial<GridMap> = {}) {
  return new GridEnvironment({
    rows,
    wind: Array.from({ length: rows[0]?.length ?? 0 }, () => 0),
    stepReward: -1,
    goalReward: 5,
    hazardReward: -10,
    hazardMode: 'end',
    cellRewards: {},
    ...overrides,
  })
}

const preset = (id: string) => {
  const found = PRESETS.find((p) => p.id === id)
  if (!found) throw new Error(id)
  return new GridEnvironment(found.map)
}

describe('GridEnvironment', () => {
  it('moves in the four directions', () => {
    const e = env(['...', '.S.', '..G'])
    expect(e.step(4, UP).next).toBe(1)
    expect(e.step(4, RIGHT).next).toBe(5)
    expect(e.step(4, DOWN).next).toBe(7)
    expect(e.step(4, LEFT).next).toBe(3)
  })

  it('stays in place at edges and walls, and still charges the step reward', () => {
    const e = env(['S#', '.G'])
    const stay = { next: 0, reward: -1, done: false }
    expect(e.step(0, UP)).toEqual(stay)
    expect(e.step(0, LEFT)).toEqual(stay)
    expect(e.step(0, RIGHT)).toEqual(stay)
  })

  it('ends the episode at a goal', () => {
    expect(env(['SG']).step(0, RIGHT)).toEqual({ next: 1, reward: 5, done: true })
  })

  it('ends the episode at a hazard, or restarts from the start cell', () => {
    expect(env(['S.X']).step(1, RIGHT)).toEqual({ next: 2, reward: -10, done: true })
    expect(env(['S.X'], { hazardMode: 'restart' }).step(1, RIGHT)).toEqual({ next: 0, reward: -10, done: false })
  })

  it('uses a cell reward on entry but not when bumping while inside that cell', () => {
    const e = env(['S.G'], { cellRewards: { 1: 3 } })
    expect(e.step(0, RIGHT).reward).toBe(3)
    expect(e.step(1, UP).reward).toBe(-1)
  })

  it('applies the wind of the column being left and stops it at walls and edges', () => {
    const wind = [0, 2, 0]
    expect(env(['...', '...', '...', 'S.G'], { wind }).step(10, RIGHT).next).toBe(5)
    expect(env(['...', '...', '...', 'S.G'], { wind }).step(9, RIGHT).next).toBe(10)
    expect(env(['...', '..#', '...', 'S.G'], { wind }).step(10, RIGHT).next).toBe(8)
    expect(env(['...', 'S.G'], { wind }).step(4, UP).next).toBe(1)
  })

  it('rejects a map without a start', () => {
    expect(() => env(['..G'])).toThrow(/start/)
  })
})

describe('shortestPathLength', () => {
  it('matches the known optimum for each preset', () => {
    expect(shortestPathLength(preset('cliff'))).toBe(13)
    expect(shortestPathLength(preset('windy'))).toBe(15)
    expect(shortestPathLength(preset('rooms'))).toBe(17)
  })

  it('returns null when the goal is sealed off', () => {
    expect(shortestPathLength(env(['S#G']))).toBeNull()
  })
})
