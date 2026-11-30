import { expect, test, type Page } from '@playwright/test'

async function open(page: Page, lang = 'en', verifyFlight = false) {
  await page.goto('/playground/#/showcase/postcards?lang=' + lang)
  const card = page.locator('#postcard-card-mountains')
  await expect(card).toHaveAttribute('data-mavis-shared-tag', 'postcard-mountains')
  if (verifyFlight) await watchFlight(page)
  await card.focus()
  await page.keyboard.press('Enter')
  if (verifyFlight)
    await expect(page.locator('body')).toHaveAttribute('data-postcard-flight', 'painted')
  await expect(
    page.locator('[data-mavis-shared-tag="postcard-mountains"] #postcard-photo img'),
  ).toBeVisible()
}

async function watchFlight(page: Page) {
  await page.evaluate(() => {
    delete document.body.dataset.postcardFlight
    const observer = new MutationObserver(() => {
      if (document.querySelector('[data-jolt-shared-stage]')?.childElementCount) {
        document.body.dataset.postcardFlight = 'painted'
        observer.disconnect()
      }
    })
    observer.observe(document.body, { childList: true, subtree: true })
  })
}

async function dragPhoto(page: Page) {
  const photo = page.locator('#postcard-photo img')
  await photo.scrollIntoViewIfNeeded()
  const box = (await photo.boundingBox())!
  const x = box.x + box.width * 0.5,
    y = box.y + box.height * 0.32
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y + Math.min(210, box.height * 0.9), { steps: 14 })
  await expect
    .poll(() => photo.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42))
    .toBeGreaterThan(35)
  await page.mouse.up()
}

test('a held photograph returns to the same realized key after a refused gesture and reorder', async ({
  page,
}) => {
  await open(page, 'en', true)
  await page.locator('#postcard-veto').click()
  await dragPhoto(page)
  const image = page.locator('#postcard-photo img')
  await expect
    .poll(() => image.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42))
    .toBeCloseTo(0, 0)
  await expect(page.getByText('The next return will keep this photo open.')).toHaveCount(0)
  await page.locator('#postcard-move').click()
  await page.evaluate(() => {
    const decode = HTMLImageElement.prototype.decode
    HTMLImageElement.prototype.decode = async function () {
      if (this.closest('#postcards-list')) await new Promise((resolve) => setTimeout(resolve, 230))
      return decode.call(this)
    }
  })
  await watchFlight(page)
  await dragPhoto(page)
  await expect(page.locator('body')).toHaveAttribute('data-postcard-flight', 'painted')
  const card = page.locator('#postcard-card-mountains')
  await expect(card).toBeFocused()
  await expect(card).toHaveAttribute('data-mavis-shared-tag', 'postcard-mountains')
  expect(
    await card.evaluate((el) => el.closest('[role=listitem]')?.getAttribute('aria-posinset')),
  ).toBe('3')
  await expect(page.locator('#postcard-return-status')).toHaveText('Returned to the photograph')
})

test('a deleted postcard still returns once and focuses its collection fallback', async ({
  page,
}) => {
  await open(page)
  await page.locator('#postcard-remove').click()
  const back = page.locator('#postcard-back')
  await back.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#postcards-restore-order')).toBeFocused()
  await expect(page.locator('#postcard-card-mountains')).toHaveCount(0)
  await expect(page.locator('#postcard-return-status')).toHaveText('Photo removed')
  await page.keyboard.press('Enter')
  await expect(page.locator('#postcard-card-mountains')).toBeVisible()
})

test('a delayed thumbnail can time out without taking focus away from a replacement route', async ({
  page,
}) => {
  await open(page)
  await page.evaluate(() => {
    const original = HTMLImageElement.prototype.decode
    HTMLImageElement.prototype.decode = async function () {
      if (this.closest('#postcards-list')) await new Promise((resolve) => setTimeout(resolve, 2200))
      return original.call(this)
    }
  })
  await page.locator('#postcard-back').click()
  await expect(page.locator('#postcards-restore-order')).toBeFocused()
  await expect(page.locator('#postcard-return-status')).toHaveText('Thumbnail unavailable')
  await page.evaluate(() => {
    location.hash = '/showcase/postcards/lake'
  })
  const next = page.locator('#postcard-back')
  await next.focus()
  await page.waitForTimeout(1000)
  await expect(next).toBeFocused()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Still waters')
})

test('leaving a held contact behind never dismisses a different image on the same detail route', async ({
  page,
}) => {
  await open(page)
  const photo = page.locator('#postcard-photo img')
  const box = (await photo.boundingBox())!
  const x = box.x + box.width / 2,
    y = box.y + 40
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y + 150, { steps: 10 })
  await expect
    .poll(() => photo.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42))
    .toBeGreaterThan(40)
  await page.evaluate(() => {
    location.hash = '/showcase/postcards/lake'
  })
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Still waters')
  await page.mouse.up()
  await expect(page.locator('#postcard-photo-surface')).toHaveAttribute(
    'data-mavis-shared-tag',
    'postcard-lake',
  )
  await expect
    .poll(() => photo.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42))
    .toBe(0)
  await expect(page).toHaveURL(/postcards\/lake$/)
})

test('losing page focus cancels the held contact and leaves keyboard return available', async ({
  page,
}) => {
  await open(page)
  await page.locator('#postcard-move').click()
  const photo = page.locator('#postcard-photo img')
  const bounds = (await photo.boundingBox())!
  const x = bounds.x + bounds.width / 2,
    y = bounds.y + 45
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y + 150, { steps: 10 })
  await expect
    .poll(() => photo.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42))
    .toBeGreaterThan(35)
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.mouse.up()
  await expect
    .poll(() => photo.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42))
    .toBeCloseTo(0, 0)
  await page.locator('#postcard-back').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#postcard-card-mountains')).toBeFocused()
  await expect(page.locator('#postcard-return-status')).toHaveText('Returned to the photograph')
})

test('a held dismissal honors a veto after deletion and then reaches the collection action', async ({
  page,
}) => {
  await open(page)
  await page.locator('#postcard-remove').click()
  await page.locator('#postcard-veto').click()
  await dragPhoto(page)
  await expect(page.locator('#postcard-veto')).toBeVisible()
  const photo = page.locator('#postcard-photo img')
  await expect
    .poll(() => photo.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42))
    .toBeCloseTo(0, 0)
  await dragPhoto(page)
  await expect(page.locator('#postcards-restore-order')).toBeFocused()
  await expect(page.locator('#postcard-return-status')).toHaveText('Photo removed')
})
