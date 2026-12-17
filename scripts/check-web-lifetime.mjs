// A production fixture with a test-only hook around the sheet's private runtime.
// Nothing here is imported by the catalog, the documentation or a shipped package.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { setTimeout as delay } from 'node:timers/promises'
import { readFileSync } from 'node:fs'
const seconds = Number(process.env.MAVIS_SOAK_SECONDS ?? 0)
assert(Number.isFinite(seconds) && seconds >= 0)
const { outputFiles } = await build({
  bundle: true,
  write: false,
  minify: true,
  platform: 'browser',
  target: 'es2022',
  define: {
    'process.env.NODE_ENV': '"production"',
    'import.meta.env.PROD': 'true',
    __VUE_OPTIONS_API__: 'true',
    __VUE_PROD_DEVTOOLS__: 'false',
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
  },
  plugins: [
    {
      name: 'observe-sheet-runtime',
      setup(b) {
        b.onLoad({ filter: /sheet-controller\.js$/ }, ({ path }) => {
          const code = readFileSync(path, 'utf8')
          const from = 'createWebRuntime(panel.ownerDocument)'
          assert(code.includes(from))
          return { contents: code.replace(from, 'window.trackSheet(' + from + ')') }
        })
      },
    },
  ],
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {createApp, h, KeepAlive, ref, nextTick} from 'vue'
import {MBox,MButton,MSheet} from '@getcortexlabs/mavis-web'
import {createMavisServices} from '@getcortexlabs/mavis-web/services'
import {createMotionContext,motionContextKey} from './packages/web/dist/motion-context.js'
import {inspect} from '@rafaelaugusto/jolt/web/diagnostics'
const raf=requestAnimationFrame.bind(window)
let frames=0
window.requestAnimationFrame=fn=>raf(t=>{frames++;fn(t)})
const context=createMotionContext()
const lease=context.acquire(document)
let runtimes=[]
window.trackSheet=r=>{runtimes.push(r);return r}
const wait=n=>new Promise(done=>setTimeout(done,n))
const settle=async()=>{await nextTick();await wait(180)}
const seen=[]
const read=()=>({shared:inspect(lease.runtime),sheets:runtimes.map(r=>inspect(r))})
window.cycle=async()=>{
 const active=ref(true), open=ref(true)
 const host=document.createElement('div')
 document.body.append(host)
 const panel={render(){return h(MBox,{},()=>[h(MButton,{text:'Edit'}),h(MSheet,{open:open.value,title:'Edit',snapPoints:['40%','100%']},()=>h(MButton,{text:'Save'}))])}}
 const app=createApp({render:()=>h(KeepAlive,{},()=>active.value?h(panel):null)})
 app.use(createMavisServices())
 app.provide(motionContextKey,context)
 const before=read()
 app.mount(host)
 await settle()
 for(let attempt=0;!runtimes.length&&attempt<30;attempt++)await wait(50)
 if(!document.querySelector('dialog[open]')||!runtimes.length)throw Error('Missing enhanced sheet')
 const mounted=read()
 seen.push(new WeakRef(host.querySelector('button')),new WeakRef(document.querySelector('dialog[open]')))
 open.value=false
 await settle()
 for(let attempt=0;document.querySelector('dialog[open]')&&attempt<24;attempt++)await wait(50)
 if(document.querySelector('dialog[open]'))throw Error('Still open')
 const closed=read()
 open.value=true
 await settle()
 active.value=false
 await settle()
 const cached=read()
 active.value=true
 await settle()
 if(!document.querySelector('dialog[open]'))throw Error('Cached sheet did not return')
 app.unmount()
 host.remove()
 await settle()
 const disposed=read()
 runtimes=[]
 const last=frames
 await wait(300)
 return {before,mounted,closed,cached,disposed,idleFrames:frames-last}
}
window.collect=()=>{const n=seen.filter(w=>w.deref()).length;seen.length=0;return n}
window.finish=()=>{lease.release();return read().shared}
`,
  },
})
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setContent('<html><body></body></html>')
  await page.addScriptTag({ content: outputFiles[0].text })
  const cdp = await page.context().newCDPSession(page)
  const start = Date.now()
  let rounds = 0
  do {
    const result = await page.evaluate(() => window.cycle())
    if (!rounds) console.log(JSON.stringify(result))
    for (const stage of ['before', 'mounted', 'closed', 'cached', 'disposed']) {
      const { shared, sheets } = result[stage]
      for (const r of [shared, ...sheets]) {
        assert.equal(r.backend, 'core', stage)
        assert.equal(r.detachedTargets, 0, stage)
        if (stage !== 'mounted') {
          for (const key of ['registeredInputs', 'activeInputs', 'frameTasks', 'animations'])
            assert.equal(r[key], 0, stage + ' ' + key)
          assert(!r.framePending)
        }
      }
      if (stage === 'disposed') assert(sheets.every((r) => r.disposed))
    }
    assert.equal(result.idleFrames, 0)
    await cdp.send('HeapProfiler.collectGarbage')
    assert.equal(await page.evaluate(() => window.collect()), 0, 'Detached controls survived GC')
    assert.deepEqual(errors, [])
    rounds++
    if (rounds % 30 === 0) console.log(rounds, (Date.now() - start) / 1000)
    if (Date.now() - start < seconds * 1000) await delay(3000)
  } while (Date.now() - start < seconds * 1000)
  const final = await page.evaluate(() => window.finish())
  assert(final.disposed)
  console.log(JSON.stringify({ rounds, seconds: (Date.now() - start) / 1000, final }))
} finally {
  await browser.close()
}
