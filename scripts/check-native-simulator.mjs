import { execFileSync } from 'node:child_process'

// The first simctl command on a fresh hosted Mac also starts CoreSimulator, which has taken
// longer than a minute before answering.
const cold = 600000
const simctl = (args, timeout = cold) =>
  execFileSync('xcrun', ['simctl', ...args], { encoding: 'utf8', timeout }).trim()

// Starts the boot and returns, so the simulator finishes booting while the app builds.
export function startSimulator(family = 'iPhone') {
  const { devices } = JSON.parse(simctl(['list', 'devices', 'available', '--json']))
  for (const [runtime, entries] of Object.entries(devices)) {
    if (!runtime.includes('iOS')) continue
    const found = entries.find((entry) => entry.isAvailable && entry.name.startsWith(family))
    if (!found) continue
    const owned = found.state !== 'Booted'
    if (owned) simctl(['boot', found.udid])
    return { device: found.udid, runtime, owned }
  }
  throw new Error(`No available ${family} simulator`)
}

// A hosted Mac boots its simulator cold. That boot can pass three minutes, and the first
// launch after it can hang in SpringBoard without failing. Opening Settings proves that
// SpringBoard answers; a simulator that does not answer is restarted.
export function readySimulator(device, attempts = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      simctl(['bootstatus', device, '-b'])
      simctl(['launch', device, 'com.apple.Preferences'], 90000)
      break
    } catch (error) {
      if (attempt === attempts) throw error
      console.warn(`Simulator ${device} did not answer on attempt ${attempt}; restarting it.`)
      try {
        simctl(['shutdown', device], 120000)
      } catch {}
      simctl(['boot', device])
    }
  }
  try {
    simctl(['terminate', device, 'com.apple.Preferences'], 60000)
  } catch {}
}
