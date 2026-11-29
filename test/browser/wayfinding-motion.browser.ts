import { expect, test, type Locator, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const scale = (locator: Locator) =>
  locator.evaluate((element) => {
    const transform = getComputedStyle(element).transform
    return transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a
  })
const opacity = (locator: Locator) =>
  locator.evaluate((element) => Number(getComputedStyle(element).opacity))
const settled = (locator: Locator) =>
  locator.evaluate(
    (element) =>
      getComputedStyle(element).transform === 'none' ||
      new DOMMatrixReadOnly(getComputedStyle(element).transform).isIdentity,
  )
async function errors(page: Page) {
  const list: string[] = []
  page.on('pageerror', (error) => list.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') list.push(message.text())
  })
  return list
}

test('app bar condenses on request and returns to rest without moving its controls', async ({
  page,
}) => {
  const seen = await errors(page)
  await page.goto('/playground/#/preview/app-bar?lang=en')
  const bar = page.getByRole('group', { name: 'Collections' })
  const title = bar.getByRole('heading', { name: 'Collections' })
  const lift = bar.locator('.m-app-bar-elevation')
  const back = bar.getByRole('button', { name: 'Back' })
  await expect.poll(() => opacity(lift)).toBe(0)
  const height = (await bar.boundingBox())!.height
  const before = (await back.boundingBox())!
  await page.getByRole('switch', { name: /Scrolled past the top/ }).click()
  await expect.poll(() => scale(title)).toBeCloseTo(0.86, 2)
  await expect.poll(() => opacity(lift)).toBe(1)
  await expect(bar.getByText('Keep what inspires you')).toHaveCSS('opacity', '0')
  expect((await bar.boundingBox())!.height).toBeCloseTo(height, 0)
  expect((await back.boundingBox())!.y).toBeCloseTo(before.y, 0)
  await expect(title).toHaveText('Collections')
  await page.getByRole('switch', { name: /Scrolled past the top/ }).click()
  await expect.poll(() => scale(title)).toBeCloseTo(1, 2)
  await expect.poll(() => opacity(lift)).toBe(0)
  expect(seen).toEqual([])
})

test('rail highlight travels to the current destination and the compact width holds', async ({
  page,
}) => {
  const seen = await errors(page)
  await page.goto('/playground/#/preview/navigation-rail?lang=en')
  const rail = page.getByRole('navigation', { name: 'Studio navigation' })
  const marker = rail.locator('.m-navigation-rail-marker')
  await expect(marker).toHaveCount(1)
  const team = rail.getByRole('link', { name: 'Team 4', exact: true })
  await team.click()
  await expect(team).toHaveAttribute('aria-current', 'page')
  await expect
    .poll(async () => {
      const [a, b] = [await marker.boundingBox(), await team.boundingBox()]
      return Math.abs(a!.y - b!.y) < 1 && Math.abs(a!.height - b!.height) < 1
    })
    .toBe(true)
  await rail.getByRole('button', { name: 'Collapse navigation' }).click()
  await expect(rail).toHaveCSS('width', '80px')
  // A destination change re-renders the rail; the compact width must survive it.
  await rail.getByRole('link', { name: 'Insights', exact: true }).click()
  await expect(page.locator('#rail-value')).toHaveText('insights')
  await page.waitForTimeout(300)
  await expect(rail).toHaveCSS('width', '80px')
  await rail.getByRole('button', { name: 'Expand navigation' }).click()
  await expect(rail).toHaveCSS('width', '256px')
  await expect(rail.getByText('Workspace', { exact: true })).toBeVisible()
  await expect.poll(() => opacity(rail.getByText('Together', { exact: true }))).toBe(1)
  expect(seen).toEqual([])
})

test('breadcrumb crumbs arrive and leave with the path while semantics change at once', async ({
  page,
}) => {
  const seen = await errors(page)
  await page.goto('/playground/#/preview/breadcrumb?lang=en')
  const nav = page.getByRole('navigation', { name: 'Breadcrumb' })
  await page.getByRole('button', { name: 'Look closer' }).click()
  await expect(nav.locator('[aria-current="page"]')).toHaveText('Coral at dusk')
  const crumb = nav.locator('.m-breadcrumb-crumb').filter({ hasText: 'Coral at dusk' })
  await expect.poll(() => settled(crumb)).toBe(true)
  await expect.poll(() => opacity(crumb)).toBe(1)
  await expect.poll(() => scale(nav.locator('.m-breadcrumb-accent'))).toBe(1)
  await nav.getByRole('button', { name: 'Show full path' }).click()
  const projects = nav.getByRole('link', { name: 'Projects', exact: true })
  await expect(projects).toBeFocused()
  // The crumb that takes focus settles at once, so the ring never travels.
  expect(
    await settled(projects.locator('xpath=ancestor::*[contains(@class, "m-breadcrumb-crumb")][1]')),
  ).toBe(true)
  await nav.getByRole('link', { name: 'Studio', exact: true }).click()
  await expect(page.locator('#breadcrumb-value')).toHaveText('/projects/studio')
  await expect(nav.locator('[aria-current="page"]')).toHaveText('Studio')
  await expect(nav.getByRole('link')).toHaveCount(2)
  expect(seen).toEqual([])
})

test('palette results cascade, a highlight marks the next action and an empty search answers', async ({
  page,
}) => {
  const seen = await errors(page)
  await page.goto('/playground/#/preview/command-palette?lang=en')
  await page.getByRole('button', { name: 'Find an action ⌘ K', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Your next move', exact: true })
  const search = dialog.getByRole('textbox', { name: 'Search commands', exact: true })
  await expect(search).toBeFocused()
  const marker = dialog.locator('.m-command-marker')
  await expect(marker).toHaveCount(0)
  await search.fill('in')
  const insights = dialog.getByRole('button', { name: 'Explore insights', exact: true })
  await expect(marker).toHaveCount(1)
  await expect
    .poll(async () => {
      const [a, b] = [await marker.boundingBox(), await insights.boundingBox()]
      return a!.y <= b!.y + 1 && a!.y + a!.height >= b!.y + b!.height - 1
    })
    .toBe(true)
  await search.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  const invite = dialog.getByRole('button', { name: 'Invite a teammate I', exact: true })
  await expect(invite).toBeFocused()
  await expect
    .poll(async () => {
      const [a, b] = [await marker.boundingBox(), await invite.boundingBox()]
      return a!.y <= b!.y + 1 && a!.y + a!.height >= b!.y + b!.height - 1
    })
    .toBe(true)
  await expect.poll(() => settled(dialog.locator('.m-command-marker'))).toBe(true)
  await expect
    .poll(() =>
      dialog
        .locator('.m-command-results > *')
        .evaluateAll((rows) => rows.every((row) => getComputedStyle(row).opacity === '1')),
    )
    .toBe(true)
  const audit = await new AxeBuilder({ page }).include('dialog[open]').analyze()
  expect(audit.violations).toEqual([])
  await search.fill('zzz')
  await expect(dialog.getByRole('status')).toHaveText('No matching commands')
  await expect(dialog.locator('.m-icon[data-m-icon], .m-icon').last()).toBeVisible()
  await expect(marker).toHaveCount(0)
  await search.fill('team')
  await expect(invite).toBeVisible()
  await search.press('Enter')
  await expect(page.locator('#command-result')).toHaveText('invite')
  expect(seen).toEqual([])
})

test('palette skips arrivals under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/playground/#/preview/command-palette?lang=en')
  await page.getByRole('button', { name: 'Find an action ⌘ K', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Your next move', exact: true })
  const row = dialog.locator('.m-command-row').first()
  await expect(row).toBeVisible()
  expect(await opacity(row.locator('..'))).toBe(1)
})

test('search bar lends motion to its icon and actions without moving the field', async ({
  page,
}) => {
  const seen = await errors(page)
  await page.goto('/playground/#/preview/search-bar?lang=en')
  const field = page.getByRole('textbox', { name: 'Find a photo' })
  const box = page.locator('#search-bar-preview .m-input-field')
  await field.fill('lake')
  await expect(page.locator('#search-bar-preview [aria-busy="true"]')).toHaveCount(1)
  const clear = page.getByRole('button', { name: 'Clear search' })
  await expect(clear).toBeVisible()
  expect(await settled(box)).toBe(true)
  await expect(page.getByText('The still lake', { exact: true })).toBeVisible()
  await expect(page.locator('#search-bar-preview [aria-busy="true"]')).toHaveCount(0)
  await expect.poll(() => scale(box.locator('.m-icon').first())).toBeCloseTo(1, 2)
  await clear.click()
  await expect(field).toBeFocused()
  await expect(clear).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toHaveCount(0)
  expect(seen).toEqual([])
})
