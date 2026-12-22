import type { GridMap } from '../types.ts'

export interface MapPreset {
  id: string
  name: string
  description: string
  map: GridMap
  /** Windy Gridworld needs long early episodes; the others do not. */
  maxSteps: number
}

const calm = (cols: number) => Array.from({ length: cols }, () => 0)

export const PRESETS = [
  {
    id: 'cliff',
    name: 'Cliff Walking',
    description: 'The shortest route runs along a cliff. One slip costs 100 and sends the agent back to the start.',
    maxSteps: 500,
    map: {
      rows: ['............', '............', '............', 'SXXXXXXXXXXG'],
      wind: calm(12),
      stepReward: -1,
      goalReward: -1,
      hazardReward: -100,
      hazardMode: 'restart',
      cellRewards: {},
    },
  },
  {
    id: 'rooms',
    name: 'Basic Gridworld',
    description: 'Walls to walk around, one pit that ends the episode, and a goal worth 10.',
    maxSteps: 500,
    map: {
      rows: ['S..#....', '...#....', '...#..#.', '......#.', '.###..#.', '...#..#.', '...X..#G'],
      wind: calm(8),
      stepReward: -0.1,
      goalReward: 10,
      hazardReward: -10,
      hazardMode: 'end',
      cellRewards: {},
    },
  },
  {
    id: 'windy',
    name: 'Windy Gridworld',
    description: 'Wind in the middle columns pushes the agent up, so it must overshoot the goal and come back.',
    maxSteps: 2000,
    map: {
      rows: ['..........', '..........', '..........', 'S......G..', '..........', '..........', '..........'],
      wind: [0, 0, 0, 1, 1, 1, 2, 2, 1, 0],
      stepReward: -1,
      goalReward: -1,
      hazardReward: -100,
      hazardMode: 'restart',
      cellRewards: {},
    },
  },
] as const satisfies readonly MapPreset[]

export type PresetId = (typeof PRESETS)[number]['id']
