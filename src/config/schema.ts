import { z } from 'zod'
import { PRESETS, type MapPreset } from '../rl/envs/presets.ts'
import { AGENT_KINDS, CELL, type GridMap } from '../rl/types.ts'

// Zod otherwise probes `new Function`, which the content security policy blocks and reports.
z.config({ jitless: true })

export const LIMITS = {
  size: { min: 2, max: 20 },
  wind: { min: 0, max: 3 },
  reward: { min: -1000, max: 1000 },
  seed: { min: 0, max: 4294967295 },
  episodes: { min: 10, max: 5000 },
  maxSteps: { min: 10, max: 5000 },
  epsilonDecay: { min: 0.9, max: 1 },
} as const

const within = ({ min, max }: { min: number; max: number }) => z.number().min(min).max(max)
const unit = z.number().min(0).max(1)
const reward = within(LIMITS.reward)

const cellClass = Object.values(CELL).join('')
const row = z.string().regex(new RegExp(`^[${cellClass}]+$`), 'Unknown cell type')

const mapSchema = z
  .object({
    rows: z.array(row).min(LIMITS.size.min).max(LIMITS.size.max),
    wind: z.array(within(LIMITS.wind).int()),
    stepReward: reward,
    goalReward: reward,
    hazardReward: reward,
    hazardMode: z.enum(['end', 'restart']),
    cellRewards: z.record(z.string().regex(/^(0|[1-9]\d*)$/), reward),
  })
  .superRefine((map, ctx) => {
    const cols = map.rows[0]?.length ?? 0
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message })
    if (cols < LIMITS.size.min || cols > LIMITS.size.max) fail('Map width is out of range')
    if (map.rows.some((r) => r.length !== cols)) fail('Map rows have different lengths')
    if (map.wind.length !== cols) fail('Wind does not match the map width')
    if (map.rows.join('').split(CELL.start).length !== 2) fail('A map needs exactly one start')
    if (Object.keys(map.cellRewards).some((key) => Number(key) >= cols * map.rows.length)) {
      fail('A cell reward is outside the map')
    }
  })

const agentSchema = z.object({
  kind: z.enum(AGENT_KINDS),
  alpha: unit,
  gamma: unit,
  epsilon: unit,
  epsilonDecay: within(LIMITS.epsilonDecay),
})

export const configSchema = z.object({
  v: z.literal(1),
  map: mapSchema,
  /** The second agent is kept while comparison is off, so turning it back on restores its settings. */
  agents: z.tuple([agentSchema, agentSchema]),
  compare: z.boolean(),
  seed: within(LIMITS.seed).int(),
  episodes: within(LIMITS.episodes).int(),
  maxSteps: within(LIMITS.maxSteps).int(),
})

export type PlaygroundConfig = z.infer<typeof configSchema>

export function copyMap(map: GridMap): GridMap {
  return { ...map, rows: [...map.rows], wind: [...map.wind], cellRewards: { ...map.cellRewards } }
}

export function applyPreset(config: PlaygroundConfig, preset: MapPreset): PlaygroundConfig {
  return { ...config, map: copyMap(preset.map), maxSteps: preset.maxSteps }
}

export function defaultConfig(): PlaygroundConfig {
  const [cliff] = PRESETS
  const shared = { alpha: 0.5, gamma: 1, epsilon: 0.1, epsilonDecay: 1 }
  return {
    v: 1,
    map: copyMap(cliff.map),
    agents: [
      { kind: 'q-learning', ...shared },
      { kind: 'sarsa', ...shared },
    ],
    compare: true,
    seed: 1,
    episodes: 500,
    maxSteps: cliff.maxSteps,
  }
}
