import type { PlaygroundConfig } from '../config/schema.ts'
import type { EpisodeResult } from '../rl/runner.ts'

export type WorkerCommand =
  | { type: 'configure'; runId: number; config: PlaygroundConfig }
  | { type: 'play' }
  | { type: 'pause' }
  | { type: 'step' }
  | { type: 'episode' }
  /** Steps per second. Infinity runs as fast as the machine allows. */
  | { type: 'speed'; stepsPerSecond: number }
  /** Sent once a snapshot has been drawn. The worker holds the next one until then. */
  | { type: 'ack' }

export interface AgentSnapshot {
  state: number
  stepInEpisode: number
  returnSoFar: number
  epsilon: number
  finished: boolean
  q: Float64Array
  /** Episodes completed since the previous snapshot. */
  newResults: EpisodeResult[]
}

export interface Snapshot {
  type: 'snapshot'
  /** Matches the `configure` command that started this run, so late snapshots can be dropped. */
  runId: number
  playing: boolean
  agents: AgentSnapshot[]
}
