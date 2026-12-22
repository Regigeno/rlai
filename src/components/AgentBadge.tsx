import { AGENT_STYLES } from './agentInfo.ts'

export function AgentBadge({ index }: { index: number }) {
  const style = AGENT_STYLES[index] ?? AGENT_STYLES[0]
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold" style={{ color: style.color }}>
      <svg width="18" height="4" aria-hidden="true">
        <line x1="0" x2="18" y1="2" y2="2" stroke="currentColor" strokeWidth="3" strokeDasharray={style.dash} />
      </svg>
      {style.letter}
    </span>
  )
}
