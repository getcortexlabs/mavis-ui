import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { generateKeyPairSync } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { inflateRawSync } from 'node:zlib'
import {
  otaBaseline,
  otaInit,
  otaPublish,
  otaServe,
  zipRelease,
  // @ts-expect-error The creator ships native ESM.
} from '../packages/create-mavis/src/ota.mjs'

type Call = { command: string; args: string[] }
type Request = { url: string; method: string; headers: Record<string, string>; body?: unknown }

let root: string
let keys: string
let calls: Call[]
let requests: Request[]
let drift: boolean
let channels: Array<Record<string, unknown>>

const files = (dir: string): Promise<string[]> =>
  readdir(dir, { recursive: true, withFileTypes: true }).then((entries) =>
    entries
      .filter((entry) => entry.isFile())
      .map((entry) => relative(dir, join(entry.parentPath, entry.name))),
  )

const flag = (args: string[], name: string) => args[args.indexOf(`--${name}`) + 1] ?? ''

async function run(command: string, args: string[], { cwd }: { cwd: string }) {
  const bin = command === process.execPath ? args[0] : undefined
  const [verb = '', ...rest] = bin ? args.slice(1) : [command, ...args]
  calls.push({ command: verb, args: rest })
  expect(cwd).toBe(root)
  if (bin) expect(bin).toBe(join(root, 'node_modules/@getcortexlabs/ota-cli/dist/cli.js'))
  if (verb === 'keygen') {
    const { privateKey, publicKey } = generateKeyPairSync('ed25519')
    const dir = flag(rest, 'out-dir')
    const id = flag(rest, 'key-id')
    await mkdir(dir, { recursive: true })
    await writeFile(
      join(dir, `${id}.private.pem`),
      privateKey.export({ format: 'pem', type: 'pkcs8' }),
    )
    await writeFile(
      join(dir, `${id}.public.pem`),
      publicKey.export({ format: 'pem', type: 'spki' }),
    )
    const raw = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('base64')
    return { code: 0, output: JSON.stringify({ keyId: id, publicKeyRawBase64: raw }) }
  }
  if (verb === 'fingerprint' && rest.includes('--write-baseline')) {
    await writeFile(flag(rest, 'write-baseline'), '{"runtimeContract":"rc-1"}\n')
    const config = JSON.parse(await readFile(join(root, 'ota.config.json'), 'utf8'))
    config.platforms[flag(rest, 'platform')].runtimeContract = 'rc-1'
    await writeFile(join(root, 'ota.config.json'), JSON.stringify(config))
    return { code: 0, output: '' }
  }
  if (verb === 'fingerprint')
    return drift
      ? { code: 2, output: 'Incompatible: plugins changed\n  + @nativescript/camera' }
      : { code: 0, output: 'Compatible' }
  if (verb === 'pack') {
    const out = flag(rest, 'out')
    await mkdir(join(out, 'files', 'assets'), { recursive: true })
    await writeFile(
      join(out, 'manifest.json'),
      JSON.stringify({ manifest: { platform: flag(rest, 'platform') } }),
    )
    await writeFile(join(out, 'files', 'bundle.js'), 'console.log("next")'.repeat(40))
    await writeFile(join(out, 'files', 'assets', 'logo.png'), Buffer.from([1, 2, 3]))
    return { code: 0, output: '' }
  }
  return { code: 0, output: '' }
}

async function fetch(url: string, init: RequestInit = {}) {
  const headers = (init.headers ?? {}) as Record<string, string>
  const body =
    init.body instanceof Uint8Array
      ? init.body
      : init.body
        ? JSON.parse(String(init.body))
        : undefined
  requests.push({ url, method: init.method ?? 'GET', headers, body })
  const path = new URL(url).pathname.replace('/api/v1/workspaces/ws-1/ota', '')
  const reply = (status: number, value: unknown) =>
    new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json' } })
  if (headers.authorization !== 'Bearer secret') return reply(403, { title: 'Forbidden' })
  if (path === '') return reply(200, { keys: orbitKeys, releases: [], channels, metrics: [] })
  if (path === '/keys') {
    const key = body as { appId: string; keyId: string; publicKey?: string }
    const created = { ...key, publicKey: key.publicKey ?? 'ZGVsaXZlcnk=', canSign: !key.publicKey }
    orbitKeys.push(created)
    return reply(201, created)
  }
  if (path === '/releases')
    return reply(201, {
      appId: 'org.example.app',
      platform: 'ios',
      targetBuild: '42',
      runtimeContract: 'rc-1',
      releaseId: 'ios-7',
    })
  if (path === '/channels') return reply(200, { ...(body as object), directiveSeq: 4 })
  return reply(404, { title: 'Not found' })
}
let orbitKeys: Array<Record<string, unknown>>

const options = (extra: Record<string, unknown> = {}) => ({
  cwd: root,
  run,
  fetch,
  token: 'secret',
  install: false,
  keys,
  ...extra,
})

beforeEach(async () => {
  const base = await realpath(await mkdtemp(join(tmpdir(), 'mavis-ota-')))
  root = join(base, 'app')
  keys = join(base, 'keys')
  calls = []
  requests = []
  drift = false
  channels = []
  orbitKeys = []
  await mkdir(join(root, 'src'), { recursive: true })
  await mkdir(join(root, 'App_Resources/iOS'), { recursive: true })
  await mkdir(join(root, 'node_modules/@getcortexlabs/ota-cli/dist'), { recursive: true })
  await writeFile(
    join(root, 'node_modules/@getcortexlabs/ota-cli/package.json'),
    '{"name":"@getcortexlabs/ota-cli","bin":{"ota-ns":"./dist/cli.js"}}',
  )
  await writeFile(join(root, 'node_modules/@getcortexlabs/ota-cli/dist/cli.js'), '')
  await writeFile(
    join(root, 'nativescript.config.ts'),
    "export default { id: 'org.example.app', appPath: 'src' }\n",
  )
  await writeFile(
    join(root, 'package.json'),
    '{\n  "name": "app",\n  "dependencies": {\n    "@nativescript/core": "9.1.4"\n  }\n}\n',
  )
  await writeFile(
    join(root, 'src/app.ts'),
    "import { createApp } from 'nativescript-vue'\nimport App from './App.vue'\ncreateApp(App).start()\n",
  )
  await writeFile(
    join(root, 'App_Resources/iOS/Info.plist'),
    '<plist><dict>\n  <key>CFBundleName</key><string>App</string>\n</dict></plist>\n',
  )
  await writeFile(join(root, '.gitignore'), 'node_modules/\nhooks/\n')
})

afterEach(() => rm(join(root, '..'), { recursive: true, force: true }))

async function init(extra: Record<string, unknown> = {}) {
  return otaInit(options({ orbit: 'https://orbit.example.com/', workspace: 'ws-1', ...extra }))
}

describe('--ota init', () => {
  it('sets up the SDK, keys and config without writing a private key into the project', async () => {
    const result = await init()
    const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
    expect(pkg.dependencies['@getcortexlabs/ota-nativescript']).toBe('0.1.0-alpha.0')
    expect(pkg.devDependencies['@getcortexlabs/ota-cli']).toBe('0.1.0-alpha.0')
    expect(pkg.scripts.postinstall).toBe(
      'node node_modules/@getcortexlabs/ota-nativescript/hooks/postinstall.mjs .',
    )
    expect(
      await readFile(join(root, 'hooks/after-prepare/ota-nativescript-config.mjs'), 'utf8'),
    ).toBe("export { default } from '@getcortexlabs/ota-nativescript/hooks/after-prepare';\n")

    const config = JSON.parse(await readFile(join(root, 'ota.config.json'), 'utf8'))
    expect(config).toMatchObject({
      appId: 'org.example.app',
      channel: 'production',
      endpoint: 'https://orbit.example.com/ota/v1/ws-1/check',
      eventsEndpoint: 'https://orbit.example.com/ota/v1/ws-1/events',
      platforms: {
        ios: { runtimeContract: 'ios-rc-pending' },
        android: { runtimeContract: 'android-rc-pending' },
      },
    })
    expect(config.allowInsecureHttp).toBeUndefined()
    expect(Object.keys(config.publicKeys)).toEqual(['manifest', 'org.example.app-delivery'])
    expect(config.publicKeys['org.example.app-delivery']).toBe('ZGVsaXZlcnk=')

    const registered = requests.filter((request) => request.url.endsWith('/ota/keys'))
    expect(registered.map((request) => request.body)).toEqual([
      { appId: 'org.example.app', keyId: 'manifest', publicKey: config.publicKeys.manifest },
      { appId: 'org.example.app', keyId: 'org.example.app-delivery' },
    ])
    expect(result.keyCreated).toBe(true)
    expect(result.deliveryKeys).toEqual(['org.example.app-delivery'])
    expect(await readdir(keys)).toEqual(['manifest.private.pem', 'manifest.public.pem'])

    for (const file of await files(root)) {
      if (file.startsWith('node_modules')) continue
      const text = await readFile(join(root, file), 'utf8')
      expect(text, file).not.toContain('PRIVATE KEY')
      expect(text, file).not.toContain('secret')
    }
    const settings = JSON.parse(await readFile(join(root, 'mavis.config.json'), 'utf8'))
    expect(settings.ota).toEqual({
      project: '.',
      orbit: 'https://orbit.example.com',
      workspace: 'ws-1',
      manifestKey: 'manifest',
      keys,
    })
    expect(await readFile(join(root, '.gitignore'), 'utf8')).toBe(
      'node_modules/\nhooks/\ndist-ota/\n',
    )

    const entry = await readFile(join(root, 'src/app.ts'), 'utf8')
    expect(entry).toBe(
      "import { createApp } from 'nativescript-vue'\nimport App from './App.vue'\nimport './ota'\ncreateApp(App).start()\n",
    )
    const updates = await readFile(join(root, 'src/ota.ts'), 'utf8')
    expect(updates).toContain('updates.markReady()')
    expect(updates.indexOf('updates.markReady()')).toBeLessThan(updates.indexOf('checkAndStage()'))
    expect(updates).toContain('installId: installId()')
    expect(result.files).toContain('src/ota.ts')
  })

  it('runs again without new keys, imports or Orbit registrations', async () => {
    await init()
    const pem = await readFile(join(keys, 'manifest.private.pem'), 'utf8')
    const before = requests.length
    const again = await init()
    expect(again.keyCreated).toBe(false)
    expect(await readFile(join(keys, 'manifest.private.pem'), 'utf8')).toBe(pem)
    expect(requests.slice(before).map((request) => request.method)).toEqual(['GET'])
    expect((await readFile(join(root, 'src/app.ts'), 'utf8')).match(/\.\/ota/g)).toHaveLength(1)
    expect(calls.filter((call) => call.command === 'keygen')).toHaveLength(1)
  })

  it('trusts every delivery key Orbit already holds for the app', async () => {
    orbitKeys.push(
      { appId: 'org.example.app', keyId: 'delivery-2026', publicKey: 'b2xk', canSign: true },
      { appId: 'org.example.app', keyId: 'delivery-2027', publicKey: 'bmV4dA==', canSign: true },
      { appId: 'org.other.app', keyId: 'other', publicKey: 'b3RoZXI=', canSign: true },
    )
    const result = await init()
    const config = JSON.parse(await readFile(join(root, 'ota.config.json'), 'utf8'))
    expect(Object.keys(config.publicKeys)).toEqual(['manifest', 'delivery-2026', 'delivery-2027'])
    expect(result.deliveryKeys).toEqual(['delivery-2026', 'delivery-2027'])
    expect(requests.filter((request) => request.method === 'POST')).toHaveLength(1)
  })

  it('refuses keys inside the project, a missing token and a key ID Orbit holds for another key', async () => {
    await expect(init({ keys: join(root, '.keys') })).rejects.toThrow('outside the app repository')
    await expect(init({ token: undefined })).rejects.toThrow('ORBIT_TOKEN')
    await expect(init({ orbit: 'http://orbit.example.com' })).rejects.toThrow('HTTPS')
    orbitKeys.push({
      appId: 'org.example.app',
      keyId: 'manifest',
      publicKey: 'b3RoZXI=',
      canSign: false,
    })
    await expect(init()).rejects.toThrow('different key named manifest')
    expect(existsSync(join(root, 'ota.config.json'))).toBe(false)
  })

  it('points a --local build at ota-ns serve and allows the local network on iOS', async () => {
    await otaInit(options({ local: true }))
    const config = JSON.parse(await readFile(join(root, 'ota.config.json'), 'utf8'))
    expect(config.endpoint).toBe('http://127.0.0.1:18787/check')
    expect(config.allowInsecureHttp).toBe(true)
    expect(Object.keys(config.publicKeys)).toEqual(['manifest'])
    expect(requests).toEqual([])
    expect(await readFile(join(root, 'App_Resources/iOS/Info.plist'), 'utf8')).toContain(
      '<key>NSAllowsLocalNetworking</key>',
    )
  })
})

describe('--ota publish', () => {
  beforeEach(async () => {
    await init()
    await otaBaseline(options({ platform: 'ios' }))
    calls = []
    requests = []
  })

  it('prepares, checks the baseline, packs, verifies, uploads and assigns the channel', async () => {
    channels.push({
      appId: 'org.example.app',
      platform: 'ios',
      targetBuild: '42',
      runtimeContract: 'rc-1',
      channel: 'staging',
      directiveSeq: 3,
    })
    const result = await otaPublish(
      options({ platform: 'ios', releaseId: 'ios-7', channel: 'staging', rollout: 25 }),
    )
    expect(calls.map((call) => call.command)).toEqual(['ns', 'fingerprint', 'pack', 'verify'])
    expect(calls[0]!.args).toEqual(['prepare', 'ios', '--release', '--env.production'])
    const pack = calls[2]!.args
    expect(flag(pack, 'private-key')).toBe(join(keys, 'manifest.private.pem'))
    expect(flag(pack, 'baseline')).toBe(join(root, 'ota.baseline.ios.json'))
    expect(result.steps).toEqual(['prepared', 'compatible', 'packed', 'verified'])

    const upload = requests.find((request) => request.url.includes('/ota/releases'))!
    expect(upload.url).toBe(
      'https://orbit.example.com/api/v1/workspaces/ws-1/ota/releases?appId=org.example.app',
    )
    expect(upload.headers['content-type']).toBe('application/zip')
    expect(unzip(Buffer.from(upload.body as Uint8Array))).toEqual({
      'files/assets/logo.png': '\u0001\u0002\u0003',
      'files/bundle.js': 'console.log("next")'.repeat(40),
      'manifest.json': '{"manifest":{"platform":"ios"}}',
    })
    const assign = requests.find((request) => request.url.endsWith('/ota/channels'))!
    expect(assign.body).toEqual({
      appId: 'org.example.app',
      platform: 'ios',
      targetBuild: '42',
      runtimeContract: 'rc-1',
      channel: 'staging',
      action: 'assign',
      releaseId: 'ios-7',
      percentage: 25,
      expectedSeq: 3,
    })
  })

  it('uploads without delivering when no channel is named, and stops before the upload on --dry-run', async () => {
    const uploaded = await otaPublish(options({ platform: 'ios', releaseId: 'ios-8' }))
    expect(uploaded.uploaded).toBe(true)
    expect(requests.some((request) => request.url.endsWith('/ota/channels'))).toBe(false)
    requests = []
    const dry = await otaPublish(options({ platform: 'ios', releaseId: 'ios-9', dryRun: true }))
    expect(dry.uploaded).toBe(false)
    expect(requests).toEqual([])
    expect(existsSync(join(root, 'dist-ota/ios-9.zip'))).toBe(true)
  })

  it('refuses native drift with the section diff before packing', async () => {
    drift = true
    await expect(otaPublish(options({ platform: 'ios' }))).rejects.toThrow(
      /needs a new store build:\nIncompatible: plugins changed\n {2}\+ @nativescript\/camera/,
    )
    expect(calls.map((call) => call.command)).toEqual(['ns', 'fingerprint'])
  })

  it('refuses a platform whose store build has no baseline yet', async () => {
    await expect(otaPublish(options({ platform: 'android' }))).rejects.toThrow(
      'ota.baseline.android.json is missing',
    )
    await expect(
      otaPublish(options({ platform: 'ios', rollout: 101, channel: 'beta' })),
    ).rejects.toThrow('whole percentage')
  })
})

describe('--ota serve', () => {
  it('serves the newest packed release with the manifest key', async () => {
    await otaInit(options({ local: true }))
    await otaBaseline(options({ platform: 'android' }))
    await otaPublish(options({ platform: 'android', releaseId: 'android-20261201' }))
    await otaPublish(options({ platform: 'android', releaseId: 'android-20261202' }))
    await mkdir(join(root, 'dist-ota/ios-later'), { recursive: true })
    await writeFile(
      join(root, 'dist-ota/ios-later/manifest.json'),
      JSON.stringify({ manifest: { platform: 'ios' } }),
    )
    const result = await otaServe(options({ platform: 'android', dryRun: true, sequence: 9 }))
    expect(result.releaseId).toBe('android-20261202')
    expect(result.args).toEqual([
      'serve',
      '--bundle',
      join(root, 'dist-ota/android-20261202'),
      '--private-key',
      join(keys, 'manifest.private.pem'),
      '--key-id',
      'manifest',
      '--port',
      '18787',
      '--mode',
      'update',
      '--directive-seq',
      '9',
    ])
  })
})

describe('release ZIP', () => {
  it('keeps only manifest.json and files/ at the root', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mavis-ota-zip-'))
    await mkdir(join(dir, 'files'), { recursive: true })
    await writeFile(join(dir, 'manifest.json'), '{}')
    await writeFile(join(dir, 'files', 'a.js'), 'a')
    await writeFile(join(dir, 'notes.txt'), 'local')
    expect(Object.keys(unzip(await zipRelease(dir)))).toEqual(['files/a.js', 'manifest.json'])
    await rm(dir, { recursive: true })
  })
})

function unzip(zip: Buffer) {
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]))
  const count = zip.readUInt16LE(end + 10)
  let offset = zip.readUInt32LE(end + 16)
  const entries: Record<string, string> = {}
  for (let index = 0; index < count; index++) {
    const nameLength = zip.readUInt16LE(offset + 28)
    const name = zip.subarray(offset + 46, offset + 46 + nameLength).toString()
    const local = zip.readUInt32LE(offset + 42)
    const size = zip.readUInt32LE(offset + 20)
    const start = local + 30 + zip.readUInt16LE(local + 26)
    entries[name] = inflateRawSync(zip.subarray(start, start + size)).toString('latin1')
    offset += 46 + nameLength + zip.readUInt16LE(offset + 30) + zip.readUInt16LE(offset + 32)
  }
  return entries
}
