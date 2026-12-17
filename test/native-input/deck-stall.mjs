// Read one OS drag from the installed debug catalog, after the controlled release test.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
const [platform, device] = process.argv.slice(2)
const app = 'com.getcortexlabs.mavis.catalog'
if (!device || !['android', 'ios'].includes(platform))
  throw Error('Expected android SERIAL or ios UDID')
const file =
  platform === 'android'
    ? execFileSync('adb', ['-s', device, 'shell', 'run-as', app, 'cat', 'files/touch-check.json'], {
        encoding: 'utf8',
      })
    : readFileSync(
        join(
          execFileSync('xcrun', ['simctl', 'get_app_container', device, app, 'data'], {
            encoding: 'utf8',
          }).trim(),
          'Documents/touch-check.json',
        ),
        'utf8',
      )
const { stall, errors } = JSON.parse(file)
console.log(platform, stall)
assert.deepEqual(errors, [])
assert(stall?.elapsed >= 85, 'Missing the held contact in the deck-stall build')
for (const { x, tilt, stamp, back } of [stall.before, stall.after]) {
  const progress = x / 90
  assert(progress > 0.1 && progress < 1)
  assert(Math.abs(tilt - progress * 8) < 0.15, 'card tilt')
  assert(Math.abs(stamp - progress) < 0.02, 'stamp opacity')
  assert(Math.abs(back - 6 * (1 - progress)) < 0.15, 'back layer')
}
