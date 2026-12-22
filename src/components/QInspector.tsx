import { formatNumber } from '../lib/format.ts'
import { ACTIONS } from '../rl/envs/grid.ts'
import { actionValues, greedyActions, isLearned } from '../rl/policy.ts'
import { CELL } from '../rl/types.ts'
import { usePlayground } from '../state/store.ts'
import { AgentBadge } from './AgentBadge.tsx'
import { AGENT_INFO } from './agentInfo.ts'

const PLACES = ['col-start-2 row-start-1', 'col-start-3 row-start-2', 'col-start-2 row-start-3', 'col-start-1 row-start-2']

const NO_CHOICE: Record<string, string> = {
  [CELL.wall]: 'Nothing to learn here: agents cannot enter a wall.',
  [CELL.goal]: 'Nothing to learn here: the episode ends at a goal.',
  [CELL.hazard]: 'Nothing to learn here: agents never act from a hazard.',
}

export function QInspector() {
  const { map, agents: configs, compare } = usePlayground((state) => state.config)
  const agents = usePlayground((state) => state.agents)
  const selected = usePlayground((state) => state.selected)
  const cols = map.rows[0]?.length ?? 1
  const row = Math.floor(selected / cols)
  const col = selected % cols
  const reason = NO_CHOICE[map.rows[row]?.[col] ?? '']

  return (
    <section className="px-5 py-4" aria-labelledby="inspector-heading">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="inspector-heading" className="text-sm font-semibold">
          Action values
        </h2>
        <span className="text-xs text-muted">
          Row {row + 1}, column {col + 1}
        </span>
      </div>
      {reason ? (
        <p className="mt-2 text-sm text-muted">{reason}</p>
      ) : (
        <div className="mt-3 flex gap-4">
          {agents.map(({ q }, index) => {
            const best = isLearned(q, selected) ? greedyActions(q, selected) : []
            const kind = configs[index]?.kind
            return (
              <dl key={index} className="grid flex-1 grid-cols-3 grid-rows-3 items-center gap-1 text-center text-xs">
                {actionValues(q, selected).map((value, action) => (
                  <div
                    key={action}
                    className={`rounded-sm py-1 ${PLACES[action]} ${best.includes(action) ? 'bg-ink font-semibold text-panel' : 'bg-control'}`}
                  >
                    <dt className="sr-only">
                      {kind && AGENT_INFO[kind].name} {ACTIONS[action]?.name}
                    </dt>
                    <dd>{formatNumber(value)}</dd>
                  </div>
                ))}
                {compare && (
                  <div className="col-start-2 row-start-2" aria-hidden="true">
                    <AgentBadge index={index} />
                  </div>
                )}
              </dl>
            )
          })}
        </div>
      )}
      <p className="mt-3 text-xs text-muted">Select a cell on the map to see what each direction is worth there.</p>
    </section>
  )
}
