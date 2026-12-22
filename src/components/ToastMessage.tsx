import { X } from 'lucide-react'
import { useEffect } from 'react'
import { dismissToast } from '../state/actions.ts'
import { usePlayground } from '../state/store.ts'

const VISIBLE_MS = 6000

export function ToastMessage() {
  const toast = usePlayground((state) => state.toast)

  useEffect(() => {
    // Errors stay until dismissed, because they explain why something did not happen.
    if (!toast || toast.tone === 'error') return
    const timer = setTimeout(dismissToast, VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-10 flex justify-center">
      {toast && (
        <div
          className={`pointer-events-auto flex items-center gap-3 rounded-md py-2 pr-2 pl-4 text-sm shadow-lg ${toast.tone === 'error' ? 'border border-danger bg-panel text-danger' : 'bg-ink text-panel'}`}
        >
          {toast.message}
          {toast.action && (
            <button
              type="button"
              className="rounded-sm px-2 py-1 font-semibold underline underline-offset-2"
              onClick={() => {
                dismissToast()
                toast.action?.run()
              }}
            >
              {toast.action.label}
            </button>
          )}
          <button type="button" className="rounded-sm p-1.5" aria-label="Dismiss message" onClick={dismissToast}>
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
