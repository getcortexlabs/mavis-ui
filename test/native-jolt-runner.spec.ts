import { afterEach, describe, expect, it } from 'vitest'
import { readdir, mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const temporary: string[] = []
afterEach(async () => {
  await Promise.all(temporary.splice(0).map((path) => rm(path, { recursive: true, force: true })))
})

// Exercise the real orchestrator without launching an SDK or native application.
async function run(platform: 'android' | 'ios', failure: boolean, hangs = false, reserved = '') {
  const cwd = await mkdtemp(join(tmpdir(), 'mavis-jolt-cleanup-'))
  temporary.push(cwd)
  const catalog = join(cwd, 'examples/catalog')
  const installed = join(catalog, 'node_modules/@rafaelaugusto/jolt')
  await mkdir(installed, { recursive: true })
  await writeFile(
    join(catalog, 'package.json'),
    JSON.stringify({
      dependencies: { '@rafaelaugusto/jolt': '0.1.0-rc.18' },
      devDependencies: { '@nativescript/android': '9.1.1', '@nativescript/ios': '9.1.0' },
    }),
  )
  await writeFile(join(installed, 'package.json'), JSON.stringify({ version: '0.1.0-rc.18' }))
  const preload = join(cwd, 'sdk.mjs')
  await writeFile(
    preload,
    String.raw`import child from 'node:child_process'
import { syncBuiltinESMExports } from 'node:module'
import { appendFileSync } from 'node:fs'
child.spawnSync = (command,args)=>({status:0,stderr:'',stdout:args.includes('list')?JSON.stringify({devices:{}}):'SpringBoard diagnostic'})
child.execFileSync = (command, args) => {
  appendFileSync('sdk-calls.jsonl', JSON.stringify({ command, args }) + '\n')
  if (command === process.execPath) {
    if (process.env.PROBE_FAILURE === '1') throw new Error('injected native probe failure')
    return ''
  }
  if (command === 'adb') {
    if (args[0] === 'devices') return 'List of devices attached\nemulator-5554 device\n'
    if (args.includes('getprop')) return '15'
    if (args.includes('logcat')) throw new Error('injected diagnostic failure')
  }
  if (command === 'xcrun') {
    if (args.includes('list')) return JSON.stringify({ devices: { 'iOS-26': [
      { isAvailable: true, name: 'iPhone Test', udid: 'test-phone', state: 'Shutdown' },
      { isAvailable: true, name: 'Runner phone', udid: 'reserved-phone', state: 'Shutdown',
        deviceTypeIdentifier: 'com.apple.CoreSimulator.SimDeviceType.iPhone-17' }
    ] } })
    if (args.includes('screenshot')) throw new Error('injected diagnostic failure')
    if (args.includes('launch')) {
      if (process.env.SPRINGBOARD_HANGS !== '1' || globalThis.answered) return ''
      globalThis.answered = true
      throw new Error('injected SpringBoard hang')
    }
    if (['boot', 'bootstatus', 'shutdown', 'terminate'].some((name) => args.includes(name))) return ''
  }
  throw new Error('Unexpected SDK command: ' + command + ' ' + args.join(' '))
}
syncBuiltinESMExports()
`,
  )
  const result = spawnSync(
    process.execPath,
    ['--import', preload, resolve('scripts/check-native-jolt-ci.mjs'), platform],
    {
      cwd,
      encoding: 'utf8',
      timeout: 10000,
      env: {
        ...process.env,
        PROBE_FAILURE: failure ? '1' : '0',
        SPRINGBOARD_HANGS: hangs ? '1' : '0',
        MAVIS_IOS_SIMULATOR: reserved,
      },
    },
  )
  return { cwd, result, output: join(cwd, 'artifacts/jolt15', platform) }
}

describe.each(['android', 'ios'] as const)('native Jolt %s cleanup', (platform) => {
  it.each([false, true])(
    'preserves the probe result (failure=%s) when diagnostics fail',
    async (failure) => {
      const { cwd, result, output } = await run(platform, failure)
      expect(result.status, result.stderr).toBe(failure ? 1 : 0)
      if (failure) expect(result.stderr).toContain('injected native probe failure')
      expect(await readFile(join(output, 'diagnostic-collection-error.txt'), 'utf8')).toContain(
        'injected diagnostic failure',
      )
      const calls = (await readFile(join(cwd, 'sdk-calls.jsonl'), 'utf8'))
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line))
      if (platform === 'ios')
        expect(calls.at(-1)).toEqual({
          command: 'xcrun',
          args: ['simctl', 'shutdown', 'test-phone'],
        })
    },
  )
})

it('proves that SpringBoard answers before the probe and restarts a simulator that hangs', async () => {
  const { cwd, result } = await run('ios', false, true)
  expect(result.status, result.stderr).toBe(0)
  const calls = (await readFile(join(cwd, 'sdk-calls.jsonl'), 'utf8'))
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
  const output = join(cwd, 'artifacts/jolt15/ios')
  const diagnostic = (await readdir(output)).find((name) => name.startsWith('simulator-boot-1-'))!
  expect(await readFile(join(output, diagnostic), 'utf8')).toContain('SpringBoard diagnostic')
  const probe = calls.findIndex(({ command }) => command === process.execPath)
  expect(calls.slice(0, probe).map(({ args }) => args.slice(1).join(' '))).toEqual([
    'list devices available --json',
    'bootstatus test-phone -b',
    'launch test-phone com.apple.Preferences',
    'shutdown test-phone',
    'bootstatus test-phone -b',
    'launch test-phone com.apple.Preferences',
    'terminate test-phone com.apple.Preferences',
  ])
})

it('uses the simulator reserved for this runner instead of the first one available', async () => {
  const { cwd, result } = await run('ios', false, false, 'reserved-tablet,reserved-phone')
  expect(result.status, result.stderr).toBe(0)
  const calls = (await readFile(join(cwd, 'sdk-calls.jsonl'), 'utf8'))
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
  expect(calls[1].args).toEqual(['simctl', 'bootstatus', 'reserved-phone', '-b'])
  expect(calls.at(-1).args).toEqual(['simctl', 'shutdown', 'reserved-phone'])
})
