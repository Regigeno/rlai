import { Dices } from 'lucide-react'
import { LIMITS } from '../config/schema.ts'
import { AGENT_KINDS, type AgentConfig, type AgentKind } from '../rl/types.ts'
import { updateAgent, updateConfig } from '../state/actions.ts'
import { usePlayground } from '../state/store.ts'
import { AgentBadge } from './AgentBadge.tsx'
import { AGENT_INFO } from './agentInfo.ts'
import { NumberField } from './NumberField.tsx'

type SliderKey = Exclude<keyof AgentConfig, 'kind'>

const SLIDERS: { key: SliderKey; label: string; hint: string; min: number; max: number; step: number }[] = [
  { key: 'alpha', label: 'Learning rate α', hint: 'How far each update moves a value', min: 0.01, max: 1, step: 0.01 },
  { key: 'gamma', label: 'Discount γ', hint: 'How much later rewards count', min: 0, max: 1, step: 0.01 },
  { key: 'epsilon', label: 'Exploration ε', hint: 'How often the agent acts at random', min: 0, max: 1, step: 0.01 },
  {
    key: 'epsilonDecay',
    label: 'ε decay',
    hint: 'ε is multiplied by this after each episode',
    ...LIMITS.epsilonDecay,
    step: 0.001,
  },
]

function AgentSettings({ index }: { index: 0 | 1 }) {
  const agent = usePlayground((state) => state.config.agents[index])
  const compare = usePlayground((state) => state.config.compare)
  const info = AGENT_INFO[agent.kind]
  const name = compare ? `Agent ${index === 0 ? 'A' : 'B'}` : 'Agent'

  return (
    <fieldset className="border-t border-line px-5 py-4">
      <legend className="sr-only">{name}</legend>
      <div className="flex items-center gap-3">
        {compare && <AgentBadge index={index} />}
        <select
          className="field min-w-0 flex-1 font-medium"
          aria-label={`${name} algorithm`}
          value={agent.kind}
          onChange={(event) => updateAgent(index, { kind: event.target.value as AgentKind })}
        >
          {AGENT_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {AGENT_INFO[kind].name}
            </option>
          ))}
        </select>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted">
        {info.summary} Moves toward <span className="whitespace-nowrap text-ink">{info.target}</span>.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
        {SLIDERS.map(({ key, label, hint, min, max, step }) => (
          <label key={key} className="block text-xs text-muted" title={hint}>
            <span className="flex justify-between">
              {label}
              <span className="text-ink">{agent[key].toFixed(key === 'epsilonDecay' ? 3 : 2)}</span>
            </span>
            <input
              className="mt-1 block w-full"
              type="range"
              aria-label={`${name} ${label}`}
              min={min}
              max={max}
              step={step}
              value={agent[key]}
              onChange={(event) => updateAgent(index, { [key]: event.target.valueAsNumber })}
            />
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function ControlPanel() {
  const { compare, seed, episodes, maxSteps } = usePlayground((state) => state.config)

  return (
    <>
      <div className="flex items-center justify-between px-5 py-3.5">
        <h2 className="text-sm font-semibold">Agents</h2>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4"
            checked={compare}
            onChange={(event) => updateConfig({ compare: event.target.checked })}
          />
          Compare two
        </label>
      </div>
      <AgentSettings index={0} />
      {compare && <AgentSettings index={1} />}

      <section className="border-t border-line px-5 py-4" aria-labelledby="run-heading">
        <h2 id="run-heading" className="text-sm font-semibold">
          Run
        </h2>
        <div className="mt-3 flex items-end gap-2">
          <NumberField
            label="Seed"
            value={seed}
            {...LIMITS.seed}
            integer
            onChange={(value) => updateConfig({ seed: value })}
          />
          <button
            type="button"
            className="button button-icon"
            aria-label="Random seed"
            title="Random seed"
            onClick={() => updateConfig({ seed: Math.floor(Math.random() * 100_000) })}
          >
            <Dices size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="mt-3 flex gap-3">
          <NumberField
            label="Episodes"
            value={episodes}
            {...LIMITS.episodes}
            integer
            onChange={(value) => updateConfig({ episodes: value })}
          />
          <NumberField
            label="Step limit"
            value={maxSteps}
            {...LIMITS.maxSteps}
            integer
            onChange={(value) => updateConfig({ maxSteps: value })}
          />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Changing any setting starts the run again. The same settings and seed always give the same result.
        </p>
      </section>
    </>
  )
}
