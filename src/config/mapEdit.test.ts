import { describe, expect, it } from 'vitest'
import type { GridMap } from '../rl/types.ts'
import { paintCell, resizeMap } from './mapEdit.ts'

const map: GridMap = {
  rows: ['S.#', '..G'],
  wind: [0, 1, 0],
  stepReward: -1,
  goalReward: 1,
  hazardReward: -1,
  hazardMode: 'end',
  cellRewards: { 1: 4, 5: 9 },
}

describe('paintCell', () => {
  it('paints one cell', () => {
    expect(paintCell(map, 3, 'hazard', 0).rows).toEqual(['S.#', 'X.G'])
  })

  it('moves the start and never removes it', () => {
    expect(paintCell(map, 4, 'start', 0).rows).toEqual(['..#', '.SG'])
    expect(paintCell(map, 0, 'wall', 0)).toBe(map)
  })

  it('sets rewards anywhere except walls', () => {
    expect(paintCell(map, 3, 'reward', 2).cellRewards).toEqual({ 1: 4, 3: 2, 5: 9 })
    expect(paintCell(map, 2, 'reward', 2)).toBe(map)
  })

  it('clears a reward when painting floor or wall', () => {
    expect(paintCell(map, 1, 'floor', 0).cellRewards).toEqual({ 5: 9 })
    expect(paintCell(map, 1, 'wall', 0).cellRewards).toEqual({ 5: 9 })
  })

  it('returns the same map when nothing changes', () => {
    expect(paintCell(map, 2, 'wall', 0)).toBe(map)
    expect(paintCell(map, 1, 'reward', 4)).toBe(map)
    expect(paintCell(map, 99, 'wall', 0)).toBe(map)
  })
})

describe('resizeMap', () => {
  it('keeps cells, wind and rewards in place when growing', () => {
    const grown = resizeMap(map, 3, 4)
    expect(grown.rows).toEqual(['S.#.', '..G.', '....'])
    expect(grown.wind).toEqual([0, 1, 0, 0])
    expect(grown.cellRewards).toEqual({ 1: 4, 6: 9 })
  })

  it('drops cropped rewards and keeps the start inside the map', () => {
    const cropped = resizeMap(paintCell(map, 5, 'start', 0), 2, 2)
    expect(cropped.rows).toEqual(['..', '.S'])
    expect(cropped.wind).toEqual([0, 1])
    expect(cropped.cellRewards).toEqual({ 1: 4 })
  })
})
