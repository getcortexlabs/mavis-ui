import { test, expect } from '@playwright/test'

test('the packed starter hydrates, changes theme and saves without fetching the Lucide font', async ({
  page,
}, info) => {
  const errors: string[] = []
  const fonts: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /hydration.*mismatch/i.test(m.text())) errors.push(m.text())
  })
  page.on('request', (r) => {
    if (r.resourceType() === 'font' && /lucide/i.test(r.url())) fonts.push(r.url())
  })
  const response = await page.goto('/')
  if (info.project.metadata.mode !== 'spa') {
    // This one-page starter has no Nuxt router. Verify the HTML, then wait for Vue to mount.
    expect(await response!.text()).toContain('Good things start here.')
    await page.waitForFunction(() => {
      const host = document.getElementById('__nuxt')
      return host && '__vue_app__' in host
    })
  }
  await expect(page.getByRole('heading', { name: 'Good things start here.' })).toBeVisible()
  const theme = page.getByRole('button', { name: 'Change appearance' })
  const icon = theme.locator('svg')
  await expect(icon).toBeVisible()
  const before = await icon.innerHTML()
  await theme.click()
  await expect.poll(() => icon.innerHTML()).not.toEqual(before)
  await page.getByRole('button', { name: 'Complete: Give it a shape' }).click()
  await expect(
    page.getByRole('button', { name: 'Undo: Give it a shape' }).locator('svg'),
  ).toBeVisible()
  await page.getByRole('textbox', { name: 'Project name' }).fill('Hello Mavis')
  await expect(page.getByText('Hello Mavis', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Create project' }).click()
  await expect(page.getByText('Your draft is ready.', { exact: false })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  expect(fonts).toEqual([])
  expect(errors).toEqual([])
})
