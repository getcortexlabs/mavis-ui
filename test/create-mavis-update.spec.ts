import { afterEach, it, expect, vi } from 'vitest'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
// @ts-expect-error The creator ships ESM without type declarations.
import { planUpdate, applyUpdate } from '../packages/create-mavis/src/update.mjs'

const temps: string[] = []
afterEach(async () => {
  vi.unstubAllGlobals()
  for (const path of temps.splice(0)) await rm(path, { recursive: true, force: true })
})
const fixture = async (pm = 'npm') => {
  const dir = await mkdtemp(join(tmpdir(), 'mavis-update-'))
  temps.push(dir)
  await mkdir(join(dir, 'apps/mobile'), { recursive: true })
  await mkdir(join(dir, 'apps/web'), { recursive: true })
  const files: Record<string, string> = {
    'package.json': JSON.stringify({
      private: true,
      workspaces: ['apps/web'],
      scripts: { dev: 'custom' },
      devDependencies: { '@getcortexlabs/create-mavis': '0.1.0-rc.15' },
    }),
    'mavis.config.json': JSON.stringify({
      schemaVersion: 2,
      packageManager: pm,
      targets: ['web', 'native'],
      versions: { mavis: '0.1.0-rc.15', jolt: '0.1.0-rc.15', vue: '3.5.44' },
    }),
    'apps/mobile/package.json': JSON.stringify({
      dependencies: { '@getcortexlabs/mavis': '0.1.0-rc.15', '@rafaelaugusto/jolt': '0.1.0-rc.15' },
    }),
    'apps/web/package.json':
      '{"dependencies": {"@getcortexlabs/mavis-web": "0.1.0-rc.15", "app-only":  "2.7.0"}}\n',
    'app.ts': 'custom',
  }
  for (const [file, text] of Object.entries(files)) await writeFile(join(dir, file), text)
  return { dir, files }
}
it.each([
  ['npm', 'package-lock.json'],
  ['pnpm', 'pnpm-lock.yaml'],
  ['yarn', 'yarn.lock'],
])('previews, installs and converges on %s', async (pm, lock) => {
  const { dir, files } = await fixture(pm)
  const to = '0.1.0-rc.16'
  vi.stubGlobal('fetch', async () =>
    Response.json({
      name: '@getcortexlabs/mavis',
      version: to,
      peerDependencies: { '@rafaelaugusto/jolt': '^0.1.0-rc.18' },
    }),
  )
  const plan = await planUpdate(dir, { to })
  expect(plan.summary.files).toEqual(expect.arrayContaining([lock, 'apps/mobile/' + lock]))
  for (const [file, text] of Object.entries(files))
    expect(await readFile(join(dir, file), 'utf8')).toBe(text)
  const install = vi.fn(async (_pm: string, at: string) => writeFile(join(at, lock), 'updated'))
  await applyUpdate(plan, { install })
  expect(install.mock.calls.map(([manager, at]) => [manager, at])).toEqual([
    [pm, dir],
    [pm, join(dir, 'apps/mobile')],
  ])
  expect(await readFile(join(dir, 'apps/web/package.json'), 'utf8')).toBe(
    files['apps/web/package.json']!.replace('rc.15', 'rc.16'),
  )
  expect(await readFile(join(dir, 'apps/mobile/package.json'), 'utf8')).toContain('rc.18')
  expect((await planUpdate(dir, { to })).summary.files).toEqual([])
  expect((await planUpdate(dir)).summary.destinationChannel).toBe('latest')
})
it('restores changed manifests and new or existing locks after a failed second install', async () => {
  const { dir, files } = await fixture()
  await writeFile(join(dir, 'package-lock.json'), 'original')
  const plan = await planUpdate(dir)
  await expect(
    applyUpdate(plan, {
      install: async (_: string, cwd: string) => {
        await writeFile(join(cwd, 'package-lock.json'), 'changed')
        if (cwd !== dir) throw new Error('unexpected exit')
      },
    }),
  ).rejects.toThrow(/restored/)
  for (const [file, text] of Object.entries(files))
    expect(await readFile(join(dir, file), 'utf8')).toBe(text)
  expect(await readFile(join(dir, 'package-lock.json'), 'utf8')).toBe('original')
  await expect(readFile(join(dir, 'apps/mobile/package-lock.json'))).rejects.toMatchObject({
    code: 'ENOENT',
  })
})
it('rejects a stale preview and non-version targets before writing', async () => {
  const { dir } = await fixture()
  await expect(planUpdate(dir, { to: 'latest' })).rejects.toThrow(/exact/)
  const plan = await planUpdate(dir)
  await writeFile(join(dir, 'package.json'), '{}')
  await expect(applyUpdate(plan)).rejects.toThrow(/changed after preview/)
})
