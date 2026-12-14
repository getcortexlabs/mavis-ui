import { expect, test } from '@playwright/test'
import { resolve } from 'node:path'
import { build } from 'vite'

// Use a modular page: the full catalog installs every feature before mounting.
for (const layered of [false, true])
  test(
    layered
      ? 'a press composes with application scale and travel'
      : 'an engine layer takes over a shared runtime during a core press',
    async ({ page }) => {
      const entry = resolve('test/fixtures/core-press.ts')
      const result = await build({
        configFile: false,
        logLevel: 'error',
        build: {
          write: false,
          rollupOptions: { input: entry, output: { format: 'iife', inlineDynamicImports: true } },
        },
      })
      if (Array.isArray(result) || !('output' in result)) throw new Error('Expected a single build')
      const script = result.output.find((file) => file.type === 'chunk')
      if (!script || script.type !== 'chunk') throw new Error('Missing test page')
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.setContent(
        layered ? '<main id="app" data-layered></main>' : '<main id="app"></main>',
      )
      // Count live press listeners only. An idle button should not watch the whole window.
      const moves = await page.evaluateHandle(() => {
        const signals: AbortSignal[] = []
        const add = window.addEventListener.bind(window)
        window.addEventListener = (
          type: string,
          listener: EventListenerOrEventListenerObject,
          options?: boolean | AddEventListenerOptions,
        ) => {
          if (
            type === 'pointermove' &&
            typeof options === 'object' &&
            options.signal &&
            options.capture
          )
            signals.push(options.signal)
          add(type, listener, options)
        }
        return signals
      })
      const live = () =>
        moves.evaluate((signals) => signals.filter((signal) => !signal.aborted).length)
      await page.addScriptTag({ content: script.code })
      const button = page.locator('#press-target')
      const pose = () =>
        button.evaluate((el) => {
          const box = el.getBoundingClientRect()
          const transform = new DOMMatrixReadOnly(getComputedStyle(el).transform)
          return { x: transform.m41, scale: box.width / (el as HTMLElement).offsetWidth }
        })
      if (!layered) {
        const card = page.locator('#card')
        const action = card.locator('.m-card-action')
        const chip = card.locator('.m-chip-label')
        const disabled = page.locator('#disabled')
        const scaleOf = (control: typeof button) =>
          control.evaluate((el) => {
            const transform = getComputedStyle(el).transform
            return transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).m11
          })
        await chip.focus()
        await page.keyboard.down('Space')
        await expect.poll(() => scaleOf(chip)).toBeLessThan(0.99)
        expect(await scaleOf(card)).toBeCloseTo(1)
        await page.keyboard.up('Space')
        await expect(chip).toHaveAttribute('aria-pressed', 'true')
        await expect(card.locator('.m-chip-mark')).toBeVisible()
        expect(await page.locator('body').getAttribute('data-activations')).toBeNull()
        await action.focus()
        await page.keyboard.down('Space')
        await expect.poll(() => scaleOf(card)).toBeLessThan(0.99)
        await page.keyboard.up('Space')
        await expect(page.locator('body')).toHaveAttribute('data-activations', '1')
        await expect.poll(() => scaleOf(card)).toBeCloseTo(1)
        await card.evaluate((el) => el.setAttribute('inert', ''))
        for (const target of [action, disabled])
          await target.dispatchEvent('pointerdown', { isPrimary: true, pointerId: 79, button: 0 })
        await page.evaluate(
          () =>
            new Promise<void>((done) =>
              requestAnimationFrame(() => requestAnimationFrame(() => done())),
            ),
        )
        expect(await scaleOf(card)).toBeCloseTo(1)
        expect(await scaleOf(disabled)).toBeCloseTo(1)
        await card.evaluate((el) => el.removeAttribute('inert'))
      }
      const initialScale = layered ? 1.2 : 1
      const meter = () =>
        page
          .locator('#meter')
          .evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41)
      await expect.poll(meter).toBeCloseTo(8, 0)
      await expect.poll(async () => (await pose()).x).toBeCloseTo(layered ? 20 : 0, 0)
      await button.focus()
      await page.keyboard.down('Space')
      const [before, after] = await button.evaluate(async (el, initialScale) => {
        const scale = () => el.getBoundingClientRect().width / (el as HTMLElement).offsetWidth
        for (let i = 0; i < 90 && scale() >= initialScale - 0.002; i++)
          await new Promise(requestAnimationFrame)
        const before = scale()
        window.dispatchEvent(new Event('attach-engine'))
        return [before, scale()]
      }, initialScale)
      expect(before).toBeLessThan(initialScale)
      expect(Math.abs(before - after)).toBeLessThan(0.025)
      await expect.poll(async () => (await pose()).x).toBeCloseTo(layered ? 60 : 40, 0)
      expect((await pose()).scale).toBeLessThan(initialScale - 0.02)
      await page.evaluate(() => window.dispatchEvent(new Event('move-meter')))
      await expect.poll(meter).toBeCloseTo(32, 0)
      await page.keyboard.up('Space')
      await expect.poll(async () => (await pose()).scale).toBeCloseTo(initialScale, 2)
      await expect(button).toBeFocused()
      await expect(page.locator('body')).toHaveAttribute('data-clicks', '1')
      expect(await live()).toBe(0)
      await button.dispatchEvent('pointerdown', { isPrimary: true, pointerId: 42, button: 0 })
      await expect.poll(async () => (await pose()).scale).toBeLessThan(initialScale - 0.02)
      expect(await live()).toBeGreaterThan(0)
      await button.dispatchEvent('pointercancel', { isPrimary: true, pointerId: 42 })
      expect(await live()).toBe(0)
      await expect.poll(async () => (await pose()).scale).toBeCloseTo(initialScale, 2)
      await expect(page.locator('body')).toHaveAttribute('data-clicks', '1')
      await expect.poll(meter).toBeCloseTo(32, 0)
      await page.evaluate(() => window.dispatchEvent(new Event('dispose-page')))
      await expect(button).toHaveCount(0)
      expect(errors).toEqual([])
    },
  )
