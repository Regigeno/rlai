import { z } from 'zod'
import { configSchema, type PlaygroundConfig } from './schema.ts'

const HASH_KEY = 'c'
const SAVES_KEY = 'rlai.saves.v1'

export function encodeConfig(config: PlaygroundConfig): string {
  const bytes = new TextEncoder().encode(JSON.stringify(config))
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}

export function decodeConfig(encoded: string): PlaygroundConfig | null {
  try {
    const binary = atob(encoded.replaceAll('-', '+').replaceAll('_', '/'))
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
    const result = configSchema.safeParse(JSON.parse(new TextDecoder().decode(bytes)))
    return result.success ? result.data : null
  } catch {
    return null
  }
}

export function toHash(config: PlaygroundConfig): string {
  return `#${HASH_KEY}=${encodeConfig(config)}`
}

export type HashResult = { status: 'empty' } | { status: 'invalid' } | { status: 'ok'; config: PlaygroundConfig }

export function readHash(hash: string): HashResult {
  if (hash.replace('#', '') === '') return { status: 'empty' }
  const encoded = new URLSearchParams(hash.slice(1)).get(HASH_KEY)
  const config = encoded === null ? null : decodeConfig(encoded)
  return config ? { status: 'ok', config } : { status: 'invalid' }
}

const saveSchema = z.object({
  name: z.string().min(1),
  savedAt: z.number(),
  config: configSchema,
})
export type Save = z.infer<typeof saveSchema>

type ReadableStorage = Pick<Storage, 'getItem'>
type WritableStorage = Pick<Storage, 'setItem'>

/** Newest first. Entries this version cannot read are skipped rather than breaking the whole list. */
export function readSaves(storage: ReadableStorage): Save[] {
  try {
    const raw: unknown = JSON.parse(storage.getItem(SAVES_KEY) ?? '[]')
    if (!Array.isArray(raw)) return []
    return raw
      .flatMap((entry) => {
        const result = saveSchema.safeParse(entry)
        return result.success ? [result.data] : []
      })
      .sort((a, b) => b.savedAt - a.savedAt)
  } catch {
    return []
  }
}

/** Returns false when the browser refuses, for example in private mode or when storage is full. */
export function writeSaves(storage: WritableStorage, saves: Save[]): boolean {
  try {
    storage.setItem(SAVES_KEY, JSON.stringify(saves))
    return true
  } catch {
    return false
  }
}

export function upsertSave(saves: Save[], save: Save): Save[] {
  return [save, ...saves.filter((existing) => existing.name !== save.name)]
}
