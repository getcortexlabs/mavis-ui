import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { performance } from 'node:perf_hooks'
const reference = process.argv[2]
if (!reference) throw Error('Expected the path to the built baseline checkout')
const ids = Array.from({ length: 10000 }, (_, i) => String(i))
const implementations = await Promise.all(
  [reference, process.cwd()].map(async (root) => {
    const { VirtualRows } = await import(
      pathToFileURL(resolve(root, 'packages/core/dist/virtual-rows.js')).href
    )
    const m = new VirtualRows(64)
    m.setKeys(ids)
    return () => {
      let check = 0
      const start = performance.now()
      for (let i = 0; i < 200; i++) {
        const k = (i * 97) % 500
        m.measure(ids[k], 32 + (i % 11))
        check += m.indexAt(m.totalHeight * 0.77) + m.top(5000)
        m.invalidate(ids[k])
        check += m.totalHeight
      }
      return { check, elapsed: performance.now() - start }
    }
  }),
)
const results = [[], []]
for (let run = 0; run < 25; run++) {
  let check
  for (const i of [run % 2, 1 - (run % 2)]) {
    const { elapsed, check: c } = implementations[i]()
    if (check !== undefined && c !== check) throw Error('geometry differs')
    if (run >= 5) results[i].push(elapsed)
    check = c
  }
}
for (const [i, x] of results.entries()) {
  x.sort((a, b) => a - b)
  console.log(i === 0 ? 'baseline' : 'candidate', 'ms median p95', (x[9] + x[10]) / 2, x[18])
}
