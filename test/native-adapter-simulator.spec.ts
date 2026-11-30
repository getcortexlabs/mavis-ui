import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
// @ts-expect-error Native ESM acceptance helper.
import { launchAdapter, prepareSimulator } from '../scripts/native-adapter-simulator.ios.mjs'

let output: string
beforeEach(() => {
  output = mkdtempSync(join(tmpdir(), 'mavis-ios-launch-'))
})
afterEach(() => {
  rmSync(output, { recursive: true, force: true })
})

const timeout = Object.assign(new Error('launch expired'), {
  killed: true,
  code: null,
  signal: 'SIGTERM',
})
const refused = Object.assign(new Error('application refused'), { code: 3 })
function transport(failures: Error[]) {
  let created = 0
  return vi.fn(async (args: string[]): Promise<string> => {
    switch (args[0]) {
      case 'list':
        return JSON.stringify({
          devices: {
            'iOS-test': [{ isAvailable: true, deviceTypeIdentifier: 'device.iPhone-test' }],
          },
        })
      case 'create':
        return 'own-' + ++created
      case 'launch':
        if (failures.length) throw failures.shift()
    }
    return ''
  })
}

describe('dedicated iOS adapter acceptance', () => {
  it('replaces a simulator only after a transport timeout in the Apple app preflight', async () => {
    const sim = transport([timeout])
    expect(await prepareSimulator('plain', output, sim)).toBe('own-2')
    const commands = sim.mock.calls.map(([args]) => args)
    expect(commands.filter(([command]) => command === 'launch')).toEqual([
      ['launch', 'own-1', 'com.apple.Preferences'],
      ['launch', 'own-2', 'com.apple.Preferences'],
    ])
    expect(commands).toContainEqual(['delete', 'own-1'])
    expect(readFileSync(join(output, 'simulator-preflight-1.txt'), 'utf8')).toContain(
      'launch expired',
    )
  })

  it('limits system recovery to one replacement and preserves both diagnostics', async () => {
    const sim = transport([timeout, timeout])
    await expect(prepareSimulator('plain', output, sim)).rejects.toBe(timeout)
    expect(sim.mock.calls.filter(([[command]]) => command === 'create')).toHaveLength(2)
    expect(readFileSync(join(output, 'simulator-preflight-2.txt'), 'utf8')).toContain('own-2')
  })

  it('recovers a Darwin ETIMEDOUT reported by CoreSimulator itself', async () => {
    const sim = transport([
      Object.assign(new Error('launchd failed to respond'), {
        code: 60,
        stderr: '(domain=NSPOSIXErrorDomain, code=60)',
      }),
    ])
    expect(await prepareSimulator('plain', output, sim)).toBe('own-2')
  })

  it('rejects a non-timeout preflight failure on its first occurrence', async () => {
    const sim = transport([refused])
    await expect(prepareSimulator('plain', output, sim)).rejects.toBe(refused)
    expect(sim.mock.calls.filter(([[command]]) => command === 'create')).toHaveLength(1)
  })

  it.each([
    [timeout, true, true],
    [timeout, false, false],
    [refused, true, false],
  ] as const)(
    'checks the original process when it wrote a fresh report after a launch timeout',
    async (error, started, continueChecking) => {
      const sim = vi.fn().mockRejectedValue(error)
      const result = launchAdapter('own-1', 'test.app', () => started, output, sim)
      if (continueChecking) await expect(result).resolves.toBeUndefined()
      else await expect(result).rejects.toBe(error)
      expect(sim).toHaveBeenCalledTimes(1)
      expect(sim).toHaveBeenCalledWith(['launch', 'own-1', 'test.app'], 300000)
    },
  )
})
