import { expect, test, type Locator, type Page } from '@playwright/test'

const labels = ['Todas · 1', 'Em andamento · 0', 'Falharam · 0', 'Encerradas · 1']

async function aligned(marker: Locator, option: Locator) {
  await expect
    .poll(async () => {
      const a = await marker.boundingBox(),
        b = await option.boundingBox()
      return a && b
        ? Math.max(
            Math.abs(a.x - b.x),
            Math.abs(a.y - b.y),
            Math.abs(a.width - b.width),
            Math.abs(a.height - b.height),
          )
        : 1000
    })
    .toBeLessThan(1.1)
}

async function open(page: Page, width: number, dir: 'ltr' | 'rtl', place: 'outside' | 'inside') {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.setViewportSize({ width, height: 900 })
  await page.goto('/playground/#/checks/segmented-rows')
  await page.evaluate((value) => document.documentElement.setAttribute('dir', value), dir)
  if (place === 'inside') await page.getByRole('button', { name: 'Open filters' }).click()
  const group = page.getByRole('radiogroup', { name: place === 'inside' ? 'Inside' : 'Outside' })
  await expect(group).toBeVisible()
  return { group, errors, radios: labels.map((name) => group.getByRole('radio', { name })) }
}

for (const width of [320, 390])
  for (const dir of ['ltr', 'rtl'] as const)
    for (const place of ['outside', 'inside'] as const)
      test(`four long segments flow onto two even rows at ${width} px, ${dir}, ${place} a sheet`, async ({
        page,
      }) => {
        const { group, errors, radios } = await open(page, width, dir, place)
        const marker = group.locator('.m-segmented-marker')
        // The marker measures the segment it rests on even while a sheet is still opening.
        await aligned(marker, radios[0]!)
        const boxes = await Promise.all(radios.map(async (radio) => (await radio.boundingBox())!))
        expect(Math.abs(boxes[0]!.y - boxes[1]!.y)).toBeLessThan(1)
        expect(Math.abs(boxes[2]!.y - boxes[3]!.y)).toBeLessThan(1)
        expect(boxes[2]!.y).toBeGreaterThan(boxes[0]!.y + boxes[0]!.height - 1)
        for (const box of boxes) {
          expect(Math.abs(box.width - boxes[0]!.width)).toBeLessThan(1)
          expect(Math.abs(box.height - boxes[0]!.height)).toBeLessThan(1)
        }
        // Reading order runs from the inline start of each row.
        if (dir === 'ltr') expect(boxes[1]!.x).toBeGreaterThan(boxes[0]!.x)
        else expect(boxes[1]!.x).toBeLessThan(boxes[0]!.x)
        expect(boxes[2]!.x).toBeCloseTo(boxes[0]!.x, 0)
        // Every word stays whole: the longest word of each label fits inside its segment.
        const fits = await group.getByRole('radio').evaluateAll((elements) =>
          elements.map((element) => {
            const probe = element.cloneNode(true) as HTMLElement
            Object.assign(probe.style, {
              position: 'absolute',
              width: 'min-content',
              visibility: 'hidden',
            })
            element.parentElement!.append(probe)
            const widest = probe.getBoundingClientRect().width
            probe.remove()
            return element.getBoundingClientRect().width + 0.5 >= widest
          }),
        )
        expect(fits).toEqual([true, true, true, true])
        // One Tab stop, arrows in reading order across rows, Home and End.
        await expect(group.locator('[tabindex="0"]')).toHaveCount(1)
        await radios[0]!.focus()
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('ArrowDown')
        await expect(radios[2]!).toBeFocused()
        await expect(radios[2]!).toHaveAttribute('aria-checked', 'true')
        await aligned(marker, radios[2]!)
        await page.keyboard.press(dir === 'ltr' ? 'ArrowLeft' : 'ArrowRight')
        await expect(radios[1]!).toHaveAttribute('aria-checked', 'true')
        await aligned(marker, radios[1]!)
        await page.keyboard.press('End')
        await expect(radios[3]!).toHaveAttribute('aria-checked', 'true')
        await page.keyboard.press('Home')
        await expect(radios[0]!).toHaveAttribute('aria-checked', 'true')
        await expect(group.locator('[tabindex="0"]')).toHaveCount(1)
        // A click moves the choice to the other row and back.
        await radios[3]!.click()
        await expect(page.locator(`#rows-${place}-value`)).toHaveText('closed')
        await aligned(marker, radios[3]!)
        await radios[1]!.click()
        await expect(page.locator(`#rows-${place}-value`)).toHaveText('running')
        await aligned(marker, radios[1]!)
        expect(errors).toEqual([])
      })

test('a drag carries the marker from one row to the other, and reduced motion moves it without travel', async ({
  page,
}) => {
  const { group, errors, radios } = await open(page, 390, 'ltr', 'outside')
  const marker = group.locator('.m-segmented-marker')
  const from = (await radios[0]!.boundingBox())!
  const to = (await radios[3]!.boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 10 })
  await aligned(marker, radios[3]!)
  await expect(page.locator('#rows-outside-value')).toHaveText('all')
  await page.mouse.up()
  await expect(page.locator('#rows-outside-value')).toHaveText('closed')
  await aligned(marker, radios[3]!)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await radios[1]!.click()
  await aligned(marker, radios[1]!)
  // Under reduced motion the marker does not travel: no transition runs on it.
  expect(await marker.evaluate((element) => element.getAnimations().length)).toBe(0)
  expect(errors).toEqual([])
})

test('segments that fit stay on one row with wrap', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 })
  await page.goto('/playground/#/checks/segmented-rows')
  const group = page.getByRole('radiogroup', { name: 'Outside' })
  const ys = await group
    .getByRole('radio')
    .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().y))
  expect(new Set(ys.map(Math.round)).size).toBe(1)
})
