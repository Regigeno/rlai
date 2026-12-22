import type { Transition } from '../types.ts'
import { TabularAgent } from './base.ts'

/** Learns from the best next action, whatever the agent actually does next. */
export class QLearningAgent extends TabularAgent {
  observe({ state, action, reward, next, done }: Transition): void {
    this.moveToward(state, action, reward + (done ? 0 : this.gamma * this.maxQ(next)))
  }
}

/** Learns from the next action it will really take, exploration included. */
export class SarsaAgent extends TabularAgent {
  override readonly needsNextAction = true

  observe({ state, action, reward, next, nextAction, done }: Transition): void {
    if (!done && nextAction === null) throw new Error('SARSA needs the next action')
    const future = done || nextAction === null ? 0 : this.gamma * this.qAt(next, nextAction)
    this.moveToward(state, action, reward + future)
  }
}

/** Learns from the average over next actions, weighted by how likely the policy is to take each. */
export class ExpectedSarsaAgent extends TabularAgent {
  observe({ state, action, reward, next, done }: Transition): void {
    this.moveToward(state, action, reward + (done ? 0 : this.gamma * this.expectedQ(next)))
  }

  private expectedQ(state: number): number {
    let sum = 0
    for (let action = 0; action < this.actionCount; action++) sum += this.qAt(state, action)
    // Ties share the greedy probability equally, so the greedy part is always the maximum.
    return this.epsilon * (sum / this.actionCount) + (1 - this.epsilon) * this.maxQ(state)
  }
}
