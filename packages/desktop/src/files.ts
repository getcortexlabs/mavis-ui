import type { FileHandle, FilePickerAdapter, SelectedFile } from '@getcortexlabs/mavis-core'
import type { DesktopHost } from './host.js'

/** A file on this computer. The application reads it by its path. */
export interface DesktopFile {
  readonly path: string
  readonly name: string
  readonly size?: number
  readonly type?: string
}

const handles = new WeakMap<FileHandle, DesktopFile>()
const types: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  bmp: 'image/bmp',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  heic: 'image/heic',
  svg: 'image/svg+xml',
  pdf: 'application/pdf',
  json: 'application/json',
  zip: 'application/zip',
  txt: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
  html: 'text/html',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
}

/** The application may read the file while the selection owns its resource. */
export function getDesktopFile(handle: FileHandle): DesktopFile {
  const file = handles.get(handle)
  if (!file) throw new Error('This desktop file handle is unavailable or has been released')
  return file
}

async function resource(path: string): Promise<SelectedFile> {
  const name = path.split(/[\\/]/).pop() ?? path
  const type = types[/\.([^.]+)$/.exec(name)?.[1]?.toLowerCase() ?? '']
  let size: number | undefined
  try {
    const fs = (globalThis as any).process?.getBuiltinModule?.('node:fs/promises')
    size = fs ? Number((await fs.stat(path)).size) : undefined
  } catch {
    size = undefined
  }
  const handle = Object.freeze({}) as FileHandle
  handles.set(handle, { path, name, size, type })
  let released = false
  return {
    name,
    size,
    type,
    handle,
    async preview() {
      return released || !type?.startsWith('image/') ? undefined : path
    },
    release() {
      released = true
      handles.delete(handle)
    },
  }
}

/** Files that already arrived, by a drop for instance. The selection validates and owns them. */
export function createDesktopFileSource(paths: readonly string[]): FilePickerAdapter {
  return {
    pick: async (_request, cancellation) =>
      cancellation.cancelled ? null : Promise.all(paths.map(resource)),
  }
}

/** The dialog of the system for choosing files. */
export function createDesktopFilePicker(host: DesktopHost): FilePickerAdapter {
  return {
    async pick(request, cancellation) {
      if (cancellation.cancelled) return null
      const paths = await host.backend.chooseFiles(request)
      if (!paths || cancellation.cancelled) return null
      return Promise.all(paths.map(resource))
    },
  }
}
