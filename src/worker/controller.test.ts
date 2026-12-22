import { beforeEach, describe, expect, it } from 'vitest'
import { defaultConfig, type PlaygroundConfig } from '../config/schema.ts'
import { TrainingController } from './controller.ts'
import type { Snapshot } from './protocol.ts'

/** A fake clock that also runs scheduled callbacks, so playback is tested without real time. */
function harness() {
  let time = 0
  let queue: { at: number; run: () => void }[] = []
  const snapshots: Snapshot[] = []
  const controller = new TrainingController({
    post: (snapshot) => snapshots.push(snapshot),
    now: () => time,
    schedule: (run, delay) => queue.push({ at: time + delay, run }),
  })
  return {
    controller,
    snapshots,
    last: () => snapshots.at(-1) as Snapshot,
    ack: () => controller.handle({ type: 'ack' }),
    configure: (change: Partial<PlaygroundConfig> = {}, runId = 1) =>
      controller.handle({ type: 'configure', runId, config: { ...defaultConfig(), ...change } }),
    advance: (ms: number) => {
      for (const end = time + ms; time < end; time++) {
        const due = queue.filter((item) => item.at <= time)
        queue = queue.filter((item) => item.at > time)
        for (const item of due) item.run()
      }
    },
  }
}

let h: ReturnType<typeof harness>
beforeEach(() => {
  h = harness()
})

describe('TrainingController', () => {
  it('reports the initial state of one agent, or two when comparing', () => {
    h.configure({ compare: false })
    expect(h.last().agents).toHaveLength(1)
    h.ack()
    h.configure({ compare: true }, 2)
    expect(h.last()).toMatchObject({ runId: 2, playing: false })
    expect(h.last().agents.map((a) => a.state)).toEqual([36, 36])
  })

  it('holds snapshots until the previous one is acknowledged', () => {
    h.configure()
    h.controller.handle({ type: 'step' })
    h.controller.handle({ type: 'step' })
    expect(h.snapshots).toHaveLength(1)
    h.ack()
    expect(h.snapshots).toHaveLength(2)
    expect(h.last().agents[0]?.stepInEpisode).toBe(2)
    h.ack()
    expect(h.snapshots).toHaveLength(2)
  })

  it('reports each finished episode exactly once', () => {
    h.configure()
    h.ack()
    for (let i = 0; i < 3; i++) h.controller.handle({ type: 'episode' })
    h.ack()
    h.ack()
    expect(h.snapshots.flatMap((s) => s.agents[0]?.newResults ?? [])).toHaveLength(3)
  })

  it('plays at the requested speed and stops when paused', () => {
    h.configure()
    h.ack()
    h.controller.handle({ type: 'speed', stepsPerSecond: 10 })
    h.controller.handle({ type: 'play' })
    h.ack()
    h.advance(1010)
    h.controller.handle({ type: 'pause' })
    h.ack()
    expect(h.last()).toMatchObject({ playing: false })
    expect(h.last().agents[0]?.stepInEpisode).toBe(10)
    h.advance(1000)
    h.ack()
    expect(h.last().agents[0]?.stepInEpisode).toBe(10)
  })

  it('does not run faster after a quick pause and play', () => {
    h.configure()
    h.controller.handle({ type: 'speed', stepsPerSecond: 10 })
    for (let i = 0; i < 5; i++) {
      h.controller.handle({ type: 'play' })
      h.controller.handle({ type: 'pause' })
    }
    h.controller.handle({ type: 'play' })
    h.advance(1010)
    h.controller.handle({ type: 'pause' })
    h.ack()
    expect(h.last().agents[0]?.stepInEpisode).toBe(10)
  })

  it('runs to completion at full speed, then stops by itself', () => {
    h.configure({ episodes: 20 })
    h.controller.handle({ type: 'speed', stepsPerSecond: Infinity })
    h.controller.handle({ type: 'play' })
    h.advance(50)
    h.ack()
    expect(h.last().playing).toBe(false)
    expect(h.last().agents.map((a) => a.finished)).toEqual([true, true])
    expect(h.last().agents.map((a) => a.newResults.length)).toEqual([20, 20])
  })

  it('gives the same results at any speed', () => {
    const results = [200, Infinity].map((stepsPerSecond) => {
      const run = harness()
      run.configure({ episodes: 10 })
      run.controller.handle({ type: 'speed', stepsPerSecond })
      run.controller.handle({ type: 'play' })
      run.advance(60_000)
      run.ack()
      expect(run.last().playing).toBe(false)
      return run.last().agents.map((a) => a.newResults)
    })
    expect(results[0]).toEqual(results[1])
  })

  it('stops the old run when reconfigured', () => {
    h.configure()
    h.controller.handle({ type: 'play' })
    h.advance(500)
    h.configure({}, 2)
    h.advance(500)
    h.ack()
    expect(h.last()).toMatchObject({ runId: 2, playing: false })
    expect(h.last().agents[0]?.stepInEpisode).toBe(0)
  })
})
