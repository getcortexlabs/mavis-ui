import { lstat, readFile, writeFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { versions, normalizeConfig } from './capabilities.mjs'
import { editJson } from './json-edit.mjs'
import { packageCommands, runInstall } from './package-manager.mjs'

const packages = new Set(
  [
    'create-mavis',
    'mavis',
    'mavis-core',
    'mavis-web',
    'mavis-desktop',
    ...['angular', 'svelte', 'react', 'solid'].map((name) => 'mavis-' + name + '-nativescript'),
  ].map((name) => '@getcortexlabs/' + name),
)
const exact = /^\d+\.\d+\.\d+(?:-(?:rc|beta|alpha)\.\d+(?:\.\d+)*)?$/
const channel = (v) => v.split('-')[1]?.split('.')[0] ?? 'latest'
async function optional(file, directory = false) {
  try {
    const info = await lstat(file)
    if (directory ? !info.isDirectory() : !info.isFile())
      throw new Error('Expected a regular project path: ' + file)
    return directory ? true : await readFile(file, 'utf8')
  } catch (e) {
    if (e.code === 'ENOENT') return undefined
    throw e
  }
}

// The executing creator carries the reviewed pins, including for an unpublished local pack.
// Older release metadata is read as data only. Never execute a downloaded creator.
async function releasePins(to, signal) {
  if (to === undefined || to === versions.mavis) return versions
  if (!exact.test(to)) throw new Error('--to expects an exact Mavis version.')
  const response = await fetch('https://registry.npmjs.org/@getcortexlabs%2fmavis/' + to, {
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(20000)])
      : AbortSignal.timeout(20000),
  })
  if (!response.ok)
    throw new Error('Cannot resolve Mavis ' + to + ' on npm (' + response.status + ').')
  const pkg = await response.json()
  const jolt = pkg.peerDependencies?.['@rafaelaugusto/jolt']?.replace(/^[~^]/, '')
  if (pkg.version !== to || pkg.name !== '@getcortexlabs/mavis' || !jolt || !exact.test(jolt))
    throw new Error('Release does not declare a compatible Jolt pin. Use its matching creator.')
  return { mavis: to, jolt, webJolt: jolt }
}

export async function planUpdate(root, { to, signal } = {}) {
  const raw = await optional(join(root, 'mavis.config.json'))
  if (!raw) throw new Error('Run --update beside mavis.config.json.')
  const config = JSON.parse(raw)
  const { targets } = normalizeConfig(config)
  const from = config.versions?.mavis
  if (!targets || !exact.test(from)) throw new Error('Missing recorded Mavis version or targets.')
  const pins = await releasePins(to, signal)
  const [major, minor] = from.split('.')
  if (
    !pins.mavis.startsWith(major + '.' + minor + '.') ||
    pins.mavis.startsWith(from + '-') ||
    (from.localeCompare(pins.mavis, 'en', { numeric: true }) > 0 &&
      !from.startsWith(pins.mavis + '-'))
  )
    throw new Error('Use the migration guide for downgrades and major or minor version changes.')
  const detected = []
  for (const name of ['npm', 'pnpm', 'yarn'])
    if ((await optional(join(root, packageCommands(name).lockfile))) !== undefined)
      detected.push(name)
  const manager = config.packageManager ?? detected[0] ?? 'npm'
  if (detected.some((n) => n !== manager))
    throw new Error('Conflicting root lockfiles. Verify the package manager before updating.')
  const lock = packageCommands(manager).lockfile
  const changes = new Map()
  const originals = new Map()
  const installs = new Set()
  const dependencies = []
  const installed = {}
  const paths = ['.']
  if (await optional(join(root, 'apps'), true)) {
    for (const dir of ['web', 'mobile', 'macos', 'windows']) {
      if (!targets.includes(dir === 'mobile' ? 'native' : dir)) continue
      if (await optional(join(root, 'apps', dir), true)) paths.push('apps/' + dir)
    }
  }
  const pkgText = await optional(join(root, 'package.json'))
  if (!pkgText) throw new Error('Missing root package.json.')
  const rootPkg = JSON.parse(pkgText)
  const workspaces = rootPkg.workspaces?.packages ?? rootPkg.workspaces ?? []
  const pnpm = manager === 'pnpm' ? await optional(join(root, 'pnpm-workspace.yaml')) : ''
  for (const dir of paths) {
    const path = dir === '.' ? 'package.json' : dir + '/package.json'
    const text = dir === '.' ? pkgText : await optional(join(root, path))
    if (!text) continue
    const pkg = JSON.parse(text)
    const isWeb = !!pkg.dependencies?.['@getcortexlabs/mavis-web']
    for (const group of ['dependencies', 'devDependencies', 'optionalDependencies']) {
      for (const [name, old] of Object.entries(pkg[group] ?? {})) {
        const next = packages.has(name)
          ? pins.mavis
          : ['@rafaelaugusto/jolt', '@rafaelaugusto/jolt-native'].includes(name)
            ? isWeb
              ? pins.webJolt
              : pins.jolt
            : null
        if (!next) continue
        if (typeof old !== 'string' || !exact.test(old.replace(/^[~^]/, '')))
          throw new Error('Review the custom pin for ' + name + ' in ' + path + ' before updating.')
        if (packages.has(name)) {
          for (const base of new Set([dir, '.'])) {
            try {
              const manifest = JSON.parse(
                await readFile(join(root, base, 'node_modules', name, 'package.json'), 'utf8'),
              )
              if (manifest.name === name) installed[dir + '/' + name] = manifest.version
              break
            } catch (e) {
              if (e.code !== 'ENOENT') throw e
            }
          }
        }
        dependencies.push({ path, name, from: old, to: next })
        pkg[group][name] = next
      }
    }
    const updated = editJson(text, pkg)
    if (updated === text) continue
    originals.set(path, text)
    changes.set(path, updated)
    const workspace =
      workspaces.includes(dir) ||
      workspaces.includes('apps/*') ||
      (dir === 'apps/web' && /apps\/web/.test(pnpm ?? ''))
    installs.add(workspace ? '.' : dir)
  }
  if (!dependencies.some((dep) => packages.has(dep.name)))
    throw new Error('No installed Mavis dependencies in the project manifests.')
  const updated = editJson(raw, {
    ...config,
    versions: {
      ...config.versions,
      mavis: pins.mavis,
      ...(config.versions.jolt || dependencies.some((d) => d.name.startsWith('@rafaelaugusto/'))
        ? { jolt: pins.jolt }
        : {}),
      ...(config.versions.webJolt ? { webJolt: pins.webJolt } : {}),
    },
  })
  if (raw !== updated) {
    originals.set('mavis.config.json', raw)
    changes.set('mavis.config.json', updated)
  }
  for (const dir of installs) {
    const path = dir === '.' ? lock : dir + '/' + lock
    originals.set(path, await optional(join(root, path)))
  }
  const summary = {
    from,
    to: pins.mavis,
    channel: channel(from),
    destinationChannel: channel(pins.mavis),
    manager,
    targets,
    installed,
    dependencies: dependencies.filter((d) => d.from !== d.to),
    files: [...originals.keys()],
    rebuild: changes.size > 0 && targets.some((t) => t !== 'web'),
  }
  return { root, manager, installs, changes, originals, summary }
}

export async function applyUpdate(plan, { signal, install = runInstall } = {}) {
  const { root, changes, originals, installs, manager } = plan
  for (const [path, original] of originals)
    if ((await optional(join(root, path))) !== original)
      throw new Error(path + ' changed after preview. Run --update again.')
  try {
    for (const [path, text] of changes) {
      signal?.throwIfAborted()
      await writeFile(join(root, path), text)
    }
    for (const dir of installs) await install(manager, join(root, dir), signal, { update: true })
  } catch (cause) {
    const restore = []
    for (const [path, text] of originals) {
      try {
        if (text === undefined) {
          if ((await optional(join(root, path))) !== undefined) await unlink(join(root, path))
        } else await writeFile(join(root, path), text)
      } catch {
        restore.push(path)
      }
    }
    throw new Error(
      cause.message +
        ' ' +
        (restore.length
          ? 'Restore manually: ' + restore.join(', ')
          : 'Manifests and locks restored. Run the original install again to restore node_modules.'),
      { cause },
    )
  }
}
