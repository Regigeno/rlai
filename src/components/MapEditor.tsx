import { Undo2 } from 'lucide-react'
import { useRef } from 'react'
import { resizeMap, type Brush } from '../config/mapEdit.ts'
import { LIMITS } from '../config/schema.ts'
import type { GridMap, HazardMode } from '../rl/types.ts'
import { editMap, paint, undoMapEdit } from '../state/actions.ts'
import { usePlayground } from '../state/store.ts'
import { GridView } from './GridView.tsx'
import { NumberField } from './NumberField.tsx'

const BRUSHES: { brush: Brush; label: string; swatch: string }[] = [
  { brush: 'wall', label: 'Wall', swatch: 'var(--cell-wall)' },
  { brush: 'floor', label: 'Floor', swatch: 'var(--cell-empty)' },
  { brush: 'hazard', label: 'Hazard', swatch: 'var(--cell-hazard)' },
  { brush: 'goal', label: 'Goal', swatch: 'var(--cell-goal)' },
  { brush: 'start', label: 'Start', swatch: 'var(--ink)' },
  { brush: 'reward', label: 'Reward', swatch: 'var(--agent-b)' },
]

function BrushPicker() {
  const brush = usePlayground((state) => state.brush)
  const brushReward = usePlayground((state) => state.brushReward)
  const canUndo = usePlayground((state) => state.mapHistory.length > 0)

  return (
    <div className="flex flex-wrap items-end gap-2">
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Brush</legend>
        {BRUSHES.map((option) => (
          <label
            key={option.brush}
            className="button cursor-pointer has-checked:border-ink has-checked:bg-ink has-checked:text-panel has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-agent-a"
          >
            <input
              type="radio"
              name="brush"
              className="sr-only"
              checked={brush === option.brush}
              onChange={() => usePlayground.setState({ brush: option.brush })}
            />
            <span
              className="size-3 rounded-sm border border-line"
              style={{ backgroundColor: option.swatch }}
              aria-hidden="true"
            />
            {option.label}
          </label>
        ))}
      </fieldset>
      {brush === 'reward' && (
        <div className="w-28">
          <NumberField
            label="Reward to paint"
            value={brushReward}
            {...LIMITS.reward}
            live
            onChange={(value) => usePlayground.setState({ brushReward: value })}
          />
        </div>
      )}
      <button type="button" className="button ml-auto" onClick={undoMapEdit} disabled={!canUndo}>
        <Undo2 size={16} aria-hidden="true" />
        Undo
      </button>
    </div>
  )
}

function MapSettings({ map }: { map: GridMap }) {
  const rows = map.rows.length
  const cols = map.wind.length
  const change = (update: Partial<GridMap>) => editMap({ ...map, ...update })

  return (
    <div className="grid gap-4 border-t border-line pt-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <NumberField label="Rows" value={rows} {...LIMITS.size} integer onChange={(n) => editMap(resizeMap(map, n, cols))} />
        <NumberField
          label="Columns"
          value={cols}
          {...LIMITS.size}
          integer
          onChange={(n) => editMap(resizeMap(map, rows, n))}
        />
        <label className="flex flex-col gap-1 text-xs text-muted">
          Touching a hazard
          <select
            className="field"
            value={map.hazardMode}
            onChange={(event) => change({ hazardMode: event.target.value as HazardMode })}
          >
            <option value="restart">returns to the start</option>
            <option value="end">ends the episode</option>
          </select>
        </label>
        <NumberField
          label="Reward for each step"
          value={map.stepReward}
          {...LIMITS.reward}
          onChange={(stepReward) => change({ stepReward })}
        />
        <NumberField
          label="Reward at a goal"
          value={map.goalReward}
          {...LIMITS.reward}
          onChange={(goalReward) => change({ goalReward })}
        />
        <NumberField
          label="Reward at a hazard"
          value={map.hazardReward}
          {...LIMITS.reward}
          onChange={(hazardReward) => change({ hazardReward })}
        />
      </div>
      <fieldset>
        <legend className="text-xs text-muted">Upward wind by column, 0 to 3. Press to change.</legend>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {map.wind.map((strength, col) => (
            <button
              key={col}
              type="button"
              aria-label={`Wind in column ${col + 1}: ${strength}`}
              className={`h-8 min-w-8 rounded-sm border border-line text-xs ${strength > 0 ? 'bg-ink font-semibold text-panel' : 'bg-panel text-muted'}`}
              onClick={() => change({ wind: map.wind.map((w, i) => (i === col ? (w + 1) % (LIMITS.wind.max + 1) : w)) })}
            >
              {strength > 0 ? `↑${strength}` : '0'}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  )
}

export function MapEditor() {
  const map = usePlayground((state) => state.config.map)
  const selected = usePlayground((state) => state.selected)
  const strokeRecorded = useRef(false)

  return (
    <>
      <BrushPicker />
      <GridView
        map={map}
        label="Map editor. Move with the arrow keys and paint with Space or Enter."
        selected={selected}
        onSelect={(cell) => usePlayground.setState({ selected: cell })}
        onPaint={(index, continuesStroke) => {
          const continues = continuesStroke && strokeRecorded.current
          const changed = paint(index, continues)
          strokeRecorded.current = continues || changed
        }}
        className="max-h-[60dvh] min-h-52 w-full"
      />
      <MapSettings map={map} />
    </>
  )
}
