import { expect, Playground, test } from './fixtures.ts'

test.describe('training', () => {
  test('opens on a cliff comparison that shows the difference between the two agents', async ({ page }) => {
    const app = new Playground(page)
    await app.open()
    await expect(app.map).toHaveValue('cliff')
    await app.trainToEnd()

    await expect(app.episodes(0)).toHaveText('500')
    await expect(app.episodes(1)).toHaveText('500')
    await expect(app.agent('Agent A: Q-learning')).toContainText('Learned route: 13 steps, the shortest possible')
    await expect(app.agent('Agent B: SARSA')).toContainText('Learned route: 17 steps, shortest is 13')
    await expect(page.locator('.recharts-line-curve')).toHaveCount(8)
  })

  test('plays, pauses, steps and resets', async ({ page }) => {
    const app = new Playground(page)
    await app.open()
    await page.getByRole('slider', { name: 'Speed' }).fill('4')
    await app.play.click()
    await expect(app.episodes()).not.toHaveText('0')
    await app.pause.click()
    await expect(app.play).toBeVisible()

    const paused = Number(await app.episodes().textContent())
    await page.waitForTimeout(400)
    await expect(app.episodes()).toHaveText(String(paused))
    await page.getByRole('button', { name: 'Episode', exact: true }).click()
    await expect(app.episodes()).toHaveText(String(paused + 1))

    await page.getByRole('button', { name: 'Reset' }).click()
    await expect(app.episodes()).toHaveText('0')
    const cliffStart = app.cell(4, 1, app.agent('Agent A: Q-learning'))
    await expect(cliffStart).not.toHaveAccessibleName(/value/)
    await page.getByRole('button', { name: 'Step', exact: true }).click()
    await expect(cliffStart).toHaveAccessibleName(/start, value 0$/)
  })

  test('starts over with the new settings when one changes', async ({ page }) => {
    const app = new Playground(page)
    await app.open()
    await app.trainToEnd()
    await page.getByLabel('Agent B algorithm').selectOption('expected-sarsa')
    await expect(app.agent('Agent B: Expected SARSA')).toBeVisible()
    await expect(app.episodes()).toHaveText('0')

    await page.getByLabel('Compare two').uncheck()
    await expect(page.getByRole('group', { name: / map\. / })).toHaveCount(1)
    await page.getByLabel('Compare two').check()
    await expect(page.getByLabel('Agent B algorithm')).toHaveValue('expected-sarsa')
  })

  test('shows what each direction is worth in the selected cell', async ({ page }) => {
    const app = new Playground(page)
    await app.open()
    await app.trainToEnd()
    const inspector = page.getByRole('region', { name: 'Action values' })
    await app.cell(3, 12, app.agent('Agent A: Q-learning')).click()
    await expect(inspector).toContainText('Row 3, column 12')
    // One step above the goal, so going down is worth exactly the final reward.
    await expect(inspector.locator('dl').first().locator('dd').nth(2)).toHaveText('−1.00')

    await page.keyboard.press('ArrowDown')
    await expect(inspector).toContainText('the episode ends at a goal')
  })
})

test.describe('map editor', () => {
  test('paints by dragging, undoes the whole stroke, and trains on the result', async ({ page }) => {
    const app = new Playground(page)
    await app.open()
    await page.getByRole('button', { name: 'Edit map' }).click()

    const from = await app.cell(3, 2).boundingBox()
    const to = await app.cell(3, 6).boundingBox()
    if (!from || !to) throw new Error('Cells are not on screen')
    await page.mouse.move(from.x + 10, from.y + 10)
    await page.mouse.down()
    await page.mouse.move(to.x + 10, to.y + 10, { steps: 12 })
    await page.mouse.up()
    const walls = page.getByRole('button', { name: /^Row 3, column \d+, wall$/ })
    await expect(walls).toHaveCount(5)

    await page.keyboard.press('Control+z')
    await expect(walls).toHaveCount(0)
    await expect(app.map).toHaveValue('cliff')

    await app.pickBrush('Goal')
    await app.cell(1, 1).click()
    await expect(app.map).toHaveValue('custom')
    await page.getByRole('button', { name: 'Done editing' }).click()
    await app.trainToEnd()
    await expect(app.agent('Agent A: Q-learning')).toContainText('Learned route: 3 steps, the shortest possible')
  })

  test('works with only the keyboard', async ({ page }) => {
    const app = new Playground(page)
    await app.open()
    await page.keyboard.press('m')
    await app.cell(4, 1).focus()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Space')
    await expect(app.cell(3, 1)).toHaveAccessibleName(/wall/)
    await expect(app.cell(3, 1)).toBeFocused()
    await expect(page.getByText('No goal can be reached here')).toBeVisible()
  })

  test('resizes the map and paints cell rewards', async ({ page }) => {
    const app = new Playground(page)
    await app.open()
    await page.getByRole('button', { name: 'Edit map' }).click()
    await page.getByLabel('Rows').fill('99')
    await page.getByLabel('Rows').press('Enter')
    await expect(page.getByLabel('Rows')).toHaveValue('20')
    await expect(app.cell(20, 12)).toBeVisible()

    await app.pickBrush('Reward')
    await page.getByLabel('Reward to paint').fill('7')
    await app.cell(1, 1).click()
    await expect(app.cell(1, 1)).toHaveAccessibleName(/reward 7\.00/)
  })
})

test.describe('sharing and saving', () => {
  test('a copied link opens the same setup and gives the same result', async ({ page, context, browser }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const app = new Playground(page)
    await app.open()
    await app.map.selectOption('windy')
    await page.getByLabel('Seed', { exact: true }).fill('42')
    await page.getByLabel('Seed', { exact: true }).press('Enter')
    await page.getByRole('button', { name: 'Copy link' }).click()
    await expect(page.getByText('Link copied')).toBeVisible()
    const link = await page.evaluate(() => navigator.clipboard.readText())
    await app.trainToEnd()
    const summary = await app.agent('Agent A: Q-learning').locator('p').textContent()

    const other = await browser.newPage()
    await other.goto(link)
    const shared = new Playground(other)
    await expect(shared.map).toHaveValue('windy')
    await expect(other.getByLabel('Seed', { exact: true })).toHaveValue('42')
    await shared.trainToEnd()
    await expect(shared.agent('Agent A: Q-learning').locator('p')).toHaveText(summary ?? '')
    await other.close()
  })

  test('a damaged link falls back to the default and says so', async ({ page }) => {
    const app = new Playground(page)
    await app.open('#c=not-a-real-setup')
    await expect(page.getByText('That link is damaged')).toBeVisible()
    await expect(app.map).toHaveValue('cliff')
    await page.getByRole('button', { name: 'Dismiss message' }).click()
    await app.trainToEnd()
  })

  test('saves survive a reload and can be deleted and restored', async ({ page }) => {
    const app = new Playground(page)
    await app.open()
    await app.map.selectOption('rooms')
    await page.getByRole('button', { name: 'Saves' }).click()
    await page.getByLabel('Name for the current setup').fill('My rooms')
    await page.getByRole('button', { name: 'Save', exact: true }).click()

    await page.goto('about:blank')
    await app.open()
    await expect(app.map).toHaveValue('cliff')
    await page.getByRole('button', { name: 'Saves' }).click()
    await page.getByRole('button', { name: 'Load My rooms' }).click()
    await expect(app.map).toHaveValue('rooms')

    await page.getByRole('button', { name: 'Saves' }).click()
    await page.getByRole('button', { name: 'Delete My rooms' }).click()
    await page.getByRole('button', { name: 'Undo' }).click()
    await page.getByRole('button', { name: 'Saves' }).click()
    await expect(page.getByRole('button', { name: 'Load My rooms' })).toBeVisible()
  })
})
