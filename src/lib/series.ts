import type { EpisodeResult } from '../rl/runner.ts'

/** Average of each value and up to `window - 1` values before it. */
export function movingAverage(values: number[], window: number): number[] {
  let sum = 0
  return values.map((value, index) => {
    sum += value - (index >= window ? (values[index - window] ?? 0) : 0)
    return sum / Math.min(index + 1, window)
  })
}

export function mean(values: number[]): number | null {
  return values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0) / values.length
}

export interface ChartRow {
  episode: number
  raw: (number | null)[]
  average: (number | null)[]
}

/**
 * One row per episode, or two per group of episodes when there are too many to draw. A group keeps
 * its lowest and highest value, so spikes stay visible.
 */
export function chartRows(
  runs: EpisodeResult[][],
  metric: keyof EpisodeResult,
  window: number,
  maxRows: number,
): ChartRow[] {
  const raw = runs.map((run) => run.map((result) => result[metric]))
  const averages = raw.map((values) => movingAverage(values, window))
  const length = Math.max(0, ...raw.map((values) => values.length))
  const at = (index: number, values: (number | null)[]): ChartRow => ({
    episode: index + 1,
    raw: values,
    average: averages.map((average) => average[index] ?? null),
  })

  if (length <= maxRows) {
    return Array.from({ length }, (_, i) => at(i, raw.map((values) => values[i] ?? null)))
  }

  const size = Math.ceil((2 * length) / maxRows)
  const rows: ChartRow[] = []
  for (let from = 0; from < length; from += size) {
    const last = Math.min(from + size, length) - 1
    const groups = raw.map((values) => values.slice(from, last + 1))
    rows.push(at(from, groups.map((group) => (group.length ? Math.min(...group) : null))))
    if (last > from) rows.push(at(last, groups.map((group) => (group.length ? Math.max(...group) : null))))
  }
  return rows
}

/** Round numbers inside the range, about four to six of them. */
export function niceTicks(min: number, max: number): number[] {
  if (!(max > min)) return [min]
  const rough = (max - min) / 5
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = ([1, 2, 5, 10].find((multiple) => multiple * power >= rough) ?? 10) * power
  const first = Math.ceil(min / step)
  const count = Math.floor(max / step) - first + 1
  // Rounding removes floating-point noise such as 0.30000000000000004.
  return Array.from({ length: count }, (_, i) => Number(((first + i) * step).toPrecision(12)))
}

export interface Domain {
  min: number
  max: number
  clipped: boolean
}

/** Ignores the most extreme 3% at each end, so a few early disasters do not flatten the whole chart. */
export function robustDomain(values: number[]): Domain {
  if (values.length === 0) return { min: 0, max: 1, clipped: false }
  const sorted = [...values].sort((a, b) => a - b)
  const trim = values.length < 30 ? 0 : Math.floor(values.length * 0.03)
  const low = sorted[trim] ?? 0
  const high = sorted[sorted.length - 1 - trim] ?? 0
  const padding = (high - low || Math.abs(high) || 1) * 0.08
  const min = low - padding
  const max = high + padding
  return { min, max, clipped: (sorted[0] ?? 0) < min || (sorted.at(-1) ?? 0) > max }
}
