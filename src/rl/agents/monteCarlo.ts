import type { Transition } from '../types.ts'
import { TabularAgent } from './base.ts'

interface Visit {
  state: number
  action: number
  reward: number
}

/**
 * First-visit Monte Carlo control with a constant step size, so the learning-rate slider means the
 * same thing for every agent. An episode cut off by the step cap learns from the return so far.
 */
export class MonteCarloAgent extends TabularAgent {
  private episode: Visit[] = []

  observe({ state, action, reward }: Transition): void {
    this.episode.push({ state, action, reward })
  }

  override endEpisode(): void {
    const firstVisit = new Map<number, number>()
    this.episode.forEach(({ state, action }, index) => {
      const key = state * this.actionCount + action
      if (!firstVisit.has(key)) firstVisit.set(key, index)
    })

    let discountedReturn = 0
    for (let index = this.episode.length - 1; index >= 0; index--) {
      const visit = this.episode[index]
      if (!visit) continue
      discountedReturn = visit.reward + this.gamma * discountedReturn
      if (firstVisit.get(visit.state * this.actionCount + visit.action) === index) {
        this.moveToward(visit.state, visit.action, discountedReturn)
      }
    }

    this.episode = []
    super.endEpisode()
  }
}
