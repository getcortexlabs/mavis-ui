import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Keep one record per failed attempt, even when a subsequent boot succeeds.
// Ask only about the selected simulator and its launch services.
export function simulatorDiagnostics(device, output, stage, error) {
  try {
    mkdirSync(output, { recursive: true })
    const file = join(output, 'simulator-' + stage + '-' + Date.now() + '.txt')
    writeFileSync(file, String(error) + '\n')
    for (const args of [
      ['list', 'devices', 'available', '--json'],
      [
        'spawn',
        device,
        'log',
        'show',
        '--last',
        '3m',
        '--style',
        'compact',
        '--predicate',
        'process IN {"SpringBoard","runningboardd","launchd_sim","installd","backboardd"}',
      ],
    ]) {
      const result = spawnSync('xcrun', ['simctl', ...args], {
        encoding: 'utf8',
        timeout: 15000,
        maxBuffer: 4 * 1024 * 1024,
      })
      let text = result.stdout ?? ''
      if (args[0] === 'list' && result.status === 0)
        text = JSON.stringify(
          Object.values(JSON.parse(text).devices)
            .flat()
            .find((entry) => entry.udid === device),
        )
      writeFileSync(file, [text, result.stderr, result.error?.message].join('\n'), { flag: 'a' })
    }
  } catch (err) {
    console.warn('Simulator diagnostics unavailable', err.message)
  }
}

// The first simctl command on a fresh hosted Mac also starts CoreSimulator, which has taken
// longer than a minute before answering.
const cold = 600000
const simctl = (args, timeout = cold) =>
  execFileSync('xcrun', ['simctl', ...args], { encoding: 'utf8', timeout }).trim()

// Pick a simulator before booting so failures can be attributed to the selected device.
// MAVIS_IOS_SIMULATOR lists the simulators to use, separated by commas, on a Mac that
// runs several jobs at once or whose other simulators are busy.
export function startSimulator(family = 'iPhone') {
  const { devices } = JSON.parse(simctl(['list', 'devices', 'available', '--json']))
  const available = Object.entries(devices)
    .filter(([runtime]) => runtime.includes('iOS'))
    .flatMap(([runtime, entries]) =>
      entries.filter((entry) => entry.isAvailable).map((entry) => ({ ...entry, runtime })),
    )
  const reserved = (process.env.MAVIS_IOS_SIMULATOR ?? '').split(',').filter(Boolean)
  const found =
    available.find(
      (entry) =>
        reserved.includes(entry.udid) && entry.deviceTypeIdentifier?.includes(`.${family}-`),
    ) ??
    (!reserved.length && available.find((entry) => entry.name.startsWith(family)))
  if (!found) throw new Error(`No available ${family} simulator`)
  const owned = found.state !== 'Booted'
  return { device: found.udid, runtime: found.runtime, owned }
}

// A hosted Mac boots its simulator cold. That boot can pass three minutes, and the first
// launch after it can hang in SpringBoard without failing. Opening Settings proves that
// SpringBoard answers; a simulator that does not answer is restarted.
export function readySimulator(device, output, owned = true, attempts = 2) {
  for (let attempt = 1; ; attempt++) {
    try {
      simctl(['bootstatus', device, '-b'])
      simctl(['launch', device, 'com.apple.Preferences'], 90000)
      break
    } catch (error) {
      simulatorDiagnostics(device, output, 'boot-' + attempt, error)
      if (!owned || attempt === attempts) throw error
      console.warn(`Simulator ${device} did not answer on attempt ${attempt}; restarting it.`)
      try {
        simctl(['shutdown', device], 120000)
      } catch {}
      // bootstatus -b starts the selected simulator after shutdown.
    }
  }
  try {
    simctl(['terminate', device, 'com.apple.Preferences'], 60000)
  } catch {}
}
