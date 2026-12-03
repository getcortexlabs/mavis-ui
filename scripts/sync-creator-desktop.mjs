// Writes the desktop contract the creator reads from @getcortexlabs/mavis-desktop, so adoption
// diagnostics and the capability report describe the components that are actually published.
// A unit test compares the two.
//
//   npm run build && node scripts/sync-creator-desktop.mjs
import { writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(import.meta.dirname, '..')

/** The contract plus every name a shared file may import from the desktop package. */
export function creatorDesktop(contract, exported) {
  return {
    commonAttributes: [...contract.commonAttributes],
    gridItemAttributes: [...contract.gridItemAttributes],
    desktopComponents: contract.desktopComponents,
    desktopExports: Object.keys(exported).sort(),
  }
}

export async function readDesktop() {
  const load = (file) => import(pathToFileURL(join(root, 'packages/desktop/dist', file)).href)
  return creatorDesktop(await load('contract.js'), await load('index.js'))
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const contract = await readDesktop()
  const { format, resolveConfig } = await import('prettier')
  const filepath = join(root, 'packages/create-mavis/src/desktop-contract.mjs')
  const source = `// Generated from @getcortexlabs/mavis-desktop by scripts/sync-creator-desktop.mjs.\n// Do not edit: change packages/desktop/src/contract.ts and run the script.\n${Object.entries(
    contract,
  )
    .map(([name, value]) => `export const ${name} = ${JSON.stringify(value, null, 2)}\n`)
    .join('')}`
  writeFileSync(filepath, await format(source, { ...(await resolveConfig(filepath)), filepath }))
}
