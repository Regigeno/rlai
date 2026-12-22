import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, Playground, test } from './fixtures.ts'

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target.join(' ')) }))).toEqual([])
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no detectable accessibility problems in the ${colorScheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    const app = new Playground(page)
    await app.open()
    await expectNoViolations(page)
    await app.trainToEnd()
    await expect(page.locator('.recharts-line-curve').first()).toBeVisible()
    await expectNoViolations(page)

    await page.getByRole('button', { name: 'Edit map' }).click()
    await expectNoViolations(page)

    for (const name of ['Saves', 'Help']) {
      await page.getByRole('button', { name }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await expectNoViolations(page)
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)
    }
  })
}

test('keyboard shortcuts work, but not while typing', async ({ page }) => {
  const app = new Playground(page)
  await app.open()
  await page.keyboard.press('Space')
  await expect(app.pause).toBeVisible()
  await page.keyboard.press('Space')
  await expect(app.play).toBeVisible()
  await page.keyboard.press('r')
  await page.keyboard.press('e')
  await expect(app.episodes()).toHaveText('1')

  await page.getByRole('button', { name: 'Saves' }).click()
  await page.getByLabel('Name for the current setup').pressSequentially('mere')
  await expect(page.getByLabel('Name for the current setup')).toHaveValue('mere')
  await page.keyboard.press('Escape')
  await expect(app.episodes()).toHaveText('1')

  await page.keyboard.press('?')
  await expect(page.getByRole('dialog', { name: 'How to read the playground' })).toBeVisible()
})

test('remembers the chosen theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  const app = new Playground(page)
  await app.open()
  await page.getByRole('button', { name: 'Use dark theme' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('fits a phone, with the map before the settings', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const app = new Playground(page)
  await app.open()
  await app.trainToEnd()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
  const map = await app.agent('Agent A: Q-learning').boundingBox()
  const settings = await page.getByRole('complementary', { name: 'Settings' }).boundingBox()
  expect(map?.y).toBeLessThan(settings?.y ?? 0)
})
