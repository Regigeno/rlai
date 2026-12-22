import { useMemo } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts'
import { formatNumber } from '../lib/format.ts'
import { chartRows, niceTicks, robustDomain, type ChartRow } from '../lib/series.ts'
import { useThrottled } from '../lib/useThrottled.ts'
import type { EpisodeResult } from '../rl/runner.ts'
import { usePlayground } from '../state/store.ts'
import { AGENT_STYLES } from './agentInfo.ts'

const WINDOW = 20
const MAX_ROWS = 600
const REDRAW_MS = 150

function ChartTooltip({ active, payload }: TooltipContentProps) {
  const row = payload?.[0]?.payload as ChartRow | undefined
  if (!active || !row) return null
  return (
    <div className="rounded-md border border-line bg-panel px-2.5 py-1.5 text-xs">
      <div className="text-muted">Episode {row.episode}</div>
      {row.average.map((average, index) => {
        const raw = row.raw[index]
        if (average === null || raw === null || raw === undefined) return null
        return (
          <div key={index} style={{ color: AGENT_STYLES[index]?.color }}>
            {row.average.length > 1 && `${AGENT_STYLES[index]?.letter} `}
            {formatNumber(raw)}, average {formatNumber(average)}
          </div>
        )
      })}
    </div>
  )
}

interface LearningChartProps {
  title: string
  metric: keyof EpisodeResult
}

export default function LearningChart({ title, metric }: LearningChartProps) {
  const agents = useThrottled(
    usePlayground((state) => state.agents),
    REDRAW_MS,
  )
  const rows = useMemo(
    () =>
      chartRows(
        agents.map((agent) => agent.results),
        metric,
        WINDOW,
        MAX_ROWS,
      ),
    [agents, metric],
  )
  const domain = useMemo(
    () => robustDomain(rows.flatMap((row) => row.raw.filter((value) => value !== null))),
    [rows],
  )
  const indexes = agents.map((_, index) => index)

  return (
    <figure className="px-5 py-4">
      <figcaption className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        <span className="text-xs text-muted">
          {domain.clipped ? 'extremes run off the axis' : `bold line: ${WINDOW}-episode average`}
        </span>
      </figcaption>
      <div className="mt-2 h-44">
        {rows.length === 0 ? (
          <p className="flex h-full items-center justify-center rounded-md border border-dashed border-line px-6 text-center text-sm text-muted">
            Press Play. One point appears here after each episode.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows} margin={{ top: 6, right: 4, bottom: 0, left: 0 }} title={title}>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis
                dataKey="episode"
                type="number"
                domain={[1, 'dataMax']}
                ticks={niceTicks(1, rows.at(-1)?.episode ?? 1).filter(Number.isInteger)}
                tick={{ fill: 'var(--muted)', fontSize: 11 }}
                stroke="var(--line)"
              />
              <YAxis
                width={42}
                domain={[domain.min, domain.max]}
                allowDataOverflow
                ticks={niceTicks(domain.min, domain.max)}
                tickFormatter={(tick: number) => String(tick).replace('-', '−')}
                tick={{ fill: 'var(--muted)', fontSize: 11 }}
                stroke="var(--line)"
              />
              <Tooltip content={ChartTooltip} isAnimationActive={false} />
              {indexes.map((index) => (
                <Line
                  key={`raw-${index}`}
                  dataKey={(row: ChartRow) => row.raw[index]}
                  stroke={AGENT_STYLES[index]?.color}
                  strokeOpacity={0.3}
                  strokeWidth={1}
                  dot={rows.length === 1}
                  activeDot={false}
                  isAnimationActive={false}
                />
              ))}
              {indexes.map((index) => (
                <Line
                  key={`average-${index}`}
                  dataKey={(row: ChartRow) => row.average[index]}
                  stroke={AGENT_STYLES[index]?.color}
                  strokeDasharray={AGENT_STYLES[index]?.dash}
                  strokeWidth={2.25}
                  dot={false}
                  activeDot={{ r: 3 }}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </figure>
  )
}
