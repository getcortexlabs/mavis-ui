import { expect, test, type Page } from '@playwright/test'

const list = (page: Page) => page.locator('section[aria-label="Messages"]')
const detail = (page: Page) => page.locator('section[aria-label="Message"]')
const row = (page: Page, subject: string) =>
  list(page).getByRole('button', { name: new RegExp(`^${subject}`) })
const status = (page: Page) => page.locator('#list-detail-status')
const reply = (page: Page) => page.getByRole('textbox', { name: 'Reply', exact: true })
const back = (page: Page) => detail(page).getByRole('button', { name: 'Back', exact: true })
const activeText = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.innerText.trim() ?? '')
const activeKey = (page: Page) =>
  page.evaluate(
    () =>
      document.activeElement
        ?.closest('[data-mavis-focus-key]')
        ?.getAttribute('data-mavis-focus-key') ?? null,
  )

async function open(page: Page, path: string, width: number) {
  await page.setViewportSize({ width, height: 900 })
  await page.goto(`/playground/#${path}`)
  await expect(page.locator('.m-list-detail')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

test('one detail keeps its draft, request and send across wide, narrow and wide', async ({
  page,
}) => {
  await open(page, '/checks/list-detail', 1200)
  await expect(page.locator('.m-list-detail')).toHaveAttribute('data-layout', 'split')
  await expect(page.getByText('Pick a message', { exact: true })).toBeVisible()
  await row(page, 'Notes from the river trip').click()
  await expect(page.locator('#list-detail-body')).toBeVisible()
  await expect(status(page)).toHaveText('Requests 1 · Replies sent 0 · side by side')
  await reply(page).fill('Kept across layouts')

  await page.locator('#list-detail-narrow').click()
  await expect(page.locator('.m-list-detail')).toHaveAttribute('data-layout', 'stack')
  await expect(list(page)).toHaveAttribute('inert', '')
  await expect(list(page)).toBeHidden()
  await expect(reply(page)).toHaveValue('Kept across layouts')
  await expect(back(page)).toBeVisible()

  // A send started in one layout finishes once in the next.
  await page.locator('#list-detail-send').click()
  await page.locator('#list-detail-wide').click()
  await expect(page.locator('#list-detail-sent')).toHaveText('Sent 1')
  await expect(status(page)).toHaveText('Requests 1 · Replies sent 1 · side by side')
  await expect(page.locator('.m-list-detail-content')).toHaveCount(1)
  await expect(page.locator('#list-detail-reply')).toHaveCount(1)
})

test('keyboard focus follows the pane that stays and returns to its row by key', async ({
  page,
}) => {
  await open(page, '/checks/list-detail', 1200)
  const target = row(page, 'Books for the winter')
  await target.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#list-detail-body')).toBeVisible()
  // Side by side the row keeps the focus.
  expect(await activeKey(page)).toBe('msg-06')

  // The list hides with the focus in it: the focus moves to the detail heading.
  await page.setViewportSize({ width: 560, height: 900 })
  await expect(page.locator('.m-list-detail')).toHaveAttribute('data-layout', 'stack')
  await expect.poll(() => activeText(page)).toBe('Books for the winter')

  await back(page).focus()
  await page.keyboard.press('Enter')
  await expect(list(page)).toBeVisible()
  await expect(detail(page)).toHaveAttribute('inert', '')
  await expect.poll(() => activeKey(page)).toBe('msg-06')

  // Opening from the stack lands on the heading; going back lands on the same row.
  await page.keyboard.press('Enter')
  await expect.poll(() => activeText(page)).toBe('Books for the winter')
  await page.setViewportSize({ width: 1200, height: 900 })
  await expect(page.locator('.m-list-detail')).toHaveAttribute('data-layout', 'split')
  await expect.poll(() => activeText(page)).toBe('Books for the winter')
})

test('the list comes back scrolled to the row it showed, after reflowing in between', async ({
  page,
}) => {
  await open(page, '/checks/list-detail', 560)
  const pane = list(page)
  const offset = () =>
    pane.evaluate((element) => {
      const target = element.querySelector<HTMLElement>('[data-mavis-focus-key="msg-05"]')!
      return target.getBoundingClientRect().top - element.getBoundingClientRect().top
    })
  await pane.evaluate((element) => {
    element.scrollTop += 300
  })
  const before = await offset()
  await row(page, 'Train times to the hills').click()
  await expect(page.locator('#list-detail-body')).toBeVisible()
  // Side by side the rows are narrower and taller; the anchor is a key, not a pixel offset.
  await page.setViewportSize({ width: 1200, height: 900 })
  await expect(page.locator('.m-list-detail')).toHaveAttribute('data-layout', 'split')
  await page.setViewportSize({ width: 560, height: 900 })
  await expect(page.locator('.m-list-detail')).toHaveAttribute('data-layout', 'stack')
  await back(page).click()
  await expect(pane).toBeVisible()
  expect(Math.abs((await offset()) - before)).toBeLessThanOrEqual(2)
})

test('changed, missing and failing records stay controlled by the parent', async ({ page }) => {
  await open(page, '/checks/list-detail', 1200)
  await page.getByRole('switch', { name: 'Fail the next load', exact: true }).click()
  await row(page, 'Saturday market list').click()
  await expect(page.locator('#list-detail-error')).toBeVisible()
  await page.locator('#list-detail-retry').click()
  await expect(page.locator('#list-detail-body')).toBeVisible()
  await expect(status(page)).toHaveText('Requests 2 · Replies sent 0 · side by side')

  // Reordering keeps the open record: keys, not positions.
  await page.locator('#list-detail-shuffle').click()
  await expect(page.locator('#list-detail-subject')).toHaveText('Saturday market list')
  await expect(status(page)).toHaveText('Requests 2 · Replies sent 0 · side by side')

  await page.locator('#list-detail-archive').click()
  await expect(page.getByText('This message is gone', { exact: true })).toBeVisible()
  await expect(row(page, 'Saturday market list')).toHaveCount(0)
  await page.getByRole('button', { name: 'Back to the list', exact: true }).click()
  await expect(page.getByText('Pick a message', { exact: true })).toBeVisible()
})

test('a dialog opened in the detail keeps its owner while the layout changes', async ({ page }) => {
  await open(page, '/checks/list-detail', 1200)
  await row(page, 'A slower morning').click()
  await reply(page).fill('Half a thought')
  await page.getByRole('button', { name: 'Discard', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Discard this reply?' })
  await expect(dialog).toBeVisible()
  await page.setViewportSize({ width: 560, height: 900 })
  await expect(page.locator('.m-list-detail')).toHaveAttribute('data-layout', 'stack')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  // Escape closed the dialog only: the detail is still the one shown.
  await expect(page.locator('#list-detail-subject')).toHaveText('A slower morning')
  await expect(reply(page)).toHaveValue('Half a thought')
  await expect(status(page)).toHaveText('Requests 1 · Replies sent 0 · one at a time')
})

test('right to left puts the list on the right and points Back the other way', async ({ page }) => {
  await open(page, '/checks/list-detail', 1200)
  await page.locator('#list-detail-direction').click()
  await expect(page.locator('.m-list-detail')).toHaveAttribute('dir', 'rtl')
  const listBox = (await list(page).boundingBox())!
  const detailBox = (await detail(page).boundingBox())!
  expect(listBox.x).toBeGreaterThan(detailBox.x)
  await page.locator('#list-detail-narrow').click()
  await row(page, 'Where the light falls').click()
  await expect(back(page)).toBeVisible()
  const box = (await back(page).boundingBox())!
  const pane = (await detail(page).boundingBox())!
  expect(box.x + box.width).toBeGreaterThan(pane.x + pane.width - 80)
})

test('a stack slides its pane in with Jolt, and just shows it under reduced motion', async ({
  page,
}) => {
  await open(page, '/checks/list-detail', 560)
  await row(page, 'Photos from the coast').click()
  await expect
    .poll(() => detail(page).evaluate((element) => getComputedStyle(element).transform))
    .not.toBe('none')
  await expect
    .poll(() => detail(page).evaluate((element) => getComputedStyle(element).transform))
    .toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/)
  await back(page).click()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await row(page, 'Photos from the coast').click()
  const transforms = await detail(page).evaluate(async (element) => {
    const seen = new Set<string>()
    for (let frame = 0; frame < 10; frame++) {
      seen.add(getComputedStyle(element).transform)
      await new Promise(requestAnimationFrame)
    }
    return [...seen]
  })
  expect(transforms.every((value) => /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/.test(value))).toBe(true)
})

test('reflows at 320 pixels without scrolling sideways', async ({ page }) => {
  await open(page, '/checks/list-detail', 320)
  await row(page, 'One more walk').click()
  await expect(back(page)).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})

test('browser back, Back and a refusing guard agree on the routed record', async ({ page }) => {
  await open(page, '/checks/list-detail-route', 560)
  await row(page, 'Notes from the river trip').click()
  await expect(page).toHaveURL(/list-detail-route\/msg-01$/)
  await expect(page.locator('#list-detail-subject')).toHaveText('Notes from the river trip')
  await page.goBack()
  await expect(page).toHaveURL(/list-detail-route$/)
  await expect(list(page)).toBeVisible()
  await expect.poll(() => activeKey(page)).toBe('msg-01')

  await row(page, 'The kitchen table plan').click()
  await expect(page).toHaveURL(/msg-02$/)
  await back(page).click()
  await expect(page).toHaveURL(/list-detail-route$/)
  await expect(list(page)).toBeVisible()

  await row(page, 'The kitchen table plan').click()
  await expect(page.locator('#list-detail-body')).toBeVisible()
  await page.getByRole('switch', { name: 'Hold this message open', exact: true }).click()
  await back(page).click()
  await expect(page.locator('#list-detail-refused')).toHaveText('Refused 1')
  await page.goBack()
  await expect(page.locator('#list-detail-refused')).toHaveText('Refused 2')
  await expect(page).toHaveURL(/msg-02$/)
  // The refused moves left the detail usable.
  await expect(page.locator('#list-detail-subject')).toHaveText('The kitchen table plan')
  await reply(page).fill('Still mine')
  await expect(reply(page)).toHaveValue('Still mine')
  await expect(status(page)).toHaveText(/^Requests 3 /)
})
