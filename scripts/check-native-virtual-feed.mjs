import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const [platform, device, mode] = process.argv.slice(2)
const keyboard = mode === '--keyboard'
const pulls = mode === '--sheet-pulls'
if (!['android', 'ios'].includes(platform) || !device || (mode && !keyboard && !pulls))
  throw new Error(
    'Usage: node scripts/check-native-virtual-feed.mjs android|ios DEVICE [--keyboard|--sheet-pulls]',
  )
// Use --env.virtualFeedCheck=reader for keyboard or assistive traversal on the measured feed.
const app = 'com.getcortexlabs.mavis.catalog'
const filename = 'virtual-feed-check.json'
const run = (command, args, timeout = 60000) =>
  execFileSync(command, args, { encoding: 'utf8', timeout }).trim()
const output = resolve(
  'artifacts/virtual-feed',
  platform,
  keyboard ? 'keyboard' : pulls ? 'sheet-pulls' : '.',
)
mkdirSync(output, { recursive: true })
rmSync(resolve(output, 'report.json'), { force: true })
// Keep XCUITest optional. It only supplies contacts; the catalog checks the actual stop and dismissal.
const xc = [
  '-project',
  resolve(output, 'MavisInput.xcodeproj'),
  '-scheme',
  'MavisInputTests',
  '-destination',
  'platform=iOS Simulator,id=' + device,
  '-derivedDataPath',
  resolve(output, 'derived'),
  '-parallel-testing-enabled',
  'NO',
]
if (pulls && platform === 'ios') {
  run('ruby', ['scripts/native-input-project.rb', output, 'test/native-input/SheetPulls.swift'])
  run('xcodebuild', [...xc, 'build-for-testing'], 300000)
}
let read
if (platform === 'android') {
  const adb = (...args) => run('adb', ['-s', device, ...args])
  adb(
    'install',
    '-r',
    resolve('examples/catalog/platforms/android/app/build/outputs/apk/debug/app-debug.apk'),
  )
  adb('shell', 'am', 'force-stop', app)
  if (pulls || keyboard) adb('shell', 'run-as', app, 'mkdir', '-p', 'files')
  adb('shell', 'run-as', app, 'rm', '-f', `files/${filename}`)
  adb(
    'shell',
    'run-as',
    app,
    ...(keyboard ? ['touch'] : ['rm', '-f']),
    'files/virtual-feed-keyboard',
  )
  adb('shell', 'run-as', app, ...(pulls ? ['touch'] : ['rm', '-f']), 'files/sheet-pulls')
  adb('shell', 'am', 'start', '-n', `${app}/com.tns.NativeScriptActivity`)
  read = () => JSON.parse(adb('shell', 'run-as', app, 'cat', `files/${filename}`))
} else {
  const sim = (...args) => run('xcrun', ['simctl', ...args])
  // A newly booted hosted simulator can spend more than a minute installing the runtime.
  run(
    'xcrun',
    [
      'simctl',
      'install',
      device,
      resolve('examples/catalog/platforms/ios/build/Debug-iphonesimulator/catalog.app'),
    ],
    300000,
  )
  const file = resolve(sim('get_app_container', device, app, 'data'), 'Documents', filename)
  const sheetMarker = resolve(file, '..', 'sheet-pulls')
  if (pulls) writeFileSync(sheetMarker, '')
  else rmSync(sheetMarker, { force: true })
  const marker = resolve(file, '..', 'virtual-feed-keyboard')
  if (keyboard) writeFileSync(marker, '')
  else rmSync(marker, { force: true })
  rmSync(file, { force: true })
  // First launch on a cold hosted simulator can take longer than ordinary simctl calls.
  run('xcrun', ['simctl', 'launch', '--terminate-running-process', device, app], 300000)
  read = () => JSON.parse(readFileSync(file, 'utf8'))
}
const sent = new Set()
let report,
  lastCase,
  typed = false
for (let attempt = 0; attempt < 210; attempt++) {
  await delay(1000)
  try {
    report = read()
  } catch {
    continue
  }
  // Preserve partial evidence even if the app crashes or a native call blocks the JS thread.
  writeFileSync(resolve(output, 'report.json'), JSON.stringify(report, null, 2))
  if (report.active !== lastCase) {
    lastCase = report.active
    console.log(`${platform}: ${lastCase}`)
  }
  const editor = report.samples?.find(
    (sample) => sample.name.endsWith('ready for keyboard input') && sample.valid,
  )
  if (keyboard && !typed && editor) {
    if (platform === 'ios')
      run(process.env.IDB || 'idb', ['ui', 'text', '--udid', device, 'Reply427'])
    else {
      const input = (...args) => run('adb', ['-s', device, 'shell', 'input', ...args])
      input('tap', String(editor.value.x), String(editor.value.y))
      await delay(700)
      input('text', 'Reply427')
    }
    typed = true
  }
  if (
    pulls &&
    platform === 'ios' &&
    !sent.size &&
    report.samples.some((s) => s.name.endsWith('pull from 100%') && s.valid)
  ) {
    sent.add('ios')
    run('xcodebuild', [...xc, 'test-without-building'], 120000)
  }
  if (pulls && platform === 'android') {
    for (const sample of report.samples.filter((s) => s.name.includes('pull from ') && s.valid)) {
      if (sent.has(sample.name)) continue
      const { x, y, end } = sample.value
      run('adb', [
        '-s',
        device,
        'shell',
        'input',
        'swipe',
        String(x),
        String(y),
        String(x),
        String(end),
        '350',
      ])
      sent.add(sample.name)
    }
  }
  if (report.done) break
}
if (!report?.done)
  throw new Error(
    `Virtual feed probe did not complete; last case: ${report?.active ?? 'startup'}. Partial report: ${output}/report.json`,
  )
console.log(JSON.stringify(report, null, 2))
if (
  pulls &&
  !report.samples.some((s) => s.name.endsWith('second pull closes the sheet') && s.valid)
)
  throw new Error('The sheet did not finish the two-contact check.')
if (keyboard && !typed) throw new Error('The keyboard fixture did not become ready.')
if (!Array.isArray(report.failures) || report.failures.length) process.exitCode = 1
