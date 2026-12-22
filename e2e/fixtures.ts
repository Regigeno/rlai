import { test as base, expect, type Locator, type Page } from '@playwright/test'

/** Fails any test whose page logs an error, which includes content security policy violations. */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, provide) => {
      const errors: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text())
      })
      page.on('pageerror', (error) => errors.push(error.message))
      await provide(errors)
      expect(errors).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

export class Playground {
  readonly play: Locator
  readonly pause: Locator
  readonly runAgain: Locator
  readonly map: Locator
  readonly page: Page

  constructor(page: Page) {
    this.page = page
    this.play = page.getByRole('button', { name: 'Play', exact: true })
    this.pause = page.getByRole('button', { name: 'Pause' })
    this.runAgain = page.getByRole('button', { name: 'Run again' })
    this.map = page.getByLabel('Map', { exact: true })
  }

  async open(hash = '') {
    await this.page.goto(`/${hash}`)
    await expect(this.play).toBeVisible()
  }

  async trainToEnd() {
    await this.page.getByRole('slider', { name: 'Speed' }).fill('5')
    await this.play.click()
    await expect(this.runAgain).toBeVisible({ timeout: 20_000 })
  }

  agent(name: string) {
    return this.page.getByRole('region', { name })
  }

  /** The radio inputs are visually hidden, so press the label as a person would. */
  async pickBrush(name: string) {
    await this.page.getByRole('group', { name: 'Brush' }).getByText(name, { exact: true }).click()
    await expect(this.page.getByRole('radio', { name })).toBeChecked()
  }

  episodes(index = 0) {
    return this.page.getByTestId(`episode-${index}`)
  }

  cell(row: number, col: number, scope: Page | Locator = this.page) {
    return scope.getByRole('button', { name: new RegExp(`^Row ${row}, column ${col}, `) })
  }
}
