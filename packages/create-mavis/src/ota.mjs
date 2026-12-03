import { spawn } from 'node:child_process'
import { createPublicKey } from 'node:crypto'
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { crc32, deflateRawSync } from 'node:zlib'
import { versions } from './capabilities.mjs'
import { editJson } from './json-edit.mjs'
import { runInstall } from './package-manager.mjs'

/** A refusal the command explains to the person running it. */
export class OtaError extends Error {}

export const otaPlatforms = ['ios', 'android']
const sdk = '@getcortexlabs/ota-nativescript'
const cli = '@getcortexlabs/ota-cli'
const hookFile = join('hooks', 'after-prepare', 'ota-nativescript-config.mjs')
const hookShim = `export { default } from '${sdk}/hooks/after-prepare';\n`
// The project's own postinstall runs where npm 11 and pnpm skip a dependency's scripts.
const hookScript = `node node_modules/${sdk}/hooks/postinstall.mjs .`
const pending = (platform) => `${platform}-rc-pending`
const localPort = 18787

const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'))
const optionalText = (path) => readFile(path, 'utf8').catch(() => undefined)
const expand = (path) => (path.startsWith('~') ? join(homedir(), path.slice(1)) : resolve(path))
const portable = (path) => {
  const home = relative(homedir(), path)
  return home && !home.startsWith('..') && !isAbsolute(home) ? `~/${home}` : path
}
const inside = (parent, child) => {
  const path = relative(parent, child)
  return !path || (!path.startsWith('..') && !isAbsolute(path))
}

/** The NativeScript app in this directory or in apps/mobile. */
export function findNativeProject(root) {
  for (const directory of [root, join(root, 'apps', 'mobile')])
    if (
      ['nativescript.config.ts', 'nativescript.config.js'].some((file) =>
        existsSync(join(directory, file)),
      )
    )
      return directory
  throw new OtaError(
    'No NativeScript app here or in apps/mobile. Run the command from the app root.',
  )
}

async function appIdOf(project) {
  for (const file of ['nativescript.config.ts', 'nativescript.config.js']) {
    const text = await optionalText(join(project, file))
    const id = text?.match(/\bid\s*:\s*['"]([^'"]+)['"]/)?.[1]
    if (id) return id
  }
  return undefined
}

function managerOf(project, root) {
  for (const directory of [project, root])
    for (const [manager, file] of [
      ['pnpm', 'pnpm-lock.yaml'],
      ['yarn', 'yarn.lock'],
      ['npm', 'package-lock.json'],
    ])
      if (existsSync(join(directory, file))) return manager
  return 'npm'
}

function orbitOf(url) {
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    throw new OtaError(`${url} is not a URL. Pass the address of your Orbit console.`)
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname)
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && local))
    throw new OtaError('Orbit must be reached over HTTPS; plain HTTP is only for localhost.')
  return { base: parsed.href.replace(/\/+$/, ''), insecure: parsed.protocol === 'http:' }
}

/** Calls the Orbit workspace API with an admin token that is never written to disk. */
function orbitApi({ orbit, workspace, token, fetch = globalThis.fetch }) {
  if (!token)
    throw new OtaError(
      'Set ORBIT_TOKEN to an Orbit admin API token scoped to this workspace. It is read from the environment and never saved.',
    )
  const base = `${orbitOf(orbit).base}/api/v1/workspaces/${encodeURIComponent(workspace)}/ota`
  return async (path, init = {}) => {
    const response = await fetch(`${base}${path}`, {
      ...init,
      headers: { authorization: `Bearer ${token}`, ...init.headers },
    })
    const text = await response.text()
    let body
    try {
      body = text ? JSON.parse(text) : undefined
    } catch {
      if (response.ok)
        throw new OtaError(
          `Orbit answered ${response.status} without JSON. Check the --orbit address.`,
        )
    }
    if (response.ok) return body
    const detail = body?.detail ?? body?.title ?? text
    if (response.status === 401 || response.status === 403)
      throw new OtaError(
        `Orbit refused the token (${response.status}). Use an admin token for this workspace.`,
      )
    if (response.status === 409)
      throw new OtaError(
        `The channel changed since it was read (409). Check it in Orbit and run the command again. ${detail ?? ''}`.trim(),
      )
    throw new OtaError(`Orbit answered ${response.status}: ${detail}`)
  }
}

/** Runs a command and resolves with its output; the caller decides what a nonzero exit means. */
export function runCommand(command, args, { cwd, inherit = false } = {}) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: inherit ? 'inherit' : ['ignore', 'pipe', 'pipe'],
      shell: process.platform === 'win32',
    })
    let output = ''
    child.stdout?.on('data', (chunk) => (output += chunk))
    child.stderr?.on('data', (chunk) => (output += chunk))
    child.once('error', (error) =>
      reject(
        error.code === 'ENOENT'
          ? new OtaError(`${command} was not found on this terminal's PATH.`)
          : error,
      ),
    )
    child.once('close', (code) => resolvePromise({ code, output: output.trim() }))
  })
}

/** ota-ns from the app's own dependencies, so the CLI and the SDK stay on one version. */
function otaCli(project, run) {
  let bin
  // The package exports no package.json, so look for it where Node would find the package.
  for (let directory = project; !bin; directory = dirname(directory)) {
    const manifest = join(directory, 'node_modules', cli, 'package.json')
    if (existsSync(manifest))
      // ota-ns only runs when started from its real path, not through a pnpm link.
      bin = realpathSync(
        join(dirname(manifest), JSON.parse(readFileSync(manifest, 'utf8')).bin['ota-ns']),
      )
    else if (dirname(directory) === directory)
      throw new OtaError(
        `${cli} is not installed in ${project}. Install dependencies, then run --ota init again.`,
      )
  }
  return (args, options = {}) => run(process.execPath, [bin, ...args], { cwd: project, ...options })
}

async function settingsOf(root) {
  const config = await readJson(join(root, 'mavis.config.json')).catch(() => undefined)
  if (!config?.ota) throw new OtaError('This project has no OTA setup. Run --ota init first.')
  return config.ota
}

async function saveSettings(root, settings) {
  const path = join(root, 'mavis.config.json')
  const text = await optionalText(path)
  const config = text ? JSON.parse(text) : {}
  await writeFile(
    path,
    text
      ? editJson(text, { ...config, ota: settings })
      : `${JSON.stringify({ ota: settings }, null, 2)}\n`,
  )
}

function rawPublicKey(pem) {
  return createPublicKey(pem)
    .export({ format: 'der', type: 'spki' })
    .subarray(-32)
    .toString('base64')
}

async function manifestKey({ cli: ota, keys, keyId, root }) {
  if (inside(root, keys))
    throw new OtaError(
      `${keys} is inside the project. Keep signing keys outside the app repository.`,
    )
  const publicPem = join(keys, `${keyId}.public.pem`)
  if (existsSync(publicPem)) {
    if (!existsSync(join(keys, `${keyId}.private.pem`)))
      throw new OtaError(
        `${publicPem} has no private key beside it. Restore it or choose another --key-id.`,
      )
    return { publicKey: rawPublicKey(await readFile(publicPem, 'utf8')), created: false }
  }
  const result = await ota(['keygen', '--key-id', keyId, '--out-dir', keys, '--json'])
  if (result.code !== 0) throw new OtaError(`ota-ns keygen failed:\n${result.output}`)
  return { publicKey: JSON.parse(result.output).publicKeyRawBase64, created: true }
}

/**
 * Registers the manifest key, and finds or creates the keys Orbit signs delivery directives with.
 * The app trusts every one of them, so a key registered for rotation keeps working.
 */
async function orbitKeys({ api, appId, keyId, publicKey }) {
  const overview = await api('')
  const keys = (overview.keys ?? []).filter((key) => key.appId === appId)
  const registered = keys.find((key) => key.keyId === keyId)
  if (registered && registered.publicKey !== publicKey)
    throw new OtaError(
      `Orbit already has a different key named ${keyId} for ${appId}. Choose another --key-id.`,
    )
  if (!registered)
    await api('/keys', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ appId, keyId, publicKey }),
    })
  const signers = keys.filter((key) => key.canSign)
  if (!signers.length)
    signers.push(
      await api('/keys', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ appId, keyId: `${appId}-delivery` }),
      }),
    )
  return signers
}

function updatesModule() {
  return `import { Application, ApplicationSettings } from '@nativescript/core'
import { createOtaUpdates, getEmbeddedConfig, HttpUpdateClient } from '${sdk}'

// A stable ID per installation keeps a device in the same rollout group.
function installId() {
  let id = ApplicationSettings.getString('mavis.ota.installId')
  if (!id) {
    id = Array.from({ length: 4 }, () =>
      Math.floor(Math.random() * 2 ** 32)
        .toString(16)
        .padStart(8, '0'),
    ).join('')
    ApplicationSettings.setString('mavis.ota.installId', id)
  }
  return id
}

const config = getEmbeddedConfig()

// The client exists from startup so boot confirmations and recoveries are reported.
export const updates = config
  ? createOtaUpdates({
      config,
      installId: installId(),
      client: new HttpUpdateClient({
        endpoint: config.endpoint,
        eventsEndpoint: config.eventsEndpoint,
        allowInsecureHttp: config.allowInsecureHttp,
      }),
    })
  : undefined

let started = false
// The first screen is on display: confirm this launch, then stage any update for the next one.
// Waiting on the network here would make an offline launch look like a crash and roll it back.
Application.on(Application.displayedEvent, () => {
  if (started || !updates) return
  started = true
  updates.markReady()
  void updates.checkAndStage().catch((error) => console.warn('[OTA] Update check skipped:', error))
})
`
}

async function wireEntry(project) {
  const sources = existsSync(join(project, 'src')) ? 'src' : 'app'
  const module = join(sources, 'ota.ts')
  const files = []
  if (!existsSync(join(project, module))) {
    await writeFile(join(project, module), updatesModule())
    files.push(module)
  }
  for (const entry of ['app.ts', 'main.ts', 'app.js', 'main.js'].map((name) =>
    join(sources, name),
  )) {
    const text = await optionalText(join(project, entry))
    if (text === undefined) continue
    if (/from ['"]\.\/ota['"]|import ['"]\.\/ota['"]/.test(text)) return { files, entry }
    const lines = text.split('\n')
    const last = lines.findLastIndex((line) => /^import\b/.test(line))
    lines.splice(last + 1, 0, "import './ota'")
    await writeFile(join(project, entry), lines.join('\n'))
    files.push(entry)
    return { files, entry }
  }
  return { files, entry: undefined, module }
}

async function addDependencies(project) {
  const path = join(project, 'package.json')
  const text = await readFile(path, 'utf8')
  const pkg = JSON.parse(text)
  const postinstall = pkg.scripts?.postinstall
  const next = {
    ...pkg,
    scripts: {
      ...pkg.scripts,
      postinstall: postinstall?.includes(hookScript)
        ? postinstall
        : postinstall
          ? `${postinstall} && ${hookScript}`
          : hookScript,
    },
    dependencies: { ...pkg.dependencies, [sdk]: versions.ota },
    devDependencies: { ...pkg.devDependencies, [cli]: versions.ota },
  }
  const changed = JSON.stringify(next) !== JSON.stringify(pkg)
  if (changed) await writeFile(path, editJson(text, next))
  return changed
}

async function ignoreBundles(root) {
  const path = join(root, '.gitignore')
  const text = (await optionalText(path)) ?? ''
  if (/^dist-ota\/?$/m.test(text)) return false
  await writeFile(path, `${text}${text && !text.endsWith('\n') ? '\n' : ''}dist-ota/\n`)
  return true
}

async function allowLocalNetworking(project) {
  const path = join(project, 'App_Resources', 'iOS', 'Info.plist')
  const text = await optionalText(path)
  if (text === undefined || text.includes('NSAllowsLocalNetworking')) return false
  const entry =
    '\t<key>NSAppTransportSecurity</key>\n\t<dict>\n\t\t<key>NSAllowsLocalNetworking</key>\n\t\t<true/>\n\t</dict>\n'
  if (text.includes('<key>NSAppTransportSecurity</key>'))
    throw new OtaError(
      `${path} already configures App Transport Security. Add NSAllowsLocalNetworking to it to test against ota-ns serve.`,
    )
  await writeFile(path, text.replace(/<\/dict>\s*<\/plist>\s*$/, `${entry}</dict>\n</plist>\n`))
  return true
}

const localCleartext = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <domain-config cleartextTrafficPermitted="true">
    <domain includeSubdomains="false">127.0.0.1</domain>
    <domain includeSubdomains="false">localhost</domain>
  </domain-config>
</network-security-config>
`

/** Android refuses plain HTTP by default; a local build may reach only this machine without TLS. */
async function allowLocalCleartext(project) {
  const resources = join(project, 'App_Resources', 'Android', 'src', 'main')
  const manifest = join(resources, 'AndroidManifest.xml')
  const text = await optionalText(manifest)
  if (text === undefined || /usesCleartextTraffic="true"|@xml\/mavis_ota_local/.test(text))
    return []
  if (text.includes('networkSecurityConfig'))
    throw new OtaError(
      `${manifest} already has a network security config. Allow cleartext to 127.0.0.1 in it to test against ota-ns serve.`,
    )
  const config = join(resources, 'res', 'xml', 'mavis_ota_local.xml')
  await mkdir(dirname(config), { recursive: true })
  await writeFile(config, localCleartext)
  await writeFile(
    manifest,
    text.replace(
      '<application',
      '<application android:networkSecurityConfig="@xml/mavis_ota_local"',
    ),
  )
  return [config, manifest]
}

/**
 * Sets up signed updates: the SDK and ota-ns, the build hook, a manifest key outside the repository,
 * the keys in Orbit, ota.config.json and the startup call. Safe to run again.
 */
export async function otaInit(options) {
  const root = resolve(options.cwd ?? '.')
  const project = findNativeProject(root)
  const run = options.run ?? runCommand
  const appId = options.appId ?? (await appIdOf(project))
  if (!appId) throw new OtaError('Pass --app-id: the app ID was not found in nativescript.config.')
  const local = Boolean(options.local)
  if (!local && (!options.orbit || !options.workspace))
    throw new OtaError(
      'Pass --orbit with the Orbit console address and --workspace with the workspace ID, or --local to test with ota-ns serve.',
    )
  const orbit = local ? undefined : orbitOf(options.orbit)
  const previous = await readJson(join(root, 'mavis.config.json'))
    .then((config) => config.ota)
    .catch(() => undefined)
  const keyId = options.keyId ?? previous?.manifestKey ?? 'manifest'
  const keys = expand(options.keys ?? previous?.keys ?? join('~', '.ota-keys', appId))
  const api = local ? undefined : orbitApi({ ...options, orbit: orbit.base })

  const files = []
  if (await addDependencies(project))
    files.push(relative(root, join(project, 'package.json')) || 'package.json')
  if (!existsSync(join(project, hookFile))) {
    await mkdir(dirname(join(project, hookFile)), { recursive: true })
    await writeFile(join(project, hookFile), hookShim)
    files.push(relative(root, join(project, hookFile)))
  }
  if (await ignoreBundles(root)) files.push('.gitignore')
  if (options.install !== false)
    await (options.runInstall ?? runInstall)(managerOf(project, root), project)

  const manifest = await manifestKey({ cli: otaCli(project, run), keys, keyId, root })
  const delivery = local
    ? []
    : await orbitKeys({ api, appId, keyId, publicKey: manifest.publicKey })

  const configPath = join(project, 'ota.config.json')
  const existing = await readJson(configPath).catch(() => ({}))
  const port = options.port ?? localPort
  const endpoint = local
    ? `http://127.0.0.1:${port}/check`
    : `${orbit.base}/ota/v1/${encodeURIComponent(options.workspace)}/check`
  const config = {
    appId,
    channel: options.channel ?? existing.channel ?? 'production',
    endpoint,
    ...(local ? {} : { eventsEndpoint: endpoint.replace(/\/check$/, '/events') }),
    ...(local || orbit.insecure ? { allowInsecureHttp: true } : {}),
    publicKeys: {
      [keyId]: manifest.publicKey,
      ...Object.fromEntries(delivery.map((key) => [key.keyId, key.publicKey])),
    },
    platforms: Object.fromEntries(
      otaPlatforms.map((platform) => [
        platform,
        { runtimeContract: existing.platforms?.[platform]?.runtimeContract ?? pending(platform) },
      ]),
    ),
  }
  await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`)
  files.push(relative(root, configPath))
  if (local && (await allowLocalNetworking(project)))
    files.push(relative(root, join(project, 'App_Resources', 'iOS', 'Info.plist')))
  if (local) files.push(...(await allowLocalCleartext(project)).map((file) => relative(root, file)))
  const wired = await wireEntry(project)
  files.push(...wired.files.map((file) => relative(root, join(project, file))))

  await saveSettings(root, {
    project: relative(root, project) || '.',
    ...(local ? { local: true } : { orbit: orbit.base, workspace: options.workspace }),
    manifestKey: keyId,
    keys: portable(keys),
  })
  files.push('mavis.config.json')
  return {
    project,
    appId,
    config,
    keys,
    keyCreated: manifest.created,
    deliveryKeys: delivery.map((key) => key.keyId),
    entry: wired.entry,
    module: wired.module,
    files: [...new Set(files)],
  }
}

async function context(options) {
  const root = resolve(options.cwd ?? '.')
  const settings = await settingsOf(root)
  const project = resolve(root, settings.project ?? '.')
  const platform = options.platform
  if (!otaPlatforms.includes(platform))
    throw new OtaError('Pass --platform ios or --platform android.')
  const config = await readJson(join(project, 'ota.config.json')).catch(() => {
    throw new OtaError(`${join(project, 'ota.config.json')} is missing. Run --ota init first.`)
  })
  const baseline = join(project, `ota.baseline.${platform}.json`)
  return {
    root,
    settings,
    project,
    platform,
    config,
    baseline,
    keys: expand(settings.keys),
    ota: otaCli(project, options.run ?? runCommand),
  }
}

/** Records the runtime contract of the store binary just built, and writes it into ota.config.json. */
export async function otaBaseline(options) {
  const { project, platform, baseline, ota } = await context(options)
  const result = await ota([
    'fingerprint',
    '--platform',
    platform,
    '--project',
    '.',
    '--write-baseline',
    baseline,
    '--write-config',
  ])
  if (result.code !== 0)
    throw new OtaError(
      `ota-ns fingerprint failed. Build the ${platform} store binary first (ns build ${platform} --release).\n${result.output}`,
    )
  const config = await readJson(join(project, 'ota.config.json'))
  return {
    baseline,
    runtimeContract: config.platforms?.[platform]?.runtimeContract ?? config.runtimeContract,
    output: result.output,
  }
}

async function listFiles(directory, base = directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) files.push(...(await listFiles(path, base)))
    else if (entry.isFile()) files.push(relative(base, path).split('\\').join('/'))
  }
  return files
}

/** A ZIP of the packed release: manifest.json and files/ at its root, as Orbit expects. */
export async function zipRelease(directory) {
  const names = (await listFiles(directory)).filter(
    (name) => name === 'manifest.json' || name.startsWith('files/'),
  )
  if (!names.includes('manifest.json')) throw new OtaError(`${directory} has no manifest.json.`)
  const parts = []
  const central = []
  let offset = 0
  for (const name of names) {
    const data = await readFile(join(directory, name))
    const packed = deflateRawSync(data)
    const path = Buffer.from(name)
    const header = Buffer.alloc(30)
    header.writeUInt32LE(0x04034b50, 0)
    header.writeUInt16LE(20, 4)
    header.writeUInt16LE(0x0800, 6)
    header.writeUInt16LE(8, 8)
    header.writeUInt32LE(crc32(data), 14)
    header.writeUInt32LE(packed.length, 18)
    header.writeUInt32LE(data.length, 22)
    header.writeUInt16LE(path.length, 26)
    const record = Buffer.alloc(46)
    record.writeUInt32LE(0x02014b50, 0)
    record.writeUInt16LE(20, 4)
    record.writeUInt16LE(20, 6)
    record.writeUInt16LE(0x0800, 8)
    record.writeUInt16LE(8, 10)
    record.writeUInt32LE(crc32(data), 16)
    record.writeUInt32LE(packed.length, 20)
    record.writeUInt32LE(data.length, 24)
    record.writeUInt16LE(path.length, 28)
    record.writeUInt32LE(offset, 42)
    parts.push(header, path, packed)
    central.push(record, path)
    offset += header.length + path.length + packed.length
  }
  const directoryBytes = Buffer.concat(central)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(names.length, 8)
  end.writeUInt16LE(names.length, 10)
  end.writeUInt32LE(directoryBytes.length, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...parts, directoryBytes, end])
}

const stamp = () => new Date().toISOString().replace(/\D/g, '').slice(0, 14)

/**
 * Prepares the release bundle, refuses native drift from the store binary, packs and verifies it,
 * then uploads it to Orbit and points a channel at it.
 */
export async function otaPublish(options) {
  const { project, platform, config, baseline, keys, settings, ota } = await context(options)
  const run = options.run ?? runCommand
  if (!existsSync(baseline))
    throw new OtaError(
      `${baseline} is missing. Build the ${platform} store binary and run --ota baseline --platform ${platform} first.`,
    )
  const contract = config.platforms?.[platform]?.runtimeContract ?? config.runtimeContract
  if (!contract || contract === pending(platform))
    throw new OtaError(
      `ota.config.json still has the placeholder contract for ${platform}. Run --ota baseline --platform ${platform} after the store build.`,
    )
  const releaseId = options.releaseId ?? `${platform}-${stamp()}`
  if (!/^[A-Za-z0-9][\w.-]*$/.test(releaseId))
    throw new OtaError('A release ID takes letters, digits, dots, dashes and underscores.')
  const steps = []
  const prepared = await run('ns', ['prepare', platform, '--release', '--env.production'], {
    cwd: project,
    inherit: options.inherit,
  })
  if (prepared.code !== 0)
    throw new OtaError(`ns prepare ${platform} --release failed.\n${prepared.output}`)
  steps.push('prepared')
  const drift = await ota([
    'fingerprint',
    '--platform',
    platform,
    '--project',
    '.',
    '--baseline',
    baseline,
  ])
  if (drift.code === 2)
    throw new OtaError(
      `The native side changed since the ${platform} store binary, so this release needs a new store build:\n${drift.output}`,
    )
  if (drift.code !== 0) throw new OtaError(`ota-ns fingerprint failed:\n${drift.output}`)
  steps.push('compatible')
  const out = join(project, 'dist-ota', releaseId)
  if (existsSync(out)) throw new OtaError(`${out} already exists. Choose another --release-id.`)
  const keyId = settings.manifestKey
  const packed = await ota([
    'pack',
    '--platform',
    platform,
    '--project',
    '.',
    '--baseline',
    baseline,
    '--release-id',
    releaseId,
    '--private-key',
    join(keys, `${keyId}.private.pem`),
    '--key-id',
    keyId,
    '--out',
    out,
  ])
  if (packed.code !== 0) throw new OtaError(`ota-ns pack failed:\n${packed.output}`)
  const verified = await ota([
    'verify',
    '--bundle',
    out,
    '--config',
    'ota.config.json',
    '--baseline',
    baseline,
  ])
  if (verified.code !== 0)
    throw new OtaError(`ota-ns verify refused the bundle:\n${verified.output}`)
  steps.push('packed', 'verified')
  const zip = `${out}.zip`
  await writeFile(zip, await zipRelease(out))
  const summary = { releaseId, platform, bundle: out, zip, steps, uploaded: false }
  if (options.dryRun || settings.local) return { ...summary, local: Boolean(settings.local) }

  const api = orbitApi({ ...options, orbit: settings.orbit, workspace: settings.workspace })
  const release = await api(`/releases?appId=${encodeURIComponent(config.appId)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/zip' },
    body: await readFile(zip),
  })
  summary.uploaded = true
  summary.release = release
  // A release reaches devices only through a channel the person names.
  const channel = options.channel
  if (!channel) return summary
  const rollout = options.rollout ?? 100
  if (!Number.isInteger(rollout) || rollout < 0 || rollout > 100)
    throw new OtaError('--rollout takes a whole percentage from 0 to 100.')
  const scope = {
    appId: release.appId ?? config.appId,
    platform: release.platform ?? platform,
    targetBuild: release.targetBuild,
    runtimeContract: release.runtimeContract ?? contract,
  }
  const overview = await api('')
  const current = (overview.channels ?? []).find(
    (entry) =>
      entry.channel === channel &&
      entry.appId === scope.appId &&
      entry.platform === scope.platform &&
      entry.targetBuild === scope.targetBuild &&
      entry.runtimeContract === scope.runtimeContract,
  )
  summary.channel = await api('/channels', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      ...scope,
      channel,
      action: 'assign',
      releaseId: release.releaseId ?? releaseId,
      percentage: rollout,
      ...(current ? { expectedSeq: current.directiveSeq } : {}),
    }),
  })
  return summary
}

/** Serves the newest packed release with ota-ns serve, for a build set up with --ota init --local. */
export async function otaServe(options) {
  const { project, platform, keys, settings, ota } = await context(options)
  const bundles = join(project, 'dist-ota')
  const releases = []
  if (existsSync(bundles))
    for (const entry of await readdir(bundles, { withFileTypes: true }))
      if (entry.isDirectory() && existsSync(join(bundles, entry.name, 'manifest.json'))) {
        const manifest = await readJson(join(bundles, entry.name, 'manifest.json'))
        if (manifest.manifest?.platform === platform)
          releases.push({ name: entry.name, time: (await stat(join(bundles, entry.name))).mtimeMs })
      }
  releases.sort((a, b) => a.time - b.time || a.name.localeCompare(b.name))
  const releaseId = options.releaseId ?? releases.at(-1)?.name
  if (!releaseId || !existsSync(join(bundles, releaseId)))
    throw new OtaError(
      `No packed ${platform} release in ${bundles}. Run --ota publish --platform ${platform} --dry-run first.`,
    )
  const keyId = settings.manifestKey
  // Each serve needs a directive sequence above the last one the device accepted.
  const sequence = options.sequence ?? Math.floor(Date.now() / 1000)
  const args = [
    'serve',
    '--bundle',
    join(bundles, releaseId),
    '--private-key',
    join(keys, `${keyId}.private.pem`),
    '--key-id',
    keyId,
    '--port',
    String(options.port ?? localPort),
    '--mode',
    options.mode ?? 'update',
    '--directive-seq',
    String(sequence),
  ]
  if (options.dryRun) return { releaseId, args }
  const result = await ota(args, { inherit: true })
  return { releaseId, args, code: result.code }
}
