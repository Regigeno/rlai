import { useMemo } from 'react'
import { formatNumber } from '../lib/format.ts'
import { HEAT_GRADIENT } from '../lib/heat.ts'
import { mean } from '../lib/series.ts'
import { GridEnvironment, shortestPathLength } from '../rl/envs/grid.ts'
import { greedyPath, isLearned, stateValue } from '../rl/policy.ts'
import { CELL, type GridMap } from '../rl/types.ts'
import { SPEEDS, usePlayground, type AgentView } from '../state/store.ts'
import { AgentBadge } from './AgentBadge.tsx'
import { AGENT_INFO, AGENT_STYLES } from './agentInfo.ts'
import { cellCenter, GridView, type ValueRange } from './GridView.tsx'

const RECENT = 100
/** Above this speed the marker jumps between cells, because gliding would lag behind. */
const MAX_GLIDE_SPEED = 8

/** One scale for every agent on screen, so equal colours always mean equal values. */
function sharedRange(map: GridMap, agents: AgentView[]): ValueRange | null {
  const cells = map.rows.join('')
  let min = Infinity
  let max = -Infinity
  for (const { q } of agents) {
    for (let state = 0; state < cells.length; state++) {
      if (cells[state] === CELL.wall || !isLearned(q, state)) continue
      const value = stateValue(q, state)
      min = Math.min(min, value)
      max = Math.max(max, value)
    }
  }
  return min <= max ? { min, max } : null
}

interface AgentGridProps {
  index: number
  env: GridEnvironment
  shortest: number | null
  range: ValueRange | null
}

function AgentGrid({ index, env, shortest, range }: AgentGridProps) {
  const { map, agents: configs, compare, episodes } = usePlayground((state) => state.config)
  const view = usePlayground((state) => state.agents[index])
  const selected = usePlayground((state) => state.selected)
  const speed = usePlayground((state) => SPEEDS[state.speed]?.stepsPerSecond ?? 0)
  const showArrows = usePlayground((state) => state.showArrows)
  const showValues = usePlayground((state) => state.showValues)
  const kind = configs[index]?.kind
  if (!view || !kind) return null

  const style = AGENT_STYLES[index] ?? AGENT_STYLES[0]
  const { name } = AGENT_INFO[kind]
  // Map cells look the same in both themes, so what is drawn on them does too.
  const markerColor = index === 0 ? '#0b5fc0' : '#b03c08'
  const path = greedyPath(env, view.q)
  const recent = mean(view.results.slice(-RECENT).map((result) => result.return))
  const [x, y] = cellCenter(map, view.state)

  return (
    <section aria-label={compare ? `Agent ${style.letter}: ${name}` : name} className="flex min-h-0 min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
        <h3 className="flex items-center gap-2 font-semibold">
          {compare && <AgentBadge index={index} />}
          {name}
        </h3>
        <span className="text-muted">
          Episode{' '}
          <span className="text-ink" data-testid={`episode-${index}`}>
            {view.results.length}
          </span>{' '}
          of {episodes}
        </span>
        <span className="text-muted">
          ε <span className="text-ink">{view.epsilon.toFixed(3)}</span>
        </span>
      </div>
      <GridView
        map={map}
        label={`${name} map. Use the arrow keys to move between cells.`}
        q={view.q}
        range={range ?? undefined}
        selected={selected}
        onSelect={(cell) => usePlayground.setState({ selected: cell })}
        showArrows={showArrows}
        showValues={showValues}
        route={path ? { cells: path, color: markerColor } : undefined}
        className="min-h-0 w-full"
      >
        <circle
          r="9"
          fill={markerColor}
          stroke="#fff"
          strokeWidth="3"
          pointerEvents="none"
          className={speed <= MAX_GLIDE_SPEED ? 'agent-marker' : undefined}
          style={{ transform: `translate(${x}px, ${y}px)` }}
        />
      </GridView>
      <p className="text-sm text-muted">
        {path ? (
          <>
            Learned route: <span className="font-medium text-ink">{path.length - 1} steps</span>
            {shortest !== null && (path.length - 1 === shortest ? ', the shortest possible' : `, shortest is ${shortest}`)}
          </>
        ) : (
          `No complete route to the goal${view.finished ? '' : ' yet'}`
        )}
        {recent !== null && (
          <>
            {'. '}Average return over the last {Math.min(RECENT, view.results.length)}:{' '}
            <span className="font-medium text-ink">{formatNumber(recent)}</span>
          </>
        )}
      </p>
    </section>
  )
}

export function CompareView() {
  const map = usePlayground((state) => state.config.map)
  const agents = usePlayground((state) => state.agents)
  const showArrows = usePlayground((state) => state.showArrows)
  const showValues = usePlayground((state) => state.showValues)
  const { env, shortest } = useMemo(() => {
    const created = new GridEnvironment(map)
    return { env: created, shortest: shortestPathLength(created) }
  }, [map])
  const range = sharedRange(map, agents)
  const wide = env.colCount > env.rowCount * 1.3

  return (
    <>
      <div
        className={`grid gap-5 desk:min-h-0 desk:flex-1 ${agents.length > 1 ? (wide ? 'desk:grid-rows-2' : 'sm:grid-cols-2') : ''}`}
      >
        {agents.map((_, index) => (
          <AgentGrid key={index} index={index} env={env} shortest={shortest} range={range} />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
        <div className="flex items-center gap-2">
          State value
          <span className="text-ink">{range ? formatNumber(range.min) : 'low'}</span>
          <span className="h-2.5 w-28 rounded-sm" style={{ backgroundImage: HEAT_GRADIENT }} />
          <span className="text-ink">{range ? formatNumber(range.max) : 'high'}</span>
        </div>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={showArrows}
            onChange={(event) => usePlayground.setState({ showArrows: event.target.checked })}
          />
          Best actions
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={showValues}
            onChange={(event) => usePlayground.setState({ showValues: event.target.checked })}
          />
          Values in cells
        </label>
      </div>
    </>
  )
}
