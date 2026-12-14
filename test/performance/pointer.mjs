import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { resolve } from 'node:path'

const roots = process.argv.slice(2)
if (roots.length !== 2)
  throw Error('Usage: node test/performance/pointer.mjs BASE_CHECKOUT CANDIDATE_CHECKOUT')
const b = await chromium.launch()
try {
  for (const root of roots) {
    const server = await preview({
      root: resolve(root, 'examples/catalog-web'),
      preview: { host: '127.0.0.1', port: 0 },
    })
    try {
      for (const id of ['button', 'card']) {
        const p = await b.newPage({ viewport: { width: 390, height: 844 } })
        const errors = []
        p.on('pageerror', (e) => errors.push(e.message))
        p.on('console', (msg) => {
          if (msg.type() === 'error') errors.push(msg.text())
        })
        await p.goto(server.resolvedUrls.local[0] + '#/preview/' + id + '?lang=en')
        const host =
          id === 'button'
            ? p.getByRole('button', { name: 'Next', exact: true })
            : p.locator('#card-demo-open')
        await host.scrollIntoViewIfNeeded()
        const box = await host.boundingBox()
        await p.mouse.move(box.x + box.width * 0.15, box.y + box.height * 0.4)
        await p.waitForTimeout(550)
        const client = await p.context().newCDPSession(p)
        await client.send('Performance.enable')
        const layouts = async () =>
          (await client.send('Performance.getMetrics')).metrics.find(
            (m) => m.name === 'LayoutCount',
          ).value
        for (const dirty of [false, true]) {
          const start = await layouts()
          const data = await host.evaluate(async (el, dirty) => {
            const probe = document.createElement('div')
            probe.style.position = 'absolute'
            probe.style.top = '0'
            document.body.append(probe)
            const light = el.querySelector('.m-button-glow > span, .m-card-glare > span')
            const read = () => new DOMMatrixReadOnly(getComputedStyle(light).transform).m41
            const before = read()
            const orig = el.getBoundingClientRect.bind(el)
            const rect = orig()
            let reads = 0
            el.getBoundingClientRect = () => {
              reads++
              return orig()
            }
            const samples = []
            for (let j = 0; j < 22; j++) {
              const start = performance.now()
              for (let i = 0; i < 120; i++) {
                if (dirty) probe.style.width = (i % 2 ? 10 : 11) + 'px'
                const dx = Boolean(j % 2) !== dirty ? i : 119 - i
                el.dispatchEvent(
                  new PointerEvent('pointermove', {
                    pointerType: 'mouse',
                    pointerId: 1,
                    clientX: rect.left + rect.width * (0.15 + (0.7 * dx) / 119),
                    clientY: rect.top + rect.height * 0.4,
                    bubbles: true,
                  }),
                )
              }
              samples.push(performance.now() - start)
              await new Promise((r) => requestAnimationFrame(r))
            }
            const immediate = reads
            await new Promise((r) => setTimeout(r, 700))
            const after = read()
            probe.remove()
            el.getBoundingClientRect = orig
            const timed = samples.slice(2).sort((a, b) => a - b)
            return {
              before,
              after,
              goal: el.offsetWidth * (dirty ? 0.15 : 0.85),
              reads: immediate,
              settledReads: reads,
              medianMs: (timed[9] + timed[10]) / 2,
            }
          }, dirty)
          console.log(
            JSON.stringify({
              root,
              id,
              dirty,
              ...data,
              layouts: (await layouts()) - start,
              browser: b.version(),
            }),
          )
          if (Math.abs(data.after - data.goal) > 1 || errors.length)
            throw Error('Unexpected hover position or playback errors ' + errors.join(', '))
        }
        await p.mouse.move(1, 1)
        await p.waitForTimeout(360)
        await p.close()
      }
    } finally {
      await server.close()
    }
  }
} finally {
  await b.close()
}
