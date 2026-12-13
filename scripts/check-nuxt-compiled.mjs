import assert from 'node:assert/strict'
import { chromium, firefox, webkit, expect } from '@playwright/test'

const entrances = ['#compiled-title', '.compiled-notes li']

function presentation(page, selectors = entrances) {
  return page.evaluate(
    (selectors) =>
      selectors.flatMap((selector) =>
        [...document.querySelectorAll(selector)].map((element) => {
          const style = getComputedStyle(element)
          return {
            selector,
            opacity: style.opacity,
            transform: style.transform,
            animations: element
              .getAnimations()
              .map((animation) => (animation instanceof CSSAnimation ? 'css' : 'script')),
            running: element
              .getAnimations()
              .filter((animation) => animation.playState === 'running').length,
          }
        }),
      ),
    selectors,
  )
}

function settled(page, selectors = entrances) {
  return page.evaluate(
    (selectors) =>
      Promise.all(
        selectors.flatMap((selector) =>
          [...document.querySelectorAll(selector)].flatMap((element) =>
            element.getAnimations().map((animation) => animation.finished),
          ),
        ),
      ).then(() => undefined),
    selectors,
  )
}

const compiled = (animations) => animations.length > 0 && animations.every((kind) => kind === 'css')

const resting = (transform) =>
  transform === 'none' ||
  transform
    .slice(transform.indexOf('(') + 1, -1)
    .split(',')
    .map(Number)
    .every((value, index) => Math.abs(value - [1, 0, 0, 1, 0, 0][index]) < 0.01)

async function holdScripts(page) {
  let release
  const gate = new Promise((resolve) => (release = resolve))
  await page.route('**/_nuxt/**', async (route) => {
    if (new URL(route.request().url()).pathname.endsWith('.js')) await gate
    await route.continue()
  })
  return release
}

function watchErrors(page) {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || /hydration|\[Vue warn\]/i.test(message.text()))
      errors.push(message.text())
  })
  return errors
}

export async function checkNuxtCompiled(origin, mode) {
  const route = mode === 'ssg' ? '/compiled-static/' : '/compiled/'
  const html = await (await fetch(`${origin}${route}`)).text()
  assert(html.includes('Tonight, in the garden.'), `${mode}: readable compiled content`)
  assert.equal(
    (html.match(/<h1[^>]*class="[^"]*\bj[a-z0-9]+\b/g) ?? []).length,
    1,
    `${mode}: the server HTML carries the compiled entrance class`,
  )
  assert(!html.includes('v-motion'), `${mode}: no directive left in the server HTML`)
  const results = []
  for (const [engine, launcher] of Object.entries({ chromium, firefox, webkit })) {
    const browser = await launcher.launch()
    try {
      const context = await browser.newContext({ viewport: { width: 1024, height: 768 } })
      context.setDefaultTimeout(15000)

      const page = await context.newPage()
      const errors = watchErrors(page)
      let played
      const release = await holdScripts(page)
      try {
        await page.goto(`${origin}${route}`, { waitUntil: 'commit' })
        await page.locator('#compiled-plans').waitFor({ state: 'attached' })
        await expect
          .poll(async () =>
            (await presentation(page)).map(({ animations }) => compiled(animations)),
          )
          .toEqual([true, true, true, true])
        assert.equal(
          await page.locator('main').getAttribute('data-hydrated'),
          'false',
          `${engine} ${mode}: the entrances start before hydration`,
        )
        await settled(page)
        played = await presentation(page)
        assert(
          played.every(({ transform, opacity }) => resting(transform) && opacity === '1'),
          `${engine} ${mode}: entrances settle from CSS alone ${JSON.stringify(played)}`,
        )
        await page.evaluate((selectors) => {
          for (const selector of selectors)
            for (const element of document.querySelectorAll(selector))
              element.dataset.servedNode = 'kept'
        }, entrances)
        const link = page.locator('#compiled-link')
        await link.hover()
        await expect
          .poll(() => link.evaluate((element) => getComputedStyle(element).translate))
          .toBe('0px -2px')
        await page.mouse.move(900, 700)
      } finally {
        release()
      }
      await page.locator('main[data-hydrated="true"]').waitFor()
      const hydrated = await presentation(page)
      assert.deepEqual(
        hydrated.map(({ animations, running, opacity }) => ({ animations, running, opacity })),
        played.map(({ animations }) => ({ animations, running: 0, opacity: '1' })),
        `${engine} ${mode}: hydration does not replay or take over the entrances`,
      )
      assert.equal(
        await page.locator('[data-served-node="kept"]').count(),
        4,
        `${engine} ${mode}: hydration keeps the served elements`,
      )
      await page.locator('#compiled-seat').click()
      await expect(page.locator('#compiled-seat')).toContainText('1')

      const timeline = await page.evaluate(() => CSS.supports('animation-timeline: view()'))
      const plans = page.locator('#compiled-plans')
      await expect(plans).toHaveCSS('opacity', '0')
      await plans.evaluate((element) => {
        const seen = []
        const record = () => {
          seen.push(Number(getComputedStyle(element).opacity))
          if (seen.length < 240) requestAnimationFrame(record)
        }
        window.inViewOpacity = seen
        requestAnimationFrame(record)
        element.scrollIntoView({ block: 'center' })
      })
      await expect(plans).toHaveCSS('opacity', '1')
      const opacities = await page.evaluate(() => window.inViewOpacity)
      await expect(plans).toHaveCSS('transform', /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/)
      const inView = await plans.evaluate((element) =>
        element.getAnimations().map((animation) => ({
          kind: animation instanceof CSSAnimation ? 'css' : 'script',
          timeline: animation.timeline?.constructor.name,
        })),
      )
      if (timeline)
        assert(
          inView.length > 0 &&
            inView.every(({ kind, timeline }) => kind === 'css' && timeline === 'ViewTimeline'),
          `${engine} ${mode}: in-view motion follows a view timeline ${JSON.stringify(inView)}`,
        )
      else
        assert(
          inView.every(({ kind }) => kind === 'script') &&
            opacities.some((opacity) => opacity > 0.05 && opacity < 0.95),
          `${engine} ${mode}: the runtime fallback plays in-view motion in time ${JSON.stringify(inView)}`,
        )
      assert.deepEqual(errors, [], `${engine} ${mode}: compiled motion and hydration`)
      results.push({
        engine,
        mode,
        test: `compiled entrances before hydration, no replay, in-view ${timeline ? 'view timeline' : 'runtime fallback'}`,
        passed: true,
      })

      const reduced = await context.newPage()
      const reducedErrors = watchErrors(reduced)
      await reduced.emulateMedia({ reducedMotion: 'reduce' })
      const releaseReduced = await holdScripts(reduced)
      try {
        await reduced.goto(`${origin}${route}`, { waitUntil: 'commit' })
        await reduced.locator('#compiled-plans').waitFor({ state: 'attached' })
        const samples = await reduced.evaluate(
          (selectors) =>
            new Promise((resolve) => {
              const found = []
              const start = performance.now()
              const sample = () => {
                for (const selector of selectors)
                  for (const element of document.querySelectorAll(selector))
                    found.push({
                      transform: getComputedStyle(element).transform,
                      opacity: Number(getComputedStyle(element).opacity),
                    })
                if (performance.now() - start > 400) resolve(found)
                else requestAnimationFrame(sample)
              }
              sample()
            }),
          entrances,
        )
        assert(
          samples.length > 0 &&
            samples.every(({ transform, opacity }) => opacity === 0 || resting(transform)),
          `${engine} ${mode}: reduced motion never moves a visible entrance`,
        )
      } finally {
        releaseReduced()
      }
      await reduced.locator('main[data-hydrated="true"]').waitFor()
      await settled(reduced)
      const shown = await presentation(reduced)
      assert(
        shown.every(({ transform, opacity }) => resting(transform) && opacity === '1'),
        `${engine} ${mode}: reduced entrances end visible ${JSON.stringify(shown)}`,
      )
      const reducedPlans = reduced.locator('#compiled-plans')
      await reducedPlans.evaluate((element) => element.scrollIntoView({ block: 'center' }))
      await expect
        .poll(() =>
          reducedPlans.evaluate((element) => {
            const style = getComputedStyle(element)
            return [style.opacity, style.transform]
          }),
        )
        .toEqual(['1', expect.stringMatching(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/)])
      assert.deepEqual(reducedErrors, [], `${engine} ${mode}: reduced compiled motion`)
      results.push({ engine, mode, test: 'compiled motion under reduced motion', passed: true })

      const horizons = await context.newPage()
      const horizonErrors = watchErrors(horizons)
      const releaseHorizons = await holdScripts(horizons)
      try {
        await horizons.goto(`${origin}/horizons-static/`, { waitUntil: 'commit' })
        await horizons.locator('.horizons-heading').waitFor({ state: 'attached' })
        await expect
          .poll(async () =>
            (await presentation(horizons, ['.horizons-heading'])).map(({ animations }) =>
              compiled(animations),
            ),
          )
          .toEqual([true])
      } finally {
        releaseHorizons()
      }
      await expect(horizons.locator('#horizons-next')).toBeEnabled()
      await settled(horizons, ['.horizons-heading'])
      const heading = await presentation(horizons, ['.horizons-heading'])
      assert.deepEqual(
        heading.map(({ animations, running }) => ({ compiled: compiled(animations), running })),
        [{ compiled: true, running: 0 }],
        `${engine} ${mode}: the Horizons heading enters from the served CSS`,
      )
      assert(resting(heading[0].transform), `${engine} ${mode}: the Horizons heading settles`)
      assert.deepEqual(horizonErrors, [], `${engine} ${mode}: Horizons heading`)
      results.push({ engine, mode, test: 'Horizons heading compiled entrance', passed: true })
    } finally {
      await browser.close()
    }
  }
  return results
}
