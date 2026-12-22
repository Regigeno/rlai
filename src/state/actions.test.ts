import { beforeEach, describe, expect, it } from 'vitest'
import type { Snapshot, WorkerCommand } from '../worker/protocol.ts'
import * as actions from './actions.ts'
import { initialState, usePlayground } from './store.ts'

let sent: WorkerCommand[] = []
const get = usePlayground.getState
const types = () => sent.map((command) => command.type)

function currentRunId(): number {
  const last = sent.findLast((command) => command.type === 'configure')
  return last?.type === 'configure' ? last.runId : -1
}

function snapshot(change: Partial<Snapshot> = {}, results = 1): Snapshot {
  return {
    type: 'snapshot',
    runId: currentRunId(),
    playing: false,
    agents: get().agents.map((agent) => ({
      ...agent,
      newResults: Array.from({ length: results }, () => ({ return: -13, steps: 13 })),
    })),
    ...change,
  }
}

beforeEach(() => {
  usePlayground.setState(initialState(), true)
  actions.connect((command) => sent.push(command))
  const runId = currentRunId()
  sent = [{ type: 'configure', runId, config: get().config }]
})

describe('runs', () => {
  it('collects results across snapshots and ignores ones from an old run', () => {
    actions.receive(snapshot())
    actions.receive(snapshot())
    actions.receive(snapshot({ runId: -5 }))
    expect(get().agents[0]?.results).toHaveLength(2)
  })

  it('restarts on a settings change, and keeps playing if it was playing', () => {
    actions.play()
    actions.receive(snapshot({ playing: true }))
    actions.updateAgent(1, { alpha: 0.2 })
    expect(get().config.agents.map((agent) => agent.alpha)).toEqual([0.5, 0.2])
    expect(get().agents[0]?.results).toEqual([])
    expect(types().slice(-2)).toEqual(['configure', 'play'])
  })

  it('starts over when playing a finished run', () => {
    const done = snapshot()
    actions.receive({ ...done, agents: done.agents.map((agent) => ({ ...agent, finished: true })) })
    actions.togglePlay()
    expect(types().slice(-2)).toEqual(['configure', 'play'])
  })
})

describe('map editing', () => {
  beforeEach(() => actions.toggleEditing())

  it('does not train while editing', () => {
    sent = []
    actions.play()
    actions.step()
    actions.runEpisode()
    actions.reset()
    expect(sent).toEqual([])
  })

  it('undoes a whole drag at once', () => {
    const before = get().config.map
    expect(actions.paint(0, false)).toBe(true)
    actions.paint(1, true)
    expect(get().config.map.rows[0]).toBe('##..........')
    actions.undoMapEdit()
    expect(get().config.map).toEqual(before)
    expect(get().mapHistory).toEqual([])
  })

  it('does not record strokes that change nothing', () => {
    expect(actions.paint(36, false)).toBe(false)
    expect(get().mapHistory).toEqual([])
  })
})
