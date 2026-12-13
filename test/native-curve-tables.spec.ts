import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { curveTablesFor, sourceFiles } from '@rafaelaugusto/jolt/compiler'

const root = new URL('..', import.meta.url).pathname

describe('NativeScript curve tables', () => {
  it('registers the Jolt webpack plugin only when the native catalog has static motion', async () => {
    const tables = await curveTablesFor(
      sourceFiles(
        ['examples/catalog/src', 'examples/catalog/shared', 'packages/nativescript/src'].map(
          (folder) => root + folder,
        ),
      ),
    )
    const config = readFileSync(root + 'examples/catalog/webpack.config.js', 'utf8')
    expect(config.includes('JoltWebpackPlugin')).toBe(tables.length > 0)
  })
})
