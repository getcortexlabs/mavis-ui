import { execFileSync } from 'node:child_process'

// The first simctl command on a fresh hosted Mac also starts CoreSimulator, which has taken
// longer than a minute before answering.
const cold = 600000
const simctl = (args, timeout = cold) =>
  execFileSync('xcrun', ['simctl', ...args], { encoding: 'utf8', timeout }).trim()

// Starts the boot and returns, so the simulator finishes booting while the app builds.
// MAVIS_IOS_SIMULATOR lists the simulators to use, separated by commas, on a Mac that
// runs several jobs at once or whose other simulators are busy.
export function startSimulator(family = 'iPhone') {
  const { devices } = JSON.parse(simctl(['list', 'devices', 'available', '--json']))
  const available = Object.entries(devices)
    .filter(([runtime]) => runtime.includes('iOS'))
    .flatMap(([runtime, entries]) =>
      entries.filter((entry) => entry.isAvailable).map((entry) => ({ ...entry, runtime })),
    )
  const reserved = (process.env.MAVIS_IOS_SIMULATOR ?? '').split(',')
  const found =
    available.find(
      (entry) =>
        reserved.includes(entry.udid) && entry.deviceTypeIdentifier?.includes(`.${family}-`),
    ) ?? available.find((entry) => entry.name.startsWith(family))
  if (!found) throw new Error(`No available ${family} simulator`)
  const owned = found.state !== 'Booted'
  if (owned) simctl(['boot', found.udid])
  return { device: found.udid, runtime: found.runtime, owned }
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
