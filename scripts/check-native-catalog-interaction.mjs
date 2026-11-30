import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { nativeRecording } from './native-recording.mjs'
const [platform, device, demo, lang = 'en', theme = 'mavis', option] = process.argv.slice(2)
assert(
  ['android', 'ios'].includes(platform) && device,
  'Expected a native platform and dedicated device ID.',
)
assert(
  [
    'timeline',
    'tour',
    'swipe-actions',
    'pagination',
    'combined-values',
    'seekable-scene',
    'section-scroll',
    'list-exits',
    'horizontal-sortable',
  ].includes(demo),
  'Unsupported catalog scenario.',
)
assert(
  ['en', 'pt'].includes(lang) && ['mavis', 'midnight'].includes(theme),
  'Unsupported locale or theme.',
)
const realTouch = option === '--touch'
const capture = option === '--record' || realTouch
assert(!realTouch || demo === 'swipe-actions', 'OS touch driver supports SwipeActions.')
const output = resolve(
  'artifacts/catalog-layout-fixes',
  demo,
  platform,
  lang,
  theme,
  ...(realTouch ? ['touch'] : []),
)
mkdirSync(output, { recursive: true })
for (const name of [
  'initial.png',
  'final.png',
  'acceptance.json',
  ...(capture ? ['recording.mp4'] : []),
])
  rmSync(resolve(output, name), { force: true })
const app = 'com.getcortexlabs.mavis.catalog'
const run = (command, args, options = {}) =>
  execFileSync(command, args, {
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
    timeout: 45000,
    ...options,
  })
const sim = (...args) => run('xcrun', ['simctl', ...args])
const adb = (...args) => run('adb', ['-s', device, ...args])
const documents =
  platform === 'ios'
    ? resolve(sim('get_app_container', device, app, 'data').trim(), 'Documents')
    : ''
const file = (suffix) => 'catalog-interaction-' + suffix
function write(name, value) {
  if (platform === 'ios') writeFileSync(resolve(documents, name), value)
  else run('adb', ['-s', device, 'shell', 'run-as', app, 'tee', 'files/' + name], { input: value })
}
function read(name) {
  try {
    return platform === 'ios'
      ? readFileSync(resolve(documents, name), 'utf8')
      : adb('shell', 'run-as', app, 'cat', 'files/' + name)
  } catch {
    return ''
  }
}
async function wait(name) {
  for (let attempt = 0; attempt < 250; attempt++) {
    const value = read(name)
    if (value.trim()) return value
    if (name === file('ready.txt')) {
      const earlyResult = read(file('result.json'))
      if (earlyResult.trim()) throw new Error(earlyResult)
    }
    await delay(120)
  }
  throw new Error('Timed out waiting for ' + name)
}
function screenshot(name) {
  const path = resolve(output, name + '.png')
  if (platform === 'ios') sim('io', device, 'screenshot', path)
  else
    writeFileSync(
      path,
      run('adb', ['-s', device, 'exec-out', 'screencap', '-p'], {
        encoding: 'buffer',
        maxBuffer: 16e6,
      }),
    )
}
if (platform === 'ios') {
  try {
    sim('terminate', device, app)
  } catch {}
} else {
  adb('shell', 'am', 'force-stop', app)
  adb('shell', 'run-as', app, 'mkdir', '-p', 'files')
}
for (const name of [
  'request.json',
  'result.json',
  'ready.txt',
  'start.txt',
  'geometry.json',
  'swipe-targets.json',
  'swipe-finished.txt',
].map(file)) {
  if (platform === 'ios') rmSync(resolve(documents, name), { force: true })
  else adb('shell', 'run-as', app, 'rm', '-f', 'files/' + name)
}
write(
  file('request.json'),
  JSON.stringify({ demo, lang, theme, waitForCapture: true, manualInput: realTouch }),
)
if (platform === 'ios') sim('launch', device, app)
else adb('shell', 'am', 'start', '-n', app + '/com.tns.NativeScriptActivity')
await wait(file('ready.txt'))
await delay(1250)
screenshot('initial')
async function startCapture() {
  const movie = resolve(output, 'recording.mp4')
  if (platform !== 'android' || !device.startsWith('emulator-'))
    return nativeRecording(platform, device, movie)
  // ADB screenrecord omits long stretches with no display damage. The emulator's
  // own encoder samples its display at a fixed rate, retaining the final selection.
  const capture = resolve(output, 'display.webm')
  rmSync(capture, { force: true })
  adb('emu', 'screenrecord', 'start', '--fps', '30', capture)
  return () => {
    adb('emu', 'screenrecord', 'stop')
    run('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-i',
      capture,
      '-an',
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-crf',
      '19',
      movie,
    ])
  }
}
let stop
try {
  if (capture) {
    stop = await startCapture()
    await delay(850)
  }
  write(file('start.txt'), 'start')
  let touchEvidence
  if (realTouch) {
    const { performCatalogSwipe } = await import('./catalog-swipe-input.mjs')
    touchEvidence = await performCatalogSwipe(platform, device, lang, output)
  }
  const result = JSON.parse(await wait(file('result.json')))
  if (touchEvidence) result.evidence = touchEvidence
  writeFileSync(resolve(output, 'acceptance.json'), JSON.stringify(result, null, 2) + '\n')
  screenshot('final')
  if (capture) await delay(1100)
  assert(!result.error, result.error)
  console.log(JSON.stringify(result))
} finally {
  await stop?.()
}
