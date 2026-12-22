import { describe, expect, it } from 'vitest'
import { chartRows, movingAverage, niceTicks, robustDomain } from './series.ts'

const run = (values: number[]) => values.map((value) => ({ return: value, steps: 1 }))

describe('movingAverage', () => {
  it('averages what is available until the window fills', () => {
    expect(movingAverage([2, 4, 6, 8], 2)).toEqual([2, 3, 5, 7])
  })
})

describe('chartRows', () => {
  it('lines up runs of different lengths by episode', () => {
    expect(chartRows([run([1, 3]), run([5])], 'return', 10, 100)).toEqual([
      { episode: 1, raw: [1, 5], average: [1, 5] },
      { episode: 2, raw: [3, null], average: [2, null] },
    ])
  })

  it('limits the rows for long runs without losing spikes', () => {
    const values = Array.from({ length: 5000 }, () => 0)
    values[1234] = -500
    values[4321] = 700
    const rows = chartRows([run(values)], 'return', 20, 600)
    const raw = rows.map((row) => row.raw[0])
    expect(rows.length).toBeLessThanOrEqual(600)
    expect(raw).toContain(-500)
    expect(raw).toContain(700)
    expect(rows.at(-1)?.episode).toBe(5000)
  })
})

describe('niceTicks', () => {
  it('picks round numbers inside the range', () => {
    expect(niceTicks(-238, 3.6)).toEqual([-200, -150, -100, -50, 0])
    expect(niceTicks(1, 500)).toEqual([100, 200, 300, 400, 500])
    expect(niceTicks(0, 1)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1])
  })

  it('copes with an empty range', () => {
    expect(niceTicks(1, 1)).toEqual([1])
  })
})

describe('robustDomain', () => {
  it('reports when outliers fall outside the axis', () => {
    const values = Array.from({ length: 100 }, (_, i) => i % 10)
    expect(robustDomain(values).clipped).toBe(false)
    expect(robustDomain([...values, -5000])).toMatchObject({ clipped: true })
    expect(robustDomain([...values, -5000]).min).toBeGreaterThan(-5)
  })

  it('handles empty and constant data', () => {
    expect(robustDomain([])).toEqual({ min: 0, max: 1, clipped: false })
    const { min, max } = robustDomain([5, 5])
    expect(min).toBeLessThan(5)
    expect(max).toBeGreaterThan(5)
  })
})
