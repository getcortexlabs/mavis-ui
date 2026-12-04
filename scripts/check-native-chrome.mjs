// Build the catalog with --env.chromeCheck or --env.replacementCheck, matching the selected probe.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { nativeRecording } from './native-recording.mjs'

const [platform, device, ...flags] = process.argv.slice(2)
if (
  !['ios', 'android'].includes(platform) ||
  !device ||
  flags.some((flag) => !['--record', '--solid', '--replacements', '--reduced'].includes(flag))
)
  throw new Error(
    'Usage: node scripts/check-native-chrome.mjs ios|android DEVICE [--record] [--solid] [--replacements] [--reduced]',
  )
const probe = flags.includes('--replacements') ? 'replacement' : 'chrome'
const app = 'com.getcortexlabs.mavis.catalog'
const out = resolve('artifacts', probe, device)
mkdirSync(out, { recursive: true })
const run = (cmd, args, input) =>
  execFileSync(cmd, args, {
    encoding: 'utf8',
    input,
    stdio: ['pipe', 'pipe', 'pipe'],
    timeout: 180000,
  }).trim()
const sim = (...args) => run('xcrun', ['simctl', ...args])
const adb = (...args) => run('adb', ['-s', device, ...args])
let documents
if (platform === 'ios') {
  sim('install', device, 'examples/catalog/platforms/ios/build/Debug-iphonesimulator/catalog.app')
  documents = resolve(sim('get_app_container', device, app, 'data'), 'Documents')
  mkdirSync(documents, { recursive: true })
} else {
  adb(
    'install',
    '-r',
    'examples/catalog/platforms/android/app/build/outputs/apk/debug/app-debug.apk',
  )
  adb('shell', 'am', 'force-stop', app)
}
function write(file, value) {
  if (documents) writeFileSync(resolve(documents, file), value)
  else run('adb', ['-s', device, 'shell', 'run-as', app, 'tee', 'files/' + file], value)
}
function read() {
  try {
    return JSON.parse(
      documents
        ? readFileSync(resolve(documents, `${probe}-check.json`), 'utf8')
        : adb('shell', 'run-as', app, 'cat', `files/${probe}-check.json`),
    )
  } catch {
    return undefined
  }
}
const capture = flags.includes('--record')
write(`${probe}-check.json`, '{}')
write(
  `${probe}-check-request.json`,
  JSON.stringify({
    capture,
    solid: flags.includes('--solid'),
    reduced: flags.includes('--reduced'),
  }),
)
if (documents) sim('launch', '--terminate-running-process', device, app)
else adb('shell', 'am', 'start', '-n', app + '/com.tns.NativeScriptActivity')
let stop
try {
  for (let attempt = 0; attempt < 200; attempt++) {
    await delay(300)
    const report = read()
    if (!report) continue
    if (capture && !stop && report.samples)
      stop = await nativeRecording(platform, device, resolve(out, 'recording.mp4'), {
        fixedRateEmulator: true,
      })
    if (!report.done) continue
    console.log(JSON.stringify(report, null, 2))
    writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2))
    if (report.errors.length) process.exitCode = 1
    break
  }
  if (!read()?.done) throw new Error(probe + ' probe timed out: ' + JSON.stringify(read()))
} finally {
  await stop?.()
}
