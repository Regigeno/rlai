import { useSyncExternalStore } from 'react'

type Theme = 'light' | 'dark'

const KEY = 'rlai.theme'
const system = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()

function savedTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === 'light' || saved === 'dark' ? saved : null
  } catch {
    return null
  }
}

let override = savedTheme()

function currentTheme(): Theme {
  return override ?? (system.matches ? 'dark' : 'light')
}

/** Call before the first render, so a saved theme never flashes the other one. */
export function applyTheme(): void {
  document.documentElement.dataset.theme = currentTheme()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function changed(): void {
  applyTheme()
  for (const listener of listeners) listener()
}

system.addEventListener('change', changed)

export function toggleTheme(): void {
  override = currentTheme() === 'dark' ? 'light' : 'dark'
  try {
    localStorage.setItem(KEY, override)
  } catch {
    // The choice still applies until the page is closed.
  }
  changed()
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, currentTheme)
}
