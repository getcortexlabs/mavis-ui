import { describe, it, expect, afterEach } from 'vitest'
import { mkdtemp, mkdir, readFile, writeFile, rm, symlink } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
// @ts-expect-error Native ESM creator.
import { projectFiles } from '../packages/create-mavis/src/scaffold.mjs'
// @ts-expect-error Native ESM creator.
import { resolvePreset, normalizeConfig } from '../packages/create-mavis/src/capabilities.mjs'
// @ts-expect-error Native ESM creator.
import { versions } from '../packages/create-mavis/src/capabilities.mjs'
// @ts-expect-error Native ESM creator.
import { planDesktop, applyDesktop } from '../packages/create-mavis/src/add-desktop.mjs'
// @ts-expect-error Native ESM creator.
import { DesktopAdoptionError } from '../packages/create-mavis/src/add-desktop.mjs'
// @ts-expect-error Native ESM creator.
import { editJson } from '../packages/create-mavis/src/json-edit.mjs'
const temporary: string[] = []
afterEach(async () => {
  for (const path of temporary.splice(0)) await rm(path, { recursive: true, force: true })
})
async function existing(options: Record<string, unknown> = {}) {
  const root = await mkdtemp(join(tmpdir(), 'mavis-desktop-adopt-'))
  temporary.push(root)
  const { files } = await projectFiles({
    name: 'places',
    targets: ['web'],
    example: 'directory',
    ...options,
  })
  for (const [path, content] of files) {
    await mkdir(dirname(join(root, path)), { recursive: true })
    await writeFile(join(root, path), content)
  }
  return root
}
const refusal = (plan: Promise<unknown>) =>
  plan.then(
    () => {
      throw new Error('Expected the desktop plan to be refused.')
    },
    (error: unknown) => {
      if (!(error instanceof DesktopAdoptionError)) throw error
      return error as Error & { code: string; details: Record<string, any> }
    },
  )
const outside = '<template><div class="note">Web only</div></template>\n<style>.note{}</style>\n'
describe('NativeScript desktop creator', () => {
  it('creates AppKit projects and identifies archived SwiftUI configurations', () => {
    expect(resolvePreset({ name: 'app', targets: 'macos,windows' })).toMatchObject({
      target: 'desktop',
      authoring: 'vue',
      macosRuntime: 'appkit',
    })
    expect(resolvePreset({ name: 'app', target: 'macos' })).toMatchObject({
      target: 'desktop',
      macosRuntime: 'appkit',
      targets: ['web', 'macos'],
    })
    expect(() =>
      normalizeConfig({ schemaVersion: 2, targets: ['macos'], authoring: 'vue' }),
    ).toThrow('archive/swiftui')
    expect(() =>
      resolvePreset({ name: 'app', targets: 'macos,windows', macosRuntime: 'swiftui' }),
    ).toThrow('NativeScript AppKit')
  })
  it.each(['npm', 'pnpm', 'yarn'])(
    'isolates both native runtimes with %s and includes every generated entry',
    async (packageManager) => {
      for (const example of ['welcome', 'directory']) {
        const { preset, files } = await projectFiles({
          name: 'studio',
          targets: 'web,native,macos,windows',
          packageManager,
          example,
        })
        expect(preset.mode).toBe('direct')
        for (const target of ['macos', 'windows']) {
          const pkg = JSON.parse(files.get(`apps/${target}/package.json`))
          expect(pkg.os).toEqual([target === 'macos' ? 'darwin' : 'win32'])
          expect(pkg.dependencies).toHaveProperty(
            target === 'macos' ? '@nativescript/macos-node-api' : '@nativescript/windows-napi',
          )
          expect(pkg.dependencies).not.toHaveProperty(
            target === 'macos' ? '@nativescript/windows-napi' : '@nativescript/macos-node-api',
          )
          expect(pkg.dependencies['@getcortexlabs/mavis-desktop']).toBe(versions.mavis)
          expect(pkg.dependencies['@rafaelaugusto/jolt']).toBe(versions.jolt)
          const main = files.get(`apps/${target}/src/main.ts`)
          expect(main).toContain('#shared-ui/')
          expect(main).toContain("from '#desktop-host'")
          expect(main).toContain('createMavis({')
          // The components and the native host come from the package, not from copies.
          for (const copied of ['host.mjs', 'components.ts', 'renderer.ts', 'contract.mjs'])
            expect(files.has(`apps/${target}/src/${copied}`)).toBe(false)
          const build = files.get(`apps/${target}/build.mjs`)
          expect(build).toContain("'#mavis': resolve(desktop, 'dist/index.js')")
          expect(build).toContain(`'#desktop-host': resolve(desktop, 'dist/${target}.js')`)
          expect(build).toContain("resolve(here, 'dist/fonts')")
          expect(files.get(`apps/${target}/package.mjs`)).toContain("'dist/fonts'")
        }
        expect(
          [...files.values()].every((value) => typeof value === 'string' || Buffer.isBuffer(value)),
        ).toBe(true)
        expect([...files.values()].join('\n')).not.toMatch(/__MAVIS_[A-Z_]+__/)
        expect([...files.keys()].some((path) => path.includes('\\'))).toBe(false)
        expect(JSON.parse(files.get('package.json')).scripts).toHaveProperty('package:windows')
        expect(files.get('scripts/install-apps.mjs')).toContain(
          'host.platform !== process.platform',
        )
      }
    },
  )
  it.each(['macos', 'windows'])(
    'adopts Directory on %s without rewriting shared sources, and is idempotent',
    async (target) => {
      const root = await existing(),
        original = await readFile(join(root, 'src/shared/Directory.vue'), 'utf8')
      const plan = await planDesktop({ target }, root)
      expect(plan.files.has(`apps/${target}/src/main.ts`)).toBe(true)
      expect(plan.files.has('src/shared/Directory.vue')).toBe(false)
      await applyDesktop(plan)
      expect(await readFile(join(root, 'src/shared/Directory.vue'), 'utf8')).toBe(original)
      expect((await planDesktop({ target }, root)).alreadyAdded).toBe(true)
    },
  )
  it('rejects unsupported components and concurrent source edits before applying', async () => {
    const root = await existing()
    const entry = join(root, 'src/shared/Directory.vue')
    const plan = await planDesktop({ target: 'windows' }, root)
    await writeFile(entry, '<template><MButton reorder-handle>Unsupported</MButton></template>')
    await expect(applyDesktop(plan)).rejects.toThrow('changed after the preview')
    await expect(planDesktop({ target: 'windows' }, root)).rejects.toThrow(
      'MButton.reorderHandle: line 1. Retained reorder has no desktop driver yet (#470).',
    )
    await writeFile(
      entry,
      '<template><MCard elevation="md" class="place" data-kind="card"><template #default><MIcon name="plus" /></template></MCard></template>',
    )
    expect((await planDesktop({ target: 'windows' }, root)).files.size).toBeGreaterThan(0)
    await writeFile(entry, '<template><MCard><template #footer /></MCard></template>')
    await expect(planDesktop({ target: 'windows' }, root)).rejects.toThrow('MCard#footer: line 1')
  })
  it('accepts a styled screen and says what the desktop ignores in it', async () => {
    const root = await existing()
    await writeFile(
      join(root, 'src/shared/Directory.vue'),
      [
        '<template>',
        '  <MColumn class="page" :class="{ wide }" data-kind="list">',
        '    <MText class="title">Places</MText>',
        '  </MColumn>',
        '</template>',
        '<style scoped>',
        '.page { padding: 16px; gap: 8px; border-radius: 12px; transition: opacity 0.2s }',
        '.title:hover { color: red }',
        '</style>',
      ].join('\n'),
    )
    const plan = await planDesktop({ target: 'macos' }, root)
    expect(plan.findings).toEqual([])
    expect(
      plan.notes.map((item: { kind: string; line: number }) => [item.kind, item.line]),
    ).toEqual([
      ['style', 6],
      ['class', 2],
      ['class', 2],
      ['class', 3],
    ])
    expect(plan.diagnostics).toContain(
      'Ignored on desktop: 1 <style> block and 3 class attributes. Colours, spacing and type come from the theme and from component properties.',
    )
    expect(plan.diagnostics.join('\n')).toContain(
      'src/shared/Directory.vue:6 This <style> block is not applied on desktop. Use component properties instead: padding → padding, gap → gap, border-radius → radius, color → tone. 1 other declaration has no shared equivalent.',
    )
  })
  it('refuses HTML elements and inline styles with what to write instead', async () => {
    const root = await existing()
    await writeFile(
      join(root, 'src/shared/Directory.vue'),
      [
        '<template>',
        '  <div><h2>Places</h2><span>3</span></div>',
        '  <MRow style="padding: 8px; justify-content: space-between">',
        '    <MText :style="{ fontWeight: 600, letterSpacing: \'1px\' }">Title</MText>',
        '  </MRow>',
        '</template>',
      ].join('\n'),
    )
    const error = await refusal(planDesktop({ target: 'macos' }, root))
    const messages = Object.fromEntries(
      error.details.findings.map((item: { name: string; message: string }) => [
        item.name,
        item.message,
      ]),
    )
    expect(messages).toEqual({
      div: '<div> has no desktop control. Use MColumn, MRow or MBox.',
      h2: '<h2> has no desktop control. Use MText (its `as` prop keeps the heading level).',
      span: '<span> has no desktop control. Use MSpan inside MText.',
      'MRow.style':
        'Inline styles are not applied on desktop. Use component properties instead: padding → padding, justify-content → justify.',
      'MText.style':
        'Inline styles are not applied on desktop. Use component properties instead: font-weight → weight on MText. 1 other declaration has no shared equivalent.',
    })
    expect(error.message).toContain('    div: line 2. Use MColumn, MRow or MBox.')
  })
  it('rejects DOM elements, unknown native components and DOM event modifiers before adoption', async () => {
    const root = await existing()
    const entry = join(root, 'src/shared/Directory.vue')
    for (const source of [
      '<template><div>DOM</div></template>',
      '<template><MUnknown /></template>',
      '<template><MButton @click.stop="() => {}">Save</MButton></template>',
    ]) {
      await writeFile(entry, source)
      await expect(planDesktop({ target: 'windows' }, root)).rejects.toThrow(
        'Desktop adoption cannot reuse',
      )
      await expect(readFile(join(root, 'apps/windows/package.json'))).rejects.toHaveProperty(
        'code',
        'ENOENT',
      )
    }
  })
  it('rolls back cancellation and refuses a symlink destination', async () => {
    const root = await existing()
    const plan = await planDesktop({ target: 'windows' }, root)
    const controller = new AbortController()
    controller.abort()
    await expect(applyDesktop(plan, { signal: controller.signal })).rejects.toThrow()
    await expect(readFile(join(root, 'apps/windows/package.json'))).rejects.toHaveProperty(
      'code',
      'ENOENT',
    )
    await mkdir(join(root, 'apps'), { recursive: true })
    await symlink(tmpdir(), join(root, 'apps/windows'))
    await expect(planDesktop({ target: 'windows' }, root)).rejects.toThrow('symlink')
  })
})

describe('desktop adoption in an existing project', () => {
  it('adds the host beside shared files outside the subset that the entry does not import', async () => {
    const root = await existing()
    await writeFile(join(root, 'src/shared/Legacy.vue'), outside)
    await writeFile(
      join(root, 'src/shared/legacy.ts'),
      "import { MBadge } from '#mavis'\nexport default MBadge\n",
    )
    const plan = await planDesktop({ target: 'macos' }, root)
    expect(plan.checked).toEqual(
      expect.arrayContaining([
        'src/shared/Directory.vue',
        'src/shared/routes.ts',
        'src/shared/Details.vue',
        'src/shared/Edit.vue',
        'src/shared/directory-store.ts',
      ]),
    )
    expect(plan.checked).not.toContain('src/shared/Legacy.vue')
    expect(plan.original.has('src/shared/Legacy.vue')).toBe(false)
    expect(plan.original.has('src/shared/legacy.ts')).toBe(false)
    await applyDesktop(plan)
    expect(JSON.parse(await readFile(join(root, 'apps/macos/mavis.host.json'), 'utf8'))).toEqual({
      schemaVersion: 1,
      kind: 'nativescript-desktop',
      target: 'macos',
      entry: 'src/shared/Directory.vue',
    })
    expect(await readFile(join(root, 'src/shared/Legacy.vue'), 'utf8')).toBe(outside)
  })

  it('takes vue, vue-router and Jolt from the project and gives the host an editor config', async () => {
    const root = await existing()
    const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
    manifest.dependencies.vue = '3.5.13'
    manifest.dependencies['vue-router'] = '^4.5.0'
    await writeFile(join(root, 'package.json'), JSON.stringify(manifest, null, 2))
    const plan = await planDesktop({ target: 'macos' }, root)
    const host = JSON.parse(plan.files.get('apps/macos/package.json'))
    expect(host.dependencies).toMatchObject({
      vue: '3.5.13',
      'vue-router': '^4.5.0',
      '@rafaelaugusto/jolt': versions.webJolt,
    })
    expect(host.devDependencies['@vue/compiler-sfc']).toBe('3.5.13')
    expect(plan.diagnostics).toContain(
      `apps/macos uses vue 3.5.13, vue-router ^4.5.0 and @rafaelaugusto/jolt ${versions.webJolt}, as the project does.`,
    )

    delete manifest.dependencies['vue-router']
    await writeFile(join(root, 'package.json'), JSON.stringify(manifest, null, 2))
    const added = await planDesktop({ target: 'windows' }, root)
    expect(
      JSON.parse(added.files.get('apps/windows/package.json')).dependencies['vue-router'],
    ).toBe(versions.router)
    expect(added.diagnostics).toContain(
      `apps/windows uses vue 3.5.13 and @rafaelaugusto/jolt ${versions.webJolt}, as the project does, and vue-router ${versions.router} from this creator.`,
    )

    const config = JSON.parse(plan.files.get('apps/macos/tsconfig.json'))
    expect(config.compilerOptions.paths).toEqual({
      '#mavis': ['./node_modules/@getcortexlabs/mavis-desktop/dist/index.d.ts'],
      '#desktop-host': ['./node_modules/@getcortexlabs/mavis-desktop/dist/macos.d.ts'],
      '#shared-ui/*': ['../../src/shared/*'],
      vue: ['./node_modules/vue'],
      'vue-router': ['./node_modules/vue-router'],
    })
    expect(host.scripts.typecheck).toBe('vue-tsc -p tsconfig.json')
    expect(Object.keys(host.devDependencies)).toEqual(
      expect.arrayContaining(['typescript', 'vue-tsc', '@types/node']),
    )
  })

  it('reports the imports it cannot follow with their line, without refusing the host', async () => {
    const root = await existing()
    const entry = join(root, 'src/shared/Directory.vue')
    const source = await readFile(entry, 'utf8')
    await writeFile(
      entry,
      source.replace(
        '<script setup lang="ts">\n',
        "<script setup lang=\"ts\">\nimport './missing'\nimport data from './places.json'\nimport '../../../outside'\nimport { ref as later } from 'vue'\n",
      ),
    )
    await writeFile(join(root, 'src/shared/places.json'), '[]\n')
    const plan = await planDesktop({ target: 'macos' }, root)
    expect(plan.warnings).toEqual([
      {
        file: 'src/shared/Directory.vue',
        line: 2,
        specifier: './missing',
        message: './missing does not resolve to a file; the host build will stop on it.',
      },
      {
        file: 'src/shared/Directory.vue',
        line: 3,
        specifier: './places.json',
        message: './places.json is not a script or a Vue file, so it was not checked.',
      },
      {
        file: 'src/shared/Directory.vue',
        line: 4,
        specifier: '../../../outside',
        message: '../../../outside leaves the project, so it was not checked.',
      },
    ])
    expect(plan.diagnostics).toContain('Not followed (3 imports); the host is written anyway:')
    expect(plan.diagnostics).toContain(
      '  src/shared/Directory.vue:3 ./places.json is not a script or a Vue file, so it was not checked.',
    )
  })

  it.each([
    ['a relative import without its extension', "import Legacy from './Legacy.vue'", './bridge'],
    ['the shared alias', "import Legacy from '#shared-ui/Legacy.vue'", '#shared-ui/bridge.js'],
    ['a dynamic import', "const Legacy = () => import('./Legacy.vue')", './bridge.ts'],
  ])('follows %s from the entry to a file outside the subset', async (_case, load, specifier) => {
    const root = await existing()
    await writeFile(join(root, 'src/shared/Legacy.vue'), outside)
    await writeFile(join(root, 'src/shared/bridge.ts'), `${load}\nexport default Legacy\n`)
    await writeFile(
      join(root, 'src/shared/Home.vue'),
      `<script setup lang="ts">\nimport type { Place } from './directory-store'\nimport Legacy from '${specifier}'\n</script>\n<template><MText>Home</MText></template>\n`,
    )
    const error = await refusal(
      planDesktop({ target: 'macos', entry: 'src/shared/Home.vue' }, root),
    )
    expect(error.code).toBe('findings')
    expect(error.details.checked).toEqual([
      'src/shared/Home.vue',
      'src/shared/bridge.ts',
      'src/shared/Legacy.vue',
    ])
    expect(error.details.summary.files).toEqual([
      { file: 'src/shared/Legacy.vue', total: 1, kinds: { element: 1 } },
    ])
    expect(error.details.notes.map((item: { kind: string }) => item.kind)).toEqual(['style'])
  })

  it('says which shared root and entry it looked for and which Vue files exist', async () => {
    const root = await existing()
    const missingRoot = await refusal(planDesktop({ target: 'macos', roots: ['shared'] }, root))
    expect(missingRoot.code).toBe('shared-root')
    expect(missingRoot.message).toContain(`looked for ${join(root, 'shared')}`)
    expect(missingRoot.message).toContain('Shared folders in this project: src/shared.')
    expect(missingRoot.details.available).toEqual(['src/shared'])

    const missingEntry = await refusal(
      planDesktop({ target: 'macos', entry: './src/shared/Home.vue' }, root),
    )
    expect(missingEntry.code).toBe('entry')
    expect(missingEntry.message).toContain(
      `The entry src/shared/Home.vue was not found: looked for ${join(root, 'src/shared/Home.vue')}.`,
    )
    expect(missingEntry.message).toContain(
      'Vue files under src/shared: src/shared/Details.vue, src/shared/Directory.vue, src/shared/Edit.vue.',
    )
    expect(missingEntry.message).toContain('--entry src/shared/Home.vue --starter')
    expect(missingEntry.details).toMatchObject({
      lookedFor: [join(root, 'src/shared/Home.vue')],
      available: ['src/shared/Details.vue', 'src/shared/Directory.vue', 'src/shared/Edit.vue'],
      starter: 'src/shared/Home.vue',
    })

    await rm(join(root, 'src/shared/Directory.vue'))
    for (let index = 0; index < 14; index++)
      await writeFile(join(root, `src/shared/Screen${String(index).padStart(2, '0')}.vue`), outside)
    const noDefault = await refusal(planDesktop({ target: 'macos' }, root))
    expect(noDefault.message).toContain("No --entry was given, so this project's default was used.")
    expect(noDefault.message).toContain('src/shared/Screen09.vue and 4 more.')
    expect(noDefault.details.starter).toBe('src/shared/Welcome.vue')

    const empty = await mkdtemp(join(tmpdir(), 'mavis-desktop-adopt-'))
    temporary.push(empty)
    await writeFile(
      join(empty, 'package.json'),
      JSON.stringify({ dependencies: { '@getcortexlabs/mavis-web': versions.mavis } }),
    )
    const noRoot = await refusal(planDesktop({ target: 'macos' }, empty))
    expect(noRoot.message).toContain(`looked for shared, src/shared, app/shared in ${empty}`)
    const wrongKind = await refusal(planDesktop({ target: 'macos', entry: 'src/routes.ts' }, root))
    expect(wrongKind.message).toContain('--entry must name a Vue component (.vue)')
    const elsewhere = await refusal(planDesktop({ target: 'macos', entry: 'src/App.vue' }, root))
    expect(elsewhere.message).toContain('src/App.vue is not under src/shared')
  })

  it('writes a starter entry inside the subset only when asked', async () => {
    const root = await existing()
    const plan = await planDesktop({ target: 'macos', starter: true }, root)
    expect(plan.starter).toEqual(['src/shared/Welcome.vue', 'src/shared/services.ts'])
    expect(plan.entry).toBe('src/shared/Welcome.vue')
    expect(plan.checked).toEqual(plan.starter)
    expect(plan.files.get('apps/macos/src/main.ts')).toContain("'#shared-ui/Welcome.vue'")
    expect(plan.files.get('src/shared/Welcome.vue')).not.toMatch(/__MAVIS_[A-Z_]+__/)
    await expect(readFile(join(root, 'src/shared/Welcome.vue'))).rejects.toHaveProperty(
      'code',
      'ENOENT',
    )
    await applyDesktop(plan)
    expect(await readFile(join(root, 'src/shared/Welcome.vue'), 'utf8')).toBe(
      plan.files.get('src/shared/Welcome.vue'),
    )
    expect((await planDesktop({ target: 'macos' }, root)).entry).toBe('src/shared/Welcome.vue')

    const taken = await refusal(
      planDesktop({ target: 'windows', starter: true, entry: 'src/shared/Welcome.vue' }, root),
    )
    expect(taken.code).toBe('starter')
    expect(taken.message).toContain('--starter never overwrites a file')
  })

  it('offers the starter beside an entry that is outside the subset', async () => {
    const root = await existing({ example: 'welcome' })
    await writeFile(join(root, 'src/shared/Welcome.vue'), outside)
    const error = await refusal(planDesktop({ target: 'windows' }, root))
    expect(error.details.starter).toBe('src/shared/desktop/Welcome.vue')
    expect(error.message).toContain('rerun with --entry src/shared/desktop/Welcome.vue --starter')
    const plan = await planDesktop(
      { target: 'windows', starter: true, entry: error.details.starter },
      root,
    )
    // src/shared/services.ts already exports what the starter uses, so it is not written again.
    expect(plan.starter).toEqual(['src/shared/desktop/Welcome.vue'])
    expect(plan.files.get('src/shared/desktop/Welcome.vue')).toContain("from '../services'")
    const main = plan.files.get('apps/windows/src/main.ts')
    expect(main).toContain("'#shared-ui/desktop/Welcome.vue'")
    expect(main).toContain("'#shared-ui/services'")
    expect(plan.checked).toContain('src/shared/services.ts')
    expect(plan.files.has('src/shared/Welcome.vue')).toBe(false)

    const shared = await readFile(join(root, 'src/shared/services.ts'), 'utf8')
    await writeFile(join(root, 'src/shared/services.ts'), 'export const other = 1\n')
    const own = await planDesktop(
      { target: 'windows', starter: true, entry: 'src/shared/desktop/Welcome.vue' },
      root,
    )
    expect(own.starter).toEqual([
      'src/shared/desktop/Welcome.vue',
      'src/shared/desktop/services.ts',
    ])
    expect(own.files.get('apps/windows/src/main.ts')).toContain("'#shared-ui/desktop/services'")
    await writeFile(join(root, 'src/shared/services.ts'), shared)

    await mkdir(join(root, 'src/shared/admin'))
    await writeFile(join(root, 'src/shared/admin/services.js'), 'export const list = []\n')
    const shadowed = await refusal(
      planDesktop({ target: 'windows', starter: true, entry: 'src/shared/admin/Home.vue' }, root),
    )
    expect(shadowed.message).toContain('src/shared/admin/services.js already answers')
    const reused = await planDesktop(
      { target: 'windows', starter: true, entry: 'src/shared/Home.vue' },
      root,
    )
    expect(reused.starter).toEqual(['src/shared/Home.vue'])
    expect(reused.files.get('apps/windows/src/main.ts')).toContain("'#shared-ui/services'")
  })

  it('adds its own configuration keys and leaves the recorded ones as they are', async () => {
    const root = await existing()
    const before = [
      '{',
      '    "schemaVersion": 1,',
      '    "name": "places",',
      '    "target": "web",',
      '    "example": "directory",',
      '    "packageManager": "npm",',
      '    "portability": { "roots": ["src/shared"], "alias": "#mavis", "allowImports": [] },',
      '    "versions": {',
      `        "mavis": "${versions.mavis}",`,
      '        "nativeCore": "9.1.3",',
      '        "nativeRouter": "0.1.0-rc.4",',
      '        "macosNodeApi": "0.4.0"',
      '    },',
      '    "team": ["design", "mobile"]',
      '}',
      '',
    ].join('\n')
    await writeFile(join(root, 'mavis.config.json'), before)
    const manifest = await readFile(join(root, 'package.json'), 'utf8')
    await applyDesktop(await planDesktop({ target: 'macos' }, root))
    const after = await readFile(join(root, 'mavis.config.json'), 'utf8')
    const config = JSON.parse(after)
    expect(config).toMatchObject({
      schemaVersion: 1,
      target: 'web',
      targets: ['web', 'macos'],
      macosRuntime: 'appkit',
      desktop: { existing: true },
      team: ['design', 'mobile'],
      versions: {
        mavis: versions.mavis,
        nativeCore: '9.1.3',
        nativeRouter: '0.1.0-rc.4',
        macosNodeApi: versions.macosNodeApi,
        esbuild: versions.esbuild,
      },
    })
    expect(Object.keys(config.versions)).toHaveLength(5)
    expect(config.apps.macos).toEqual({
      toolkit: 'nativescript-appkit',
      framework: 'vue',
      runtime: versions.macosNodeApi,
    })
    for (const line of before.split('\n').filter((line) => /^ {4}"(?!versions)/.test(line)))
      expect(after).toContain(line.replace(/,$/, ''))
    expect(after).toContain(
      `        "nativeRouter": "0.1.0-rc.4",\n        "macosNodeApi": "${versions.macosNodeApi}",\n        "esbuild": "${versions.esbuild}"\n    },`,
    )
    expect(normalizeConfig(config).targets).toEqual(['web', 'macos'])
    const pkg = await readFile(join(root, 'package.json'), 'utf8')
    expect(pkg.replace(/,\n {4}"(?:build:|package:)?macos": "[^"]+"/g, '')).toBe(manifest)

    await writeFile(
      join(root, 'mavis.config.json'),
      after.replace(`"esbuild": "${versions.esbuild}"`, '"esbuild": "0.25.0"'),
    )
    await applyDesktop(await planDesktop({ target: 'windows' }, root))
    const both = JSON.parse(await readFile(join(root, 'mavis.config.json'), 'utf8'))
    expect(both.targets).toEqual(['web', 'macos', 'windows'])
    expect(both.target).toBe('web')
    expect(both.versions).toMatchObject({
      nativeCore: '9.1.3',
      esbuild: '0.25.0',
      macosNodeApi: versions.macosNodeApi,
      windowsNapi: versions.windowsNapi,
    })
    expect(Object.keys(both.apps)).toEqual(['web', 'macos', 'windows'])
  })

  it('keeps a generated configuration byte for byte apart from the desktop keys', async () => {
    const root = await existing({ targets: 'web,native', packageManager: 'pnpm' })
    const before = await readFile(join(root, 'mavis.config.json'), 'utf8')
    const plan = await planDesktop({ target: 'macos' }, root)
    const after: string = plan.files.get('mavis.config.json')
    const lines = after.split('\n')
    let next = 0
    for (const line of before.split('\n')) {
      const found = lines.findIndex(
        (candidate, index) => index >= next && (candidate === line || candidate === `${line},`),
      )
      expect(found, line).toBeGreaterThanOrEqual(next)
      next = found + 1
    }
    const recorded = JSON.parse(before)
    const config = JSON.parse(after)
    expect(Object.keys(config)).toEqual([...Object.keys(recorded), 'macosRuntime', 'desktop'])
    expect({ ...config, targets: recorded.targets, apps: recorded.apps }).toEqual({
      ...recorded,
      macosRuntime: 'appkit',
      desktop: { existing: true },
    })
    expect(config.targets).toEqual(['web', 'native', 'macos'])
    expect(config.apps).toEqual({ ...recorded.apps, macos: config.apps.macos })
  })

  it('edits JSON in place and falls back to a whole rewrite it can prove', () => {
    const text = '{\n\t"a": [1, 2],\n\t"b": { "c": true },\n\t"d": {\n\t\t"e": 1\n\t}\n}\n'
    expect(
      editJson(text, { a: [1, 2], b: { c: true, f: [] }, d: { e: 2, g: 'h' }, i: { j: [3] } }),
    ).toBe(
      '{\n\t"a": [1, 2],\n\t"b": { "c": true, "f": [] },\n\t"d": {\n\t\t"e": 2,\n\t\t"g": "h"\n\t},\n\t"i": {\n\t\t"j": [\n\t\t\t3\n\t\t]\n\t}\n}\n',
    )
    expect(editJson(text, JSON.parse(text))).toBe(text)
    expect(editJson('{"a":1,"b":2}', { b: 2 })).toBe('{ "b": 2 }')
    expect(editJson('// note\n{"a":1}', { a: 2 })).toBe('{\n  "a": 2\n}\n')
    expect(editJson('{ "a": "}\\"{" }\r\n', { a: '}"{', b: null })).toBe(
      '{ "a": "}\\"{", "b": null }\r\n',
    )
  })

  it.each(['npm', 'pnpm', 'yarn'])(
    'gives exact %s commands and lets pnpm install the pinned Mavis and Jolt versions',
    async (packageManager) => {
      const root = await existing({ packageManager })
      const plan = await planDesktop({ target: 'macos' }, root)
      const flag = { npm: '--prefix', pnpm: '--dir', yarn: '--cwd' }[packageManager]
      expect(plan.commands).toEqual({
        install: `${packageManager} ${flag} apps/macos install`,
        start: `${packageManager} run macos`,
        build: `${packageManager} run build:macos`,
        package: `${packageManager} run package:macos`,
      })
      expect(JSON.parse(plan.files.get('package.json')).scripts.macos).toBe(
        `${packageManager} ${flag} apps/macos run dev`,
      )
      const workspace = plan.files.get('apps/macos/pnpm-workspace.yaml')
      if (packageManager !== 'pnpm') expect(workspace).toBeUndefined()
      else
        expect(workspace).toBe(
          `packages: []\nnodeLinker: hoisted\nallowBuilds:\n  esbuild: true\nminimumReleaseAgeExclude:\n  - '@getcortexlabs/mavis-core@${versions.mavis}'\n  - '@getcortexlabs/mavis-desktop@${versions.mavis}'\n  - '@rafaelaugusto/jolt@${versions.webJolt}'\n`,
        )
    },
  )

  it('reads a keyed slot by the slot it belongs to', async () => {
    const root = await existing()
    await writeFile(
      join(root, 'src/shared/Directory.vue'),
      [
        '<template>',
        '  <MDataTable :rows="[]" :columns="[]" row-key="id">',
        '    <template #cell:name="{ value }"><MText>{{ value }}</MText></template>',
        '    <template #nope><MText>No</MText></template>',
        '  </MDataTable>',
        '</template>',
      ].join('\n'),
    )
    const error = await refusal(planDesktop({ target: 'macos' }, root))
    const slots = error.details.findings
      .filter((item: { kind: string }) => item.kind === 'slot')
      .map((item: { name: string }) => item.name)
    expect(slots).toEqual(['MDataTable#nope'])
  })

  it('groups findings by file and kind and returns each one as data', async () => {
    const root = await existing()
    await writeFile(
      join(root, 'src/shared/Directory.vue'),
      [
        '<script setup lang="ts">',
        "import { MText, MMap, useMavisListMotion, useMavisTheme, type MavisTheme } from '#mavis'",
        '</script>',
        '<template>',
        '  <MButton line-clamp="2" @click.stop="go">Add</MButton>',
        '  <m-button :lineClamp="1">Remove</m-button>',
        '  <MMap :zoom="3" />',
        '  <section><MText v-bind="attrs">Text</MText></section>',
        '</template>',
        '<style scoped>section { color: red }</style>',
      ].join('\n'),
    )
    const error = await refusal(planDesktop({ target: 'macos' }, root))
    const { findings, summary } = error.details
    expect(findings).toContainEqual({
      file: 'src/shared/Directory.vue',
      line: 5,
      kind: 'property',
      name: 'MButton.lineClamp',
      component: 'MButton',
      property: 'lineClamp',
      message: 'MButton.lineClamp is outside the macos contract.',
    })
    expect(findings.map((item: { kind: string; line: number }) => [item.kind, item.line])).toEqual(
      expect.arrayContaining([
        ['import', 2],
        ['modifier', 5],
        ['property', 6],
        ['component', 7],
        ['element', 8],
        ['directive', 8],
      ]),
    )
    expect(error.details.notes).toEqual([
      {
        file: 'src/shared/Directory.vue',
        line: 10,
        kind: 'style',
        name: '<style>',
        message:
          'This <style> block is not applied on desktop. Use component properties instead: color → tone.',
      },
    ])
    const entry = summary.files.find(
      (item: { file: string }) => item.file === 'src/shared/Directory.vue',
    )
    expect(entry.kinds).toEqual({
      import: 2,
      property: 2,
      modifier: 1,
      component: 1,
      element: 1,
      directive: 1,
    })
    expect(summary.total).toBe(findings.length)
    expect(summary.groups).toContainEqual({
      file: 'src/shared/Directory.vue',
      kind: 'property',
      name: 'MButton.lineClamp',
      component: 'MButton',
      property: 'lineClamp',
      count: 2,
      lines: [5, 6],
    })
    expect(error.message).toContain(
      `Desktop adoption cannot reuse these sources yet: ${summary.total} findings in`,
    )
    expect(error.message).toContain(
      '  properties outside the macos contract (2)\n    MButton.lineClamp: lines 5, 6',
    )
    expect(error.message).toContain('  #mavis imports the desktop package does not have (2)')
    expect(error.message).toContain('No files changed.')
  })
})

describe('direct native framework creator', () => {
  it.each(['plain', 'react', 'angular', 'svelte', 'solid'])(
    'generates only the %s adapter and keeps platform constraints explicit',
    async (framework) => {
      const { files, preset } = await projectFiles({ name: 'phone', targets: 'native', framework })
      const pkg = JSON.parse(files.get('package.json'))
      expect(preset.apps.native.framework).toBe(framework)
      expect(files.get('src/screen.ts')).toBeDefined()
      for (const name of ['vue', 'nativescript-vue', '@getcortexlabs/mavis-web'])
        expect(pkg.dependencies).not.toHaveProperty(name)
      for (const other of ['react', 'angular', 'svelte', 'solid'].filter(
        (other) => other !== framework,
      ))
        expect(pkg.dependencies).not.toHaveProperty(`@getcortexlabs/mavis-${other}-nativescript`)
      expect([...files.values()].join('\n')).not.toMatch(/__MAVIS_[A-Z_]+__/)
      expect(() => resolvePreset({ name: 'app', targets: 'windows', framework })).toThrow(
        'iOS/Android starter only',
      )
    },
  )
})
