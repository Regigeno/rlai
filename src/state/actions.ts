import { paintCell } from '../config/mapEdit.ts'
import type { PlaygroundConfig } from '../config/schema.ts'
import { readHash, readSaves, toHash, upsertSave, writeSaves, type Save } from '../config/share.ts'
import type { AgentConfig, GridMap } from '../rl/types.ts'
import type { Snapshot, WorkerCommand } from '../worker/protocol.ts'
import { blankAgents, cellCount, SPEEDS, startCell, usePlayground, type Toast } from './store.ts'

const { getState: get, setState: set } = usePlayground

let send: (command: WorkerCommand) => void = () => undefined
let runId = 0

export function connect(post: (command: WorkerCommand) => void): void {
  send = post
  sendSpeed()
  configure(get().config)
}

export function receive(snapshot: Snapshot): void {
  if (snapshot.runId !== runId) return
  set((state) => ({
    playing: snapshot.playing,
    agents: snapshot.agents.map(({ newResults, ...view }, index) => {
      const results = state.agents[index]?.results ?? []
      return { ...view, results: newResults.length > 0 ? [...results, ...newResults] : results }
    }),
  }))
}

function configure(config: PlaygroundConfig): void {
  runId += 1
  set({ config, agents: blankAgents(config), playing: false })
  send({ type: 'configure', runId, config })
}

/** Any change to the setup starts a new run, which keeps results reproducible from the config alone. */
export function setConfig(config: PlaygroundConfig): void {
  const { playing, selected } = get()
  configure(config)
  if (selected >= cellCount(config.map)) set({ selected: startCell(config.map) })
  if (playing) play()
}

export function updateConfig(change: Partial<PlaygroundConfig>): void {
  setConfig({ ...get().config, ...change })
}

export function updateAgent(index: 0 | 1, change: Partial<AgentConfig>): void {
  const [a, b] = get().config.agents
  updateConfig({ agents: index === 0 ? [{ ...a, ...change }, b] : [a, { ...b, ...change }] })
}

export function loadConfig(config: PlaygroundConfig): void {
  pause()
  set({ editing: false, selected: startCell(config.map) })
  configure(config)
}

export function play(): void {
  if (get().editing) return
  if (get().agents.every((agent) => agent.finished)) configure(get().config)
  set({ playing: true })
  send({ type: 'play' })
}

export function pause(): void {
  set({ playing: false })
  send({ type: 'pause' })
}

export function togglePlay(): void {
  if (get().playing) pause()
  else play()
}

export function step(): void {
  if (!get().editing) send({ type: 'step' })
}

export function runEpisode(): void {
  if (!get().editing) send({ type: 'episode' })
}

export function reset(): void {
  if (!get().editing) configure(get().config)
}

export function setSpeed(speed: number): void {
  set({ speed })
  sendSpeed()
}

function sendSpeed(): void {
  send({ type: 'speed', stepsPerSecond: SPEEDS[get().speed]?.stepsPerSecond ?? 60 })
}

export function toggleEditing(): void {
  const editing = !get().editing
  if (editing) configure(get().config)
  set({ editing, mapHistory: [] })
}

/** `continuesStroke` groups a drag into one undo step. */
export function editMap(map: GridMap, continuesStroke = false): void {
  const { config, mapHistory } = get()
  if (map === config.map) return
  if (!continuesStroke) set({ mapHistory: [...mapHistory, config.map] })
  updateConfig({ map })
}

/** Returns whether the map changed. */
export function paint(index: number, continuesStroke: boolean): boolean {
  const { config, brush, brushReward } = get()
  const map = paintCell(config.map, index, brush, brushReward)
  editMap(map, continuesStroke)
  return map !== config.map
}

export function undoMapEdit(): void {
  const { mapHistory } = get()
  const previous = mapHistory.at(-1)
  if (!previous) return
  set({ mapHistory: mapHistory.slice(0, -1) })
  updateConfig({ map: previous })
}

export function notify(message: string, extra: Partial<Omit<Toast, 'message'>> = {}): void {
  set({ toast: { message, tone: 'info', ...extra } })
}

export function dismissToast(): void {
  set({ toast: null })
}

export function loadSaves(): void {
  set({ saves: readSaves(localStorage) })
}

function storeSaves(saves: Save[]): boolean {
  if (!writeSaves(localStorage, saves)) {
    notify('Your browser would not store that. Copy a link to keep this setup instead.', { tone: 'error' })
    return false
  }
  set({ saves })
  return true
}

export function saveAs(name: string): void {
  const { saves, config } = get()
  if (storeSaves(upsertSave(saves, { name, savedAt: Date.now(), config }))) notify(`Saved “${name}”`)
}

export function deleteSave(name: string): void {
  const before = get().saves
  if (!storeSaves(before.filter((save) => save.name !== name))) return
  notify(`Deleted “${name}”`, { action: { label: 'Undo', run: () => void storeSaves(before) } })
}

export function loadFromHash(hash: string): void {
  const result = readHash(hash)
  if (result.status === 'ok') loadConfig(result.config)
  if (result.status === 'invalid') {
    notify('That link is damaged or from another version, so the current setup was kept.', { tone: 'error' })
  }
}

export async function copyLink(): Promise<void> {
  const hash = toHash(get().config)
  history.replaceState(null, '', hash)
  try {
    await navigator.clipboard.writeText(location.href)
    notify('Link copied. It opens this exact setup.')
  } catch {
    notify('Copying was blocked. The link is ready in your address bar.')
  }
}
