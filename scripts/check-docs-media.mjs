import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const references = new Map()
function scan(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'public') continue
    const path = join(directory, entry.name)
    if (entry.isDirectory()) scan(path)
    else if (entry.name.endsWith('.md')) {
      const source = readFileSync(path, 'utf8')
      for (const match of source.matchAll(
        /<(?:video|source)\b[^>]*?\bsrc=["'](\/media\/[^"'?#]+\.mp4)(?:[?#][^"']*)?["']/gi,
      ))
        references.set(match[1], path)
    }
  }
}
scan('docs')
if (!references.size) throw new Error('No documentation videos found.')
for (const [url, page] of references) {
  const file = resolve('docs/public', '.' + url)
  let result
  try {
    result = JSON.parse(
      execFileSync(
        'ffprobe',
        [
          '-v',
          'error',
          '-select_streams',
          'v:0',
          '-show_entries',
          'stream=width,height:format=duration',
          '-of',
          'json',
          file,
        ],
        { encoding: 'utf8' },
      ),
    )
  } catch (cause) {
    throw new Error(
      `Could not inspect ${url}, embedded in ${page}. Install ffprobe to check MP4 files.`,
      { cause },
    )
  }
  const [video] = result.streams
  if (!(video?.width > 0 && video.height > 0 && Number(result.format.duration) > 0))
    throw new Error(`Missing video stream or duration in ${url}, embedded in ${page}.`)
}
console.log(`Verified ${references.size} embedded documentation videos.`)
