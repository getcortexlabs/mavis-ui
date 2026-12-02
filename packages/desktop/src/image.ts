import type { NativeNode } from './node.js'

const runtime = globalThis as any

/** The size a picture takes for a width: its own proportions, until it has loaded none. */
export function measureImage(node: NativeNode, available: number) {
  const natural: { width: number; height: number } | undefined = node.state?.natural
  if (!natural || !natural.width)
    return { width: Number.isFinite(available) ? available : 0, height: 0 }
  if (!Number.isFinite(available)) return { ...natural }
  return { width: available, height: Math.round((available * natural.height) / natural.width) }
}

const remote = /^(https?:|data:)/i
const pending = new Map<string, Promise<string>>()

function hash(value: string) {
  let result = 5381
  for (let index = 0; index < value.length; index++)
    result = ((result << 5) + result + value.charCodeAt(index)) >>> 0
  return `${result.toString(36)}-${value.length.toString(36)}`
}

/**
 * A path on this computer for a picture: a local file as it is, a remote or `data:` one fetched
 * once into the temporary folder. The download never runs on the thread that draws.
 */
export function localImage(source: string): Promise<string> {
  if (source.startsWith('file:'))
    return Promise.resolve(decodeURIComponent(new URL(source).pathname))
  if (!remote.test(source)) return Promise.resolve(source)
  let known = pending.get(source)
  if (!known) {
    known = download(source)
    pending.set(source, known)
    known.catch(() => pending.delete(source))
  }
  return known
}

async function download(source: string) {
  const builtin = runtime.process?.getBuiltinModule
  if (!builtin) throw new Error('Remote images need the Node runtime of the desktop host.')
  const fs = builtin('node:fs/promises')
  const path = builtin('node:path')
  const folder = path.join(builtin('node:os').tmpdir(), 'mavis-images')
  const extension = /\.(png|jpe?g|gif|webp|bmp|tiff?|heic|svg)(?=$|[?#])/i.exec(source)?.[0] ?? ''
  const file = path.join(folder, hash(source) + extension.toLowerCase())
  try {
    await fs.access(file)
    return file
  } catch {
    // Not fetched yet.
  }
  const response = await fetch(source)
  if (!response.ok) throw new Error(`Could not load ${source.slice(0, 80)}: ${response.status}`)
  await fs.mkdir(folder, { recursive: true })
  const partial = `${file}.${runtime.process.pid}.part`
  await fs.writeFile(partial, new Uint8Array(await response.arrayBuffer()))
  await fs.rename(partial, file)
  return file
}
