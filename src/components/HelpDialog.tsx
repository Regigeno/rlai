import { SHORTCUTS } from './shortcuts.ts'
import { Dialog } from './Dialog.tsx'

export function HelpDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="How to read the playground" onClose={onClose}>
      <div className="space-y-3 text-sm leading-relaxed text-muted">
        <p>
          The agent starts at <b className="text-ink">S</b> knowing nothing and tries to reach the flag. After each move it
          updates what every direction is worth from the cell it left.
        </p>
        <p>
          Yellow cells are worth more than blue ones. Small arrows show the best known direction. A thick line appears
          once those arrows lead all the way from the start to a goal.
        </p>
        <p>
          On Cliff Walking, compare the two routes. Q-learning tends to hug the cliff because that is shortest for a perfect
          agent. SARSA counts its own random slips, so it usually keeps its distance and earns more while exploring.
        </p>
      </div>
      <h3 className="mt-5 text-sm font-semibold">Keyboard</h3>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        {SHORTCUTS.map(({ keys, description }) => (
          <div key={keys} className="contents">
            <dt>
              <kbd className="rounded-sm border border-line bg-control px-1.5 py-0.5 font-sans text-xs">{keys}</kbd>
            </dt>
            <dd className="text-muted">{description}</dd>
          </div>
        ))}
      </dl>
    </Dialog>
  )
}
