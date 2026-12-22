import { CircleHelp, FolderOpen, Link, Moon, Sun } from 'lucide-react'
import { copyLink } from '../state/actions.ts'
import { toggleTheme, useTheme } from '../state/theme.ts'

interface HeaderProps {
  onOpenSaves: () => void
  onOpenHelp: () => void
}

export function Header({ onOpenSaves, onOpenHelp }: HeaderProps) {
  const theme = useTheme()
  const otherTheme = theme === 'dark' ? 'light' : 'dark'

  return (
    <header className="flex h-14 items-center gap-2 border-b border-line bg-panel px-5">
      <h1 className="mr-auto truncate text-base font-semibold tracking-tight">RLAI Playground</h1>
      <button type="button" className="button" onClick={onOpenSaves}>
        <FolderOpen size={16} aria-hidden="true" />
        <span className="max-sm:sr-only">Saves</span>
      </button>
      <button type="button" className="button" onClick={() => void copyLink()}>
        <Link size={16} aria-hidden="true" />
        <span className="max-sm:sr-only">Copy link</span>
      </button>
      <button
        type="button"
        className="button button-icon"
        aria-label={`Use ${otherTheme} theme`}
        title={`Use ${otherTheme} theme`}
        onClick={toggleTheme}
      >
        {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
      </button>
      <button type="button" className="button button-icon" aria-label="Help" title="Help" onClick={onOpenHelp}>
        <CircleHelp size={16} aria-hidden="true" />
      </button>
    </header>
  )
}
