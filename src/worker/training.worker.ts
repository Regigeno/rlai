import { TrainingController } from './controller.ts'
import type { WorkerCommand } from './protocol.ts'

const scope = self as unknown as DedicatedWorkerGlobalScope

const controller = new TrainingController({
  post: (snapshot) => {
    scope.postMessage(
      snapshot,
      snapshot.agents.map(({ q }) => q.buffer as ArrayBuffer),
    )
  },
  now: () => performance.now(),
  schedule: (callback, delayMs) => void setTimeout(callback, delayMs),
})

scope.onmessage = (event: MessageEvent<WorkerCommand>) => {
  controller.handle(event.data)
}
