import { Check, Pencil } from 'lucide-react'
import { useMemo } from 'react'
import { applyPreset } from '../config/schema.ts'
import { GridEnvironment, shortestPathLength } from '../rl/envs/grid.ts'
import { PRESETS } from '../rl/envs/presets.ts'
import type { GridMap } from '../rl/types.ts'
import { loadConfig, toggleEditing } from '../state/actions.ts'
import { usePlayground } from '../state/store.ts'

const CUSTOM = 'custom'

function matchingPreset(map: GridMap) {
  const text = JSON.stringify(map)
  return PRESETS.find((preset) => JSON.stringify(preset.map) === text)
}

export function MapBar() {
  const config = usePlayground((state) => state.config)
  const editing = usePlayground((state) => state.editing)
  const preset = useMemo(() => matchingPreset(config.map), [config.map])
  const reachable = useMemo(() => shortestPathLength(new GridEnvironment(config.map)) !== null, [config.map])

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <select
          className="field bg-panel font-medium"
          aria-label="Map"
          value={preset?.id ?? CUSTOM}
          onChange={(event) => {
            const next = PRESETS.find((option) => option.id === event.target.value)
            if (next) loadConfig(applyPreset(config, next))
          }}
        >
          {PRESETS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
          {!preset && <option value={CUSTOM}>Custom map</option>}
        </select>
        <p className="min-w-52 flex-1 text-sm text-muted">
          {editing
            ? 'Drag on the map to paint. Training starts over when you are done.'
            : (preset?.description ?? 'Your own map. It is part of the link when you share.')}
        </p>
        <button type="button" className={`button ${editing ? 'button-primary' : ''}`} onClick={toggleEditing}>
          {editing ? <Check size={16} aria-hidden="true" /> : <Pencil size={16} aria-hidden="true" />}
          {editing ? 'Done editing' : 'Edit map'}
        </button>
      </div>
      {!reachable && (
        <p role="status" className="rounded-md border border-danger px-3 py-2 text-sm text-danger">
          No goal can be reached here without touching a hazard, so episodes may run to the step limit.
        </p>
      )}
    </>
  )
}
