import { toHash } from '../config/share.ts'
import type { Snapshot } from '../worker/protocol.ts'
import { connect, loadFromHash, loadSaves, notify, receive } from './actions.ts'
import { usePlayground } from './store.ts'

/** Browsers limit how often a page may rewrite its URL, and a slider drag can change it many times. */
const URL_DELAY_MS = 300

/** Connects the store to the browser: the training worker, the address bar and local storage. */
export function startPlayground(): void {
  const worker = new Worker(new URL('../worker/training.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = (event: MessageEvent<Snapshot>) => {
    receive(event.data)
    requestAnimationFrame(() => worker.postMessage({ type: 'ack' }))
  }
  worker.onerror = () => {
    usePlayground.setState({ playing: false })
    notify('Training stopped unexpectedly. Reload the page to continue.', { tone: 'error' })
  }

  loadSaves()
  loadFromHash(location.hash)
  connect((command) => worker.postMessage(command))

  window.addEventListener('hashchange', () => loadFromHash(location.hash))

  let timer: ReturnType<typeof setTimeout> | undefined
  usePlayground.subscribe((state, previous) => {
    if (state.config === previous.config) return
    clearTimeout(timer)
    timer = setTimeout(() => history.replaceState(null, '', toHash(usePlayground.getState().config)), URL_DELAY_MS)
  })
}
