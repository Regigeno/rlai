import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import './index.css'
import { startPlayground } from './state/start.ts'
import { applyTheme } from './state/theme.ts'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

applyTheme()
startPlayground()

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
