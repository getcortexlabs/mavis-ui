import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const run = (command, args, options) =>
  execFileSync(command, args, { encoding: 'utf8', timeout: 20000, ...options })

function swipeIOS(device, output) {
  const work = mkdtempSync(resolve(output, 'touch-run-'))
  run(process.env.RUBY || 'ruby', [
    'scripts/native-input-project.rb',
    work,
    'test/native-input/CatalogSwipeTests.swift',
  ])
  const log = resolve(output, 'system-input.log')
  try {
    writeFileSync(
      log,
      run(
        'xcodebuild',
        [
          'test',
          '-project',
          resolve(work, 'MavisInput.xcodeproj'),
          '-scheme',
          'MavisInputTests',
          '-destination',
          `platform=iOS Simulator,id=${device}`,
          '-parallel-testing-enabled',
          'NO',
          '-maximum-concurrent-test-simulator-destinations',
          '1',
          '-derivedDataPath',
          resolve(output, 'touch-build'),
          '-resultBundlePath',
          resolve(work, 'result.xcresult'),
          'CODE_SIGNING_ALLOWED=NO',
        ],
        { timeout: 300000, maxBuffer: 20 * 1024 * 1024 },
      ),
    )
  } catch (error) {
    writeFileSync(log, String(error.stdout || '') + String(error.stderr || ''))
    throw new Error(`The swipe UI test failed. See ${log}`, { cause: error })
  }
}

async function swipeAndroid(device, lang, output) {
  const adb = (...args) => run('adb', ['-s', device, ...args])
  const files = (...args) => adb('shell', 'run-as', 'com.getcortexlabs.mavis.catalog', ...args)
  const labels =
    lang === 'pt'
      ? ['Favoritar', 'Desmarcar', 'Arquivar', 'Desfazer']
      : ['Star', 'Unstar', 'Archive', 'Undo archive']
  async function waitFor(check, description) {
    let last
    for (let attempt = 0; attempt < 60; attempt++) {
      try {
        last = JSON.parse(files('cat', 'files/catalog-interaction-swipe-targets.json'))
      } catch {}
      if (last && check(last)) return last
      await delay(100)
    }
    writeFileSync(resolve(output, 'system-input-failure.json'), JSON.stringify(last ?? {}, null, 2))
    throw new Error(`Timed out waiting for ${description}`)
  }
  const closed = (sample) => sample.message && Math.abs(sample.offset) < sample.scale
  const pixel = (value) => String(Math.round(value))
  const tap = (box) =>
    adb('shell', 'input', 'tap', pixel(box.x + box.width / 2), pixel(box.y + box.height / 2))
  for (const [index, label] of labels.slice(0, 3).entries()) {
    const { message, scale } = await waitFor(closed, 'the closed message')
    const x = message.x + message.width / 2,
      y = message.y + message.height / 2
    const direction = index === 2 ? -1 : 1
    adb(
      'shell',
      'input',
      'swipe',
      pixel(x),
      pixel(y),
      pixel(x + direction * 120 * scale),
      pixel(y),
      '420',
    )
    const open = await waitFor(
      (s) => s.actions[label] && Math.abs(s.offset / s.scale - direction * 96) <= 1,
      label,
    )
    await delay(750)
    tap(open.actions[label])
    if (index < 2) {
      await waitFor(
        (s) => closed(s) && s.result === 'favorite' && s.actions[labels[1 - index]],
        'favorite toggle and row closure',
      )
      await delay(450)
    }
  }
  const undo = labels[3]
  const empty = await waitFor(
    (s) => !s.message && s.result === 'archive' && s.actions[undo],
    'the archived message and undo control',
  )
  await delay(850)
  tap(empty.actions[undo])
  await waitFor(
    (s) => closed(s) && !s.actions[undo] && s.result === 'archive',
    'undo to restore the message',
  )
  run(
    'adb',
    [
      '-s',
      device,
      'shell',
      'run-as',
      'com.getcortexlabs.mavis.catalog',
      'tee',
      'files/catalog-interaction-swipe-finished.txt',
    ],
    { input: 'done' },
  )
}

export async function performCatalogSwipe(platform, device, lang, output) {
  if (platform === 'ios') swipeIOS(device, output)
  else if (platform === 'android') await swipeAndroid(device, lang, output)
  else throw new Error(`Unsupported swipe platform: ${platform}`)
  return {
    input: platform === 'ios' ? 'XCTest coordinate swipes and taps' : 'adb input swipe and tap',
    language: lang,
    archivedAndRestored: true,
  }
}
