import { execFile } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { promisify } from 'node:util'

const execute = promisify(execFile)

export async function simctl(args, timeout = 180000) {
  const { stdout } = await execute('xcrun', ['simctl', ...args], { timeout })
  return stdout.trim()
}

function timedOut(error) {
  return error.killed === true && error.code === null && error.signal === 'SIGTERM'
}

function diagnostic(output, label, device, error) {
  const message = [device, error.message, error.signal, error.stdout, error.stderr].join('\n')
  writeFileSync(resolve(output, label + '.txt'), message)
}

// Verify SpringBoard can launch an Apple app before installing the app under test.
// A timeout here is independent of the adapter; only this preflight can be repeated.
export async function prepareSimulator(framework, output, sim = simctl) {
  const { devices } = JSON.parse(await sim(['list', 'devices', 'available', '--json']))
  const profiles = Object.entries(devices)
    .filter(([runtime]) => runtime.includes('iOS'))
    .flatMap(([runtime, inventory]) => inventory.map((device) => ({ runtime, device })))
  const profile = profiles.find(
    ({ device }) => device.isAvailable && device.deviceTypeIdentifier?.includes('.iPhone-'),
  )
  if (!profile) throw new Error('No available iPhone simulator')
  const model = profile.device.deviceTypeIdentifier
  for (let attempt = 1; attempt <= 2; attempt++) {
    const device = await sim([
      'create',
      'Mavis ' + framework + ' ' + process.pid,
      model,
      profile.runtime,
    ])
    try {
      await sim(['boot', device])
      await sim(['bootstatus', device, '-b'])
      await sim(['launch', device, 'com.apple.Preferences'], 60000)
      await sim(['terminate', device, 'com.apple.Preferences'])
      return device
    } catch (error) {
      diagnostic(output, 'simulator-preflight-' + attempt, device, error)
      try {
        await sim(
          ['io', device, 'screenshot', resolve(output, 'simulator-preflight-' + attempt + '.png')],
          10000,
        )
      } catch {
        /* The simulator may be unresponsive. */
      }
      try {
        await sim(['delete', device])
      } catch (cleanupError) {
        throw new AggregateError([error, cleanupError], 'Simulator preflight and disposal failed', {
          cause: error,
        })
      }
      const simulatorTimedOut =
        error.code === 60 && error.stderr?.includes('domain=NSPOSIXErrorDomain, code=60')
      if ((!timedOut(error) && !simulatorTimedOut) || attempt === 2) throw error
    }
  }
}

export async function launchAdapter(device, app, reportStarted, output, sim = simctl) {
  try {
    // The app has never run in this simulator. No terminate-and-relaunch is needed.
    await sim(['launch', device, app], 300000)
  } catch (error) {
    diagnostic(output, 'adapter-launch', device, error)
    if (!timedOut(error) || !reportStarted()) throw error
    // beginAcceptance wrote in the new container. Continue checking this exact run.
  }
}
