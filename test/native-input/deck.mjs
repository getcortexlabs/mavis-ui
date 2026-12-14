import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'

// The installed debug catalog starts at /checks/deck with the touch observation probe.
const device = process.argv[2]
if (!device) throw new Error('Expected an Android emulator serial.')
const app = process.env.MAVIS_CATALOG_ID || 'com.getcortexlabs.mavis.catalog'
const adb = (...args) =>
  execFileSync('adb', ['-s', device, ...args], { encoding: 'utf8', timeout: 15000, stdio: 'pipe' })
const file = (...args) => adb('shell', 'run-as', app, ...args)
const read = () => JSON.parse(file('cat', 'files/touch-check.json'))
async function wait(check, label) {
  let last
  for (let i = 0; i < 80; i++) {
    await delay(150)
    try {
      last = read()
    } catch {
      continue
    }
    assert.deepEqual(last.errors, [])
    if (check(last.views, last)) return last.views
  }
  throw new Error(label + ' ' + JSON.stringify(last))
}
const pixel = (x) => String(Math.round(x))
function point(id) {
  const { views, scale } = read()
  const target = views[id]
  return {
    x: (target.x + target.width / 2) * scale,
    y: (target.y + target.height / 2) * scale,
    scale,
  }
}
function tap(id) {
  const { x, y } = point(id)
  adb('shell', 'input', 'tap', pixel(x), pixel(y))
}
function swipe(distance, dy = 0) {
  const { x, y, scale } = point('controlled-card')
  adb(
    'shell',
    'input',
    'swipe',
    pixel(x),
    pixel(y),
    pixel(x + distance * scale),
    pixel(y + dy * scale),
    '470',
  )
}
const status = (text) => wait((views) => views['deck-state']?.text.includes(text), text)
async function inspect(expected) {
  tap('read')
  const values = await wait((views) => expected.test(views['deck-stats']?.text), String(expected))
  console.log(values['deck-stats'].text, values['deck-state'].text)
}
adb('shell', 'am', 'force-stop', app)
file('rm', '-f', 'files/touch-check.json')
adb('shell', 'am', 'start', '-n', app + '/com.tns.NativeScriptActivity')
await wait((views) => views.read?.width > 0, 'deck')
await inspect(/0 releases · 0 moves · 1 active/)
tap('refuse')
swipe(135)
await status('forest · 1 request · forest:accept')
await inspect(/[1-9]\d+ frames · 1 release · 0 moves · 1 active/)
tap('refuse')
swipe(-135)
await status('coast · 2 requests · forest:accept, forest:reject')
await inspect(/2 releases · 0 moves · 1 active/)
tap('disable')
swipe(135)
await inspect(/2 releases · 0 moves · 0 active/)
tap('disable')
tap('toggle')
await wait((views) => !views.controlled, 'detached')
tap('toggle')
await wait((views) => views['controlled-card']?.width > 0, 'attached')
await inspect(/2 releases · 0 moves · 1 active/)
tap('mode')
swipe(135)
await status('city · 3 requests')
await inspect(/2 releases · [1-9]\d* moves · 0 active/)
tap('mode')
swipe(0, -120)
await wait(
  (views, data) => data.scroll > 20 && views['deck-state']?.text.includes('city · 3 requests'),
  'vertical scroller',
)
