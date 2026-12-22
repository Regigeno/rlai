import { lazy, Suspense, useCallback, useState } from 'react'
import { CompareView } from './components/CompareView.tsx'
import { ControlPanel } from './components/ControlPanel.tsx'
import { Header } from './components/Header.tsx'
import { HelpDialog } from './components/HelpDialog.tsx'
import { MapBar } from './components/MapBar.tsx'
import { MapEditor } from './components/MapEditor.tsx'
import { QInspector } from './components/QInspector.tsx'
import { SavesDialog } from './components/SavesDialog.tsx'
import { useShortcuts } from './components/shortcuts.ts'
import { ToastMessage } from './components/ToastMessage.tsx'
import { Transport } from './components/Transport.tsx'
import { usePlayground } from './state/store.ts'

/** The chart library is most of the app's JavaScript, and nothing needs it until a run has started. */
const LearningChart = lazy(() => import('./components/LearningChart.tsx'))

export function App() {
  const editing = usePlayground((state) => state.editing)
  const [dialog, setDialog] = useState<'help' | 'saves' | null>(null)
  const openHelp = useCallback(() => setDialog('help'), [])
  const closeDialog = useCallback(() => setDialog(null), [])
  useShortcuts(openHelp)

  return (
    <div className="desk:flex desk:h-dvh desk:flex-col">
      <Header onOpenSaves={() => setDialog('saves')} onOpenHelp={openHelp} />
      <div className="desk:grid desk:min-h-0 desk:flex-1 desk:grid-cols-[19rem_minmax(0,1fr)_22rem] desk:grid-rows-[minmax(0,1fr)]">
        <main className="flex min-w-0 flex-col gap-4 p-5 desk:col-start-2 desk:row-start-1 desk:overflow-y-auto">
          <MapBar />
          {editing ? (
            <MapEditor />
          ) : (
            <>
              <Transport />
              <CompareView />
            </>
          )}
        </main>
        <aside
          aria-label="Results"
          className="divide-y divide-line border-line bg-panel max-desk:border-y desk:col-start-3 desk:row-start-1 desk:overflow-y-auto desk:border-l"
        >
          <Suspense fallback={<div className="h-[31rem]" />}>
            <LearningChart title="Return per episode" metric="return" />
            <LearningChart title="Steps per episode" metric="steps" />
          </Suspense>
          <QInspector />
        </aside>
        <aside
          aria-label="Settings"
          className="border-line bg-panel desk:col-start-1 desk:row-start-1 desk:overflow-y-auto desk:border-r"
        >
          <ControlPanel />
        </aside>
      </div>
      <ToastMessage />
      {dialog === 'help' && <HelpDialog onClose={closeDialog} />}
      {dialog === 'saves' && <SavesDialog onClose={closeDialog} />}
    </div>
  )
}
