import { useEffect } from 'react'
import { reset, runEpisode, step, toggleEditing, togglePlay, undoMapEdit } from '../state/actions.ts'
import { usePlayground } from '../state/store.ts'

export const SHORTCUTS = [
  { keys: 'Space', description: 'Play or pause' },
  { keys: 'S', description: 'Take one step' },
  { keys: 'E', description: 'Run one episode' },
  { keys: 'R', description: 'Reset the run' },
  { keys: 'M', description: 'Edit the map, or finish editing' },
  { keys: 'Ctrl Z', description: 'Undo a map edit' },
  { keys: 'Arrows', description: 'Move between cells on the map' },
  { keys: '?', description: 'Open this help' },
]

const TYPING = 'input:not([type="range"], [type="checkbox"], [type="radio"]), select, textarea, dialog'
/** These already respond to Space themselves. */
const PRESSABLE = 'button, [role="button"], input, summary'

export function useShortcuts(openHelp: () => void): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null
      if (event.defaultPrevented || target?.closest(TYPING) || document.querySelector('dialog[open]')) return

      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
        if (!usePlayground.getState().editing) return
        event.preventDefault()
        undoMapEdit()
        return
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return

      const actions: Record<string, () => void> = {
        s: step,
        e: runEpisode,
        r: reset,
        m: toggleEditing,
        '?': openHelp,
      }
      const action = event.key === ' ' && !target?.closest(PRESSABLE) ? togglePlay : actions[event.key.toLowerCase()]
      if (!action || (event.repeat && action !== step)) return
      event.preventDefault()
      action()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [openHelp])
}
