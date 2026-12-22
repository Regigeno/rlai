import { Pause, Play, RotateCcw, SkipForward, StepForward } from 'lucide-react'
import { reset, runEpisode, setSpeed, step, togglePlay } from '../state/actions.ts'
import { SPEEDS, usePlayground } from '../state/store.ts'

export function Transport() {
  const playing = usePlayground((state) => state.playing)
  const finished = usePlayground((state) => state.agents.every((agent) => agent.finished))
  const speed = usePlayground((state) => state.speed)
  const speedLabel = SPEEDS[speed]?.label ?? ''

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Playback">
      <button type="button" className="button button-primary min-w-28" onClick={togglePlay}>
        {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
        {playing ? 'Pause' : finished ? 'Run again' : 'Play'}
      </button>
      <button type="button" className="button" onClick={step} disabled={finished}>
        <StepForward size={16} aria-hidden="true" />
        Step
      </button>
      <button type="button" className="button" onClick={runEpisode} disabled={finished}>
        <SkipForward size={16} aria-hidden="true" />
        Episode
      </button>
      <button type="button" className="button" onClick={reset}>
        <RotateCcw size={16} aria-hidden="true" />
        Reset
      </button>
      <label className="ml-auto flex items-center gap-3 text-sm text-muted">
        Speed
        <input
          type="range"
          className="w-28"
          min={0}
          max={SPEEDS.length - 1}
          step={1}
          value={speed}
          aria-valuetext={speedLabel}
          onChange={(event) => setSpeed(event.target.valueAsNumber)}
        />
        <span className="w-24 text-ink">{speedLabel}</span>
      </label>
    </div>
  )
}
