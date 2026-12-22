import { useState } from 'react'

interface NumberFieldProps {
  label: string
  value: number
  min: number
  max: number
  integer?: boolean
  /** Also reports valid values while typing. Use it when a change does not restart the run. */
  live?: boolean
  onChange: (value: number) => void
}

/** Commits on blur or Enter, so half-typed values never restart a run. Out-of-range values are clamped. */
export function NumberField({ label, value, min, max, integer = false, live = false, onChange }: NumberFieldProps) {
  const [draft, setDraft] = useState<string | null>(null)

  const report = (text: string) => {
    const parsed = Number(text)
    if (text.trim() === '' || !Number.isFinite(parsed)) return
    const next = Math.min(max, Math.max(min, integer ? Math.round(parsed) : parsed))
    if (next !== value) onChange(next)
  }

  const commit = () => {
    if (draft === null) return
    setDraft(null)
    report(draft)
  }

  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-muted">
      {label}
      <input
        className="field w-full"
        type="number"
        inputMode={integer ? 'numeric' : 'decimal'}
        step={integer ? 1 : 'any'}
        min={min}
        max={max}
        value={draft ?? value}
        onChange={(event) => {
          setDraft(event.target.value)
          if (live) report(event.target.value)
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit()
        }}
      />
    </label>
  )
}
