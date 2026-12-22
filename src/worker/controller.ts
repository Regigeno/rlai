import type { PlaygroundConfig } from '../config/schema.ts'
import { GridEnvironment } from '../rl/envs/grid.ts'
import { Runner } from '../rl/runner.ts'
import type { AgentSnapshot, Snapshot, WorkerCommand } from './protocol.ts'

/** Longest burst of training before the worker checks for new commands. */
const SLICE_MS = 12
const TICK_MS = 8
/** Caps catch-up after the browser has throttled the worker, so playback resumes at normal speed. */
const MAX_ELAPSED_MS = 100
const STEPS_PER_CLOCK_CHECK = 64

export interface ControllerDeps {
  post: (snapshot: Snapshot) => void
  now: () => number
  schedule: (callback: () => void, delayMs: number) => void
}

interface Lane {
  runner: Runner
  reported: number
}

/** Owns the training loop. Runs in the worker, but takes its clock and transport as inputs for testing. */
export class TrainingController {
  private lanes: Lane[] = []
  private runId = 0
  private playing = false
  private stepsPerSecond = 60
  private owedSteps = 0
  private lastTick = 0
  private tickScheduled = false
  private awaitingAck = false
  private dirty = false
  private readonly deps: ControllerDeps

  constructor(deps: ControllerDeps) {
    this.deps = deps
  }

  handle(command: WorkerCommand): void {
    switch (command.type) {
      case 'configure':
        this.configure(command.runId, command.config)
        break
      case 'play':
        this.play()
        break
      case 'pause':
        this.playing = false
        break
      case 'step':
        this.playing = false
        this.stepAll()
        break
      case 'episode':
        this.playing = false
        for (const { runner } of this.lanes) runner.runEpisode()
        break
      case 'speed':
        this.stepsPerSecond = command.stepsPerSecond
        this.owedSteps = 0
        return
      case 'ack':
        this.awaitingAck = false
        this.flush()
        return
    }
    this.dirty = true
    this.flush()
  }

  private get finished(): boolean {
    return this.lanes.every(({ runner }) => runner.finished)
  }

  private configure(runId: number, config: PlaygroundConfig): void {
    this.runId = runId
    this.playing = false
    const agents = config.compare ? config.agents : config.agents.slice(0, 1)
    this.lanes = agents.map((agent) => ({
      reported: 0,
      runner: new Runner({
        env: new GridEnvironment(config.map),
        agent,
        seed: config.seed,
        episodes: config.episodes,
        maxSteps: config.maxSteps,
      }),
    }))
  }

  private play(): void {
    if (this.playing || this.finished) return
    this.playing = true
    this.owedSteps = 0
    this.lastTick = this.deps.now()
    this.scheduleTick(0)
  }

  private scheduleTick(delay: number): void {
    // A tick left over from before a quick pause and play carries on, instead of doubling the speed.
    if (this.tickScheduled) return
    this.tickScheduled = true
    this.deps.schedule(() => {
      this.tickScheduled = false
      this.tick()
    }, delay)
  }

  private tick(): void {
    if (!this.playing) return
    const start = this.deps.now()
    const elapsed = Math.min(start - this.lastTick, MAX_ELAPSED_MS)
    this.lastTick = start

    this.owedSteps += (elapsed * this.stepsPerSecond) / 1000
    if (Number.isNaN(this.owedSteps)) this.owedSteps = Infinity
    let taken = 0
    while (this.owedSteps >= 1 && !this.finished) {
      this.stepAll()
      this.owedSteps -= 1
      taken += 1
      if (taken % STEPS_PER_CLOCK_CHECK === 0 && this.deps.now() - start > SLICE_MS) {
        this.owedSteps = 0
        break
      }
    }

    if (this.finished) this.playing = false
    else this.scheduleTick(this.stepsPerSecond === Infinity ? 0 : TICK_MS)
    if (taken > 0 || !this.playing) {
      this.dirty = true
      this.flush()
    }
  }

  private stepAll(): void {
    for (const { runner } of this.lanes) runner.step()
  }

  private flush(): void {
    if (!this.dirty || this.awaitingAck) return
    this.dirty = false
    this.awaitingAck = true
    this.deps.post({
      type: 'snapshot',
      runId: this.runId,
      playing: this.playing,
      agents: this.lanes.map(snapshotLane),
    })
  }
}

function snapshotLane(lane: Lane): AgentSnapshot {
  const { runner } = lane
  const newResults = runner.results.slice(lane.reported)
  lane.reported = runner.results.length
  return {
    state: runner.state,
    stepInEpisode: runner.stepInEpisode,
    returnSoFar: runner.returnSoFar,
    epsilon: runner.agent.epsilon,
    finished: runner.finished,
    q: runner.agent.q.slice(),
    newResults,
  }
}
