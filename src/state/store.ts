import { create } from 'zustand'
import type { Brush } from '../config/mapEdit.ts'
import { defaultConfig, type PlaygroundConfig } from '../config/schema.ts'
import type { Save } from '../config/share.ts'
import { ACTION_COUNT } from '../rl/envs/grid.ts'
import type { EpisodeResult } from '../rl/runner.ts'
import { CELL, type GridMap } from '../rl/types.ts'
import type { AgentSnapshot } from '../worker/protocol.ts'

export interface AgentView extends Omit<AgentSnapshot, 'newResults'> {
  results: EpisodeResult[]
}

export interface Toast {
  message: string
  tone: 'info' | 'error'
  action?: { label: string; run: () => void }
}

export const SPEEDS = [
  { stepsPerSecond: 2, label: '2 steps/s' },
  { stepsPerSecond: 8, label: '8 steps/s' },
  { stepsPerSecond: 30, label: '30 steps/s' },
  { stepsPerSecond: 120, label: '120 steps/s' },
  { stepsPerSecond: 1000, label: '1,000 steps/s' },
  { stepsPerSecond: Infinity, label: 'Maximum' },
] as const

export const DEFAULT_SPEED = 3

export interface PlaygroundState {
  config: PlaygroundConfig
  agents: AgentView[]
  playing: boolean
  speed: number
  /** Cell shown in the inspector, and the keyboard cursor in the map editor. */
  selected: number
  showArrows: boolean
  showValues: boolean
  editing: boolean
  brush: Brush
  brushReward: number
  /** Earlier versions of the map from this editing session, oldest first. */
  mapHistory: GridMap[]
  saves: Save[]
  toast: Toast | null
}

export function startCell(map: GridMap): number {
  return map.rows.join('').indexOf(CELL.start)
}

export function cellCount(map: GridMap): number {
  return map.rows.length * (map.rows[0]?.length ?? 0)
}

/** Untrained agents, shown until the worker's first snapshot so old values never meet a new map. */
export function blankAgents(config: PlaygroundConfig): AgentView[] {
  return config.agents.slice(0, config.compare ? 2 : 1).map((agent) => ({
    state: startCell(config.map),
    stepInEpisode: 0,
    returnSoFar: 0,
    epsilon: agent.epsilon,
    finished: false,
    q: new Float64Array(cellCount(config.map) * ACTION_COUNT),
    results: [],
  }))
}

export function initialState(): PlaygroundState {
  const config = defaultConfig()
  return {
    config,
    agents: blankAgents(config),
    playing: false,
    speed: DEFAULT_SPEED,
    selected: startCell(config.map),
    showArrows: true,
    showValues: false,
    editing: false,
    brush: 'wall',
    brushReward: 1,
    mapHistory: [],
    saves: [],
    toast: null,
  }
}

export const usePlayground = create<PlaygroundState>()(initialState)
