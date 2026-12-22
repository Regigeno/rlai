import { describe, expect, it } from 'vitest'
import { PRESETS } from '../rl/envs/presets.ts'
import { applyPreset, configSchema, defaultConfig, type PlaygroundConfig } from './schema.ts'
import { decodeConfig, encodeConfig, readHash, readSaves, toHash, upsertSave, writeSaves, type Save } from './share.ts'

const encodeRaw = (value: unknown) => encodeConfig(value as PlaygroundConfig)

function withMap(change: Partial<PlaygroundConfig['map']>): PlaygroundConfig {
  const config = defaultConfig()
  return { ...config, map: { ...config.map, ...change } }
}

describe('share links', () => {
  it('round-trips every preset', () => {
    for (const preset of PRESETS) {
      const config = applyPreset(defaultConfig(), preset)
      expect(readHash(toHash(config))).toEqual({ status: 'ok', config })
    }
  })

  it('round-trips the largest map in a URL of reasonable length', () => {
    const rows = Array.from({ length: 20 }, (_, i) => (i === 0 ? 'S' : '.') + '.'.repeat(19))
    const cellRewards = Object.fromEntries(Array.from({ length: 400 }, (_, i) => [i, -999.5]))
    const config = withMap({ rows, wind: Array.from({ length: 20 }, () => 3), cellRewards })
    const hash = toHash(config)
    expect(readHash(hash)).toEqual({ status: 'ok', config })
    expect(hash.length).toBeLessThan(10_000)
  })

  it('uses only characters that survive in a URL', () => {
    expect(encodeConfig(defaultConfig())).toMatch(/^[\w-]+$/)
  })

  it('treats a missing hash as empty, not as an error', () => {
    expect(readHash('')).toEqual({ status: 'empty' })
    expect(readHash('#')).toEqual({ status: 'empty' })
  })

  it.each([
    ['another hash', '#about'],
    ['bad base64', '#c=%%%'],
    ['truncated data', toHash(defaultConfig()).slice(0, -20)],
    ['JSON of the wrong shape', `#c=${encodeRaw([1, 2])}`],
    ['a future version', `#c=${encodeRaw({ ...defaultConfig(), v: 2 })}`],
  ])('rejects %s', (_, hash) => {
    expect(readHash(hash)).toEqual({ status: 'invalid' })
  })
})

describe('config validation', () => {
  it('accepts the default', () => {
    expect(configSchema.safeParse(defaultConfig()).success).toBe(true)
  })

  it.each<[string, PlaygroundConfig]>([
    ['uneven rows', withMap({ rows: ['S...........', '...'] })],
    ['no start', withMap({ rows: ['............', '...........G'] })],
    ['two starts', withMap({ rows: ['S..........S', '...........G'] })],
    ['unknown cells', withMap({ rows: ['S..........?', '...........G'] })],
    ['wind of the wrong length', withMap({ wind: [0] })],
    ['a reward outside the map', withMap({ cellRewards: { 48: 1 } })],
    ['an extreme reward', withMap({ goalReward: 1e9 })],
    ['a learning rate above 1', { ...defaultConfig(), agents: [{ ...defaultConfig().agents[0], alpha: 2 }, defaultConfig().agents[1]] }],
    ['a fractional seed', { ...defaultConfig(), seed: 1.5 }],
    ['too many episodes', { ...defaultConfig(), episodes: 1e6 }],
  ])('rejects %s', (_, config) => {
    expect(decodeConfig(encodeConfig(config))).toBeNull()
  })

  it('does not share map data between configs built from the same preset', () => {
    const a = defaultConfig()
    a.map.wind[0] = 3
    a.map.cellRewards[1] = 5
    expect(defaultConfig().map.wind[0]).toBe(0)
    expect(defaultConfig().map.cellRewards).toEqual({})
  })
})

describe('local saves', () => {
  const save = (name: string, savedAt: number): Save => ({ name, savedAt, config: defaultConfig() })

  function memoryStorage(initial: string | null = null) {
    let value = initial
    return { getItem: () => value, setItem: (_: string, next: string) => void (value = next) }
  }

  it('round-trips, newest first', () => {
    const storage = memoryStorage()
    writeSaves(storage, [save('old', 1), save('new', 2)])
    expect(readSaves(storage).map((s) => s.name)).toEqual(['new', 'old'])
  })

  it('replaces a save with the same name', () => {
    expect(upsertSave([save('a', 1), save('b', 1)], save('a', 2))).toEqual([save('a', 2), save('b', 1)])
  })

  it('skips damaged entries and survives damaged storage', () => {
    expect(readSaves(memoryStorage(JSON.stringify([{ name: 'bad' }, save('good', 1)])))).toEqual([save('good', 1)])
    expect(readSaves(memoryStorage('{not json'))).toEqual([])
    expect(readSaves(memoryStorage('{}'))).toEqual([])
  })

  it('reports when storage refuses the write', () => {
    const full = {
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(writeSaves(full, [])).toBe(false)
  })
})
