import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { targetCapabilities } from '../packages/core/src/capabilities.js'
// @ts-expect-error The creator ships native ESM.
import { adapters } from '../packages/create-mavis/src/adapters.mjs'
import {
  ProjectError,
  availabilityOf,
  catalog,
  checkProject,
  combinations,
  configOf,
  describeCapabilities,
  formatCapabilities,
  migrateConfig,
  normalizeConfig,
  recommendation,
  requirements,
  resolvePreset,
  schemaVersion,
  versions,
  // @ts-expect-error The creator ships native ESM.
} from '../packages/create-mavis/src/capabilities.mjs'
// @ts-expect-error The creator ships native ESM.
import { projectFiles } from '../packages/create-mavis/src/scaffold.mjs'
// @ts-expect-error A repository script, native ESM.
import { creatorAdapters } from '../scripts/sync-creator-adapters.mjs'
// @ts-expect-error The creator ships native ESM.
import * as creatorContract from '../packages/create-mavis/src/desktop-contract.mjs'
// @ts-expect-error A repository script, native ESM.
import { creatorDesktop } from '../scripts/sync-creator-desktop.mjs'
import * as desktopContract from '../packages/desktop/src/contract'
import * as desktopPackage from '../packages/desktop/src/index'

const cli = new URL('../packages/create-mavis/src/cli.mjs', import.meta.url).pathname
const problem = (options: Record<string, unknown>) => {
  const result = checkProject({ name: 'app', ...options })
  expect(result.ok).toBe(false)
  return result as { ok: false; problem: Record<string, any>; message: string }
}

describe('creator capabilities', () => {
  it('takes frameworks and hosts that are not built yet from Mavis core', () => {
    expect(adapters).toEqual(creatorAdapters(targetCapabilities))
    const issue = (id: string) => targetCapabilities.planned.find((entry) => entry.id === id)!.issue
    expect(catalog.frameworks.react).toMatchObject({
      status: 'experimental',
      targets: ['native'],
      webIssue: issue('react-web'),
    })
    expect(catalog.hosts.next).toMatchObject({ status: 'planned', issue: issue('next') })
    // Every target a project can have is rendered by an adapter core knows, or generated.
    for (const target of Object.values<{ adapter: string | null }>(catalog.targets))
      if (target.adapter)
        expect(adapters.available.map((adapter: { id: string }) => adapter.id)).toContain(
          target.adapter,
        )
  })

  it('keeps the desktop components aligned with core inventory', () => {
    const desktop = describeCapabilities().desktop
    for (const id of ['vue-appkit', 'vue-windows']) {
      const target = targetCapabilities.targets.find((entry) => entry.id === id)!
      expect([...target.components].sort()).toEqual([...desktop.components].sort())
      expect(target).toMatchObject({
        distribution: 'package',
        entrypoint: desktop.package,
        scaffold: 'experimental',
      })
    }
  })

  it('reads the desktop contract the desktop package publishes', () => {
    // Run scripts/sync-creator-desktop.mjs after changing the contract or the package exports.
    expect(JSON.parse(JSON.stringify({ ...creatorContract }))).toEqual(
      JSON.parse(JSON.stringify(creatorDesktop(desktopContract, desktopPackage))),
    )
  })

  it('lists desktop support for every component and property on each host', () => {
    const { contracts, components, attributes } = describeCapabilities().desktop
    expect(Object.keys(contracts)).toEqual(components)
    expect(attributes).toContain('accessibilityLabel')
    expect(contracts.MButton.properties.variant).toEqual({
      macos: 'supported',
      windows: 'supported',
    })
    expect(contracts.MButton.properties.reorderHandle).toMatchObject({
      macos: 'refused',
      windows: 'refused',
    })
    expect(contracts.MButton.properties.form).toMatchObject({ macos: 'inert', windows: 'inert' })
    expect(contracts.MCard.properties.elevation.note).toContain('Windows')
    expect(contracts.MInput.handle).toEqual(['focus', 'blur'])
    expect(contracts.MScreen.slots).toEqual(['default', 'overlay'])
    for (const [name, contract] of Object.entries<{ properties: Record<string, unknown> }>(
      contracts,
    ))
      expect(Object.keys(contract.properties).length, name).toBeGreaterThan(0)
  })

  it('exposes the verified direct native adapters only for their mobile target', () => {
    for (const framework of ['react', 'angular', 'svelte', 'solid']) {
      expect(adapters.available.map((entry: { id: string }) => entry.id)).toContain(
        `${framework}-nativescript`,
      )
      expect(checkProject({ name: 'app', targets: ['native'], framework }).ok).toBe(true)
      expect(checkProject({ name: 'app', targets: ['windows'], framework }).ok).toBe(false)
    }
  })

  it('resolves every declared combination without changing a choice', () => {
    for (const combination of combinations) {
      const hasWeb = combination.targets.includes('web')
      const direct = combination.authoring !== 'mitosis'
      const hosts = hasWeb ? ['vite', 'nuxt'] : [undefined]
      for (const web of hosts)
        for (const rendering of web ? catalog.hosts[web as 'vite'].rendering : [undefined])
          for (const [example, entry] of Object.entries<{ authoring: string[] }>(
            catalog.examples,
          )) {
            if (!entry.authoring.includes(combination.authoring)) continue
            const preset = resolvePreset({
              name: 'app',
              targets: combination.targets,
              macosRuntime: combination.macosRuntime,
              framework: combination.framework,
              web,
              rendering,
              example,
              theme: 'midnight',
              packageManager: 'pnpm',
            })
            expect(preset).toMatchObject({
              schemaVersion,
              targets: combination.targets,
              framework: combination.framework ?? 'vue',
              authoring: combination.authoring,
              mode: direct ? 'direct' : 'portable',
              execution: direct ? 'components' : 'generated',
              example,
              web: hasWeb ? web : null,
              rendering: hasWeb ? rendering : null,
              theme: 'midnight',
              packageManager: 'pnpm',
            })
            expect(Object.keys(preset.apps)).toEqual(combination.targets)
            if (hasWeb)
              expect(preset.apps.web).toEqual({
                toolkit: 'mavis-web',
                framework: 'vue',
                host: web,
                rendering,
              })
            expect(preset.availability).toBe(availabilityOf({ ...combination, example, web }))
          }
    }
  })

  it('tells validated combinations from the ones published as experiments', () => {
    expect(availabilityOf({ targets: ['web'], example: 'directory' })).toBe('published')
    expect(availabilityOf({ targets: ['web', 'native'], example: 'welcome' })).toBe('published')
    for (const targets of [
      ['macos'],
      ['web', 'macos'],
      ['native', 'macos'],
      ['web', 'native', 'macos'],
    ])
      for (const example of ['welcome', 'directory'])
        expect(availabilityOf({ targets, example })).toBe('published-experimental')
    // Everything in the catalog carries the version it shipped in.
    expect(
      combinations.filter((entry: { since: string | null }) => entry.since !== null),
    ).toHaveLength(combinations.length)
    expect(availabilityOf({ targets: ['macos'], macosRuntime: 'appkit', example: 'welcome' })).toBe(
      'published-experimental',
    )
  })

  it('pins exact versions and declares the tools a project needs', async () => {
    const exact = /^\d+\.\d+\.\d+(-[a-z]+(\.\d+)*)?$/
    for (const [name, version] of Object.entries(versions)) expect(version, name).toMatch(exact)
    expect(requirements).toMatchObject({ node: '22.16', packageManagers: { pnpm: '10.26' } })
    // Generated manifests carry those pins, never a range or a tag.
    for (const combination of combinations) {
      const { files } = await projectFiles({
        name: 'pins',
        targets: combination.targets,
        macosRuntime: combination.macosRuntime,
        framework: combination.framework,
      })
      for (const [path, text] of files as Map<string, string>) {
        if (!path.endsWith('package.json')) continue
        const manifest = JSON.parse(text)
        for (const [name, version] of Object.entries({
          ...manifest.dependencies,
          ...manifest.devDependencies,
        }))
          expect(String(version), `${path} ${name}`).toMatch(exact)
        expect(['>=22.16', '>=22.23.3']).toContain(manifest.engines.node)
      }
    }
  })

  it('explains what is planned with its issue and what is available instead', () => {
    const react = problem({ framework: 'react' })
    expect(react.problem).toMatchObject({ code: 'incompatible', option: '--framework' })
    expect(react.problem.alternatives).toEqual([
      '--targets native --framework react',
      '--framework vue',
    ])
    expect(react.message).toContain('Web, AppKit and Windows hosts use Vue')

    const next = problem({ web: 'next' })
    expect(next.problem).toMatchObject({ code: 'planned', option: '--web', issue: 159 })
    expect(next.problem.alternatives).toEqual(['--web vite', '--web nuxt'])

    // React-style JSX compiled for Vue: its compiler does not exist yet.
    const jsx = problem({ authoring: 'jsx' })
    expect(jsx.problem).toMatchObject({ code: 'planned', option: '--authoring', issue: 167 })
    expect(jsx.problem.alternatives).toEqual(['--authoring vue'])

    expect(problem({ framework: 'ember' }).problem).toMatchObject({ code: 'unknown' })
    expect(problem({ web: 'astro' }).problem).toMatchObject({ code: 'unknown', option: '--web' })
  })

  it('rejects choices that do not fit together, with alternatives', () => {
    expect(resolvePreset({ name: 'app', targets: 'web,macos', web: 'nuxt' })).toMatchObject({
      web: 'nuxt',
      rendering: 'ssr',
      mode: 'direct',
    })
    const rendering = problem({ targets: 'web', web: 'vite', rendering: 'ssr' })
    expect(rendering.problem).toMatchObject({ code: 'incompatible', option: '--rendering' })
    expect(rendering.problem.alternatives).toEqual(['--rendering client'])
    expect(problem({ web: 'nuxt', rendering: 'client' }).problem.alternatives).toEqual([
      '--rendering ssr',
      '--rendering ssg',
    ])

    // A mobile-only project has no Web host to configure.
    const mobile = problem({ targets: 'native', web: 'nuxt' })
    expect(mobile.problem).toMatchObject({ code: 'incompatible', option: '--web' })
    expect(mobile.problem.alternatives).toEqual(['--targets web,native'])
    expect(problem({ targets: 'native', rendering: 'ssg' }).problem.option).toBe('--rendering')

    expect(problem({ targets: 'web', example: 'tasks' }).problem.option).toBe('--example')
    expect(
      resolvePreset({ name: 'directory', targets: 'web,macos', example: 'directory' }),
    ).toMatchObject({
      authoring: 'vue',
      mode: 'direct',
      availability: 'published-experimental',
    })
    expect(problem({ target: 'both', targets: 'web' }).problem.code).toBe('conflict')
    expect(() => resolvePreset({ name: 'app', targets: 'web,linux' })).toThrow(ProjectError)
  })

  it('creates a mobile-only project with no Web tooling', async () => {
    const { preset, files } = await projectFiles({ name: 'pocket', targets: 'native' })
    expect(preset).toMatchObject({ web: null, rendering: null })
    expect(preset.apps).toEqual({
      native: { toolkit: 'nativescript', framework: 'vue', platforms: ['ios', 'android'] },
    })
    const manifests = [...(files as Map<string, string>)]
      .filter(([path]) => path.endsWith('package.json'))
      .map(([, text]) => JSON.parse(text))
    for (const manifest of manifests)
      for (const name of ['vite', 'nuxt', '@getcortexlabs/mavis-web', '@vitejs/plugin-vue'])
        expect({ ...manifest.dependencies, ...manifest.devDependencies }).not.toHaveProperty(name)
    expect(JSON.parse(files.get('mavis.config.json'))).toMatchObject({
      schemaVersion: 2,
      targets: ['native'],
      apps: { native: { toolkit: 'nativescript' } },
      mode: 'direct',
      execution: 'components',
      web: null,
    })
  })

  it('treats what a developer already knows as advice, never as the framework', () => {
    const preset = resolvePreset({ name: 'app', targets: 'web,native', familiar: 'react' })
    expect(preset).toMatchObject({ framework: 'vue', authoring: 'vue', familiar: 'react' })
    expect(configOf(preset)).toMatchObject({ familiar: 'react', framework: 'vue' })
    expect(configOf(preset)).not.toHaveProperty('availability')
    expect(configOf(preset)).not.toHaveProperty('target')
    expect(recommendation('react', ['web'])).toContain('--framework react')
    expect(recommendation('react', ['web', 'macos'])).toContain('hosts use Vue')
    expect(recommendation('svelte', ['web'])).toContain('--framework svelte')
    expect(recommendation('vue', ['web'])).toBeUndefined()
    expect(recommendation(undefined, ['web'])).toBeUndefined()
    expect(problem({ familiar: 'cobol' }).problem.option).toBe('--familiar')
  })

  it('migrates configurations written by earlier creators', () => {
    const first = {
      schemaVersion: 1,
      name: 'old',
      target: 'both',
      framework: 'vue',
      authoring: 'vue',
      example: 'directory',
      web: 'nuxt',
      rendering: 'ssg',
      theme: 'mavis',
      packageManager: 'yarn',
      portability: { roots: ['shared'] },
    }
    const migrated = migrateConfig(first)
    expect(migrated).toMatchObject({
      schemaVersion: 2,
      targets: ['web', 'native'],
      apps: {
        web: { toolkit: 'mavis-web', framework: 'vue', host: 'nuxt', rendering: 'ssg' },
        native: { toolkit: 'nativescript', framework: 'vue', platforms: ['ios', 'android'] },
      },
      mode: 'direct',
      execution: 'components',
      example: 'directory',
      packageManager: 'yarn',
      portability: { roots: ['shared'] },
    })
    expect(migrated).not.toHaveProperty('target')
    // Migrating again changes nothing, and the result still resolves.
    expect(migrateConfig(migrated)).toEqual(migrated)
    expect(checkProject({ ...migrated, name: 'old' }).ok).toBe(true)
    expect(normalizeConfig(first).target).toBe('both')

    expect(() =>
      migrateConfig({ schemaVersion: 1, target: 'macos', authoring: 'mitosis' }),
    ).toThrow('archive/swiftui')
    expect(() =>
      migrateConfig({ schemaVersion: 2, targets: ['native', 'macos'], authoring: 'mitosis' }),
    ).toThrow('archive/swiftui')
    expect(() => migrateConfig({ schemaVersion: 3, targets: ['web'] })).toThrow('newer creator')
    expect(migrateConfig({ name: 'not-a-project' })).toEqual({ name: 'not-a-project' })
  })

  it('prints the same catalog for people and for tools', () => {
    const data = describeCapabilities()
    expect(data).toMatchObject({ catalogVersion: 1, schemaVersion: 2, creator: versions.mavis })
    expect(data.combinations).toHaveLength(combinations.length)
    expect(data.combinations.map((entry: { targets: string[] }) => entry.targets.join())).toEqual(
      combinations.map((entry: { targets: string[] }) => entry.targets.join()),
    )
    const mac = data.combinations.find(
      (entry: { targets: string[] }) => entry.targets.join() === 'web,macos',
    )!
    expect(mac).toMatchObject({ label: 'Web + Mac', hosts: ['vite', 'nuxt'] })
    expect(mac.examples).toEqual([
      { id: 'welcome', availability: 'published-experimental' },
      { id: 'directory', availability: 'published-experimental' },
    ])
    expect(data.planned.map((entry: { issue: number }) => entry.issue)).toContain(145)

    const text = formatCapabilities()
    expect(text).toContain('--targets web,native,macos')
    expect(text).toContain('--framework react')
    expect(text).toContain('https://github.com/getcortexlabs/mavis-ui/issues/159')
    expect(text).toContain(`Needs Node.js ${requirements.node}+`)

    const run = (...args: string[]) =>
      execFileSync(process.execPath, [cli, ...args], { encoding: 'utf8' })
    expect(JSON.parse(run('--capabilities', '--json'))).toEqual(JSON.parse(JSON.stringify(data)))
    expect(run('--capabilities').trim()).toBe(text)
  })
})
