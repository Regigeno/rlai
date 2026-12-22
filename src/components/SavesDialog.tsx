import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { deleteSave, loadConfig, notify, saveAs } from '../state/actions.ts'
import { usePlayground } from '../state/store.ts'
import { AGENT_INFO } from './agentInfo.ts'
import { Dialog } from './Dialog.tsx'

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export function SavesDialog({ onClose }: { onClose: () => void }) {
  const saves = usePlayground((state) => state.saves)
  const [name, setName] = useState('')
  const trimmed = name.trim()
  const replaces = saves.some((save) => save.name === trimmed)

  return (
    <Dialog title="Saved setups" onClose={onClose}>
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (!trimmed) return
          saveAs(trimmed)
          setName('')
        }}
      >
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-muted">
          Name for the current setup
          <input className="field" value={name} maxLength={60} onChange={(event) => setName(event.target.value)} />
        </label>
        <button type="submit" className="button button-primary" disabled={!trimmed}>
          {replaces ? 'Replace' : 'Save'}
        </button>
      </form>

      {saves.length === 0 ? (
        <p className="mt-5 text-sm text-muted">Nothing saved yet. Saves stay in this browser; use a link to share.</p>
      ) : (
        <ul className="mt-5 max-h-80 divide-y divide-line overflow-y-auto border-y border-line">
          {saves.map((save) => {
            const agents = save.config.agents.slice(0, save.config.compare ? 2 : 1)
            return (
              <li key={save.name} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{save.name}</div>
                  <div className="text-xs text-muted">
                    {agents.map((agent) => AGENT_INFO[agent.kind].name).join(' and ')}, {dateFormat.format(save.savedAt)}
                  </div>
                </div>
                <button
                  type="button"
                  className="button"
                  aria-label={`Load ${save.name}`}
                  onClick={() => {
                    loadConfig(save.config)
                    notify(`Loaded “${save.name}”`)
                    onClose()
                  }}
                >
                  Load
                </button>
                <button
                  type="button"
                  className="button button-icon"
                  aria-label={`Delete ${save.name}`}
                  onClick={() => {
                    deleteSave(save.name)
                    // The undo message sits on the page behind this dialog.
                    onClose()
                  }}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Dialog>
  )
}
