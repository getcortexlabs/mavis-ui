import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { curveTablesFor, nativeCurveTables, sourceFiles } from '@rafaelaugusto/jolt/compiler'

const root = new URL('..', import.meta.url).pathname

describe('NativeScript curve tables', () => {
  it('samples the literal Tempo steps and leaves callbacks and gestures at runtime', async () => {
    const tables = await curveTablesFor([root + 'examples/catalog/shared/tempo-motion.ts'])
    expect(tables).toHaveLength(5)
    expect(tables).toEqual([
      ...nativeCurveTables({
        animation: { y: [24, 0], opacity: [0.5, 1] },
        options: { duration: 600 },
      }),
      ...nativeCurveTables({ animation: { rotate: [0, 4, 0] }, options: { duration: 900 } }),
      ...nativeCurveTables({ animation: { x: [-30, 30, 0] }, options: { duration: 1800 } }),
      ...nativeCurveTables({ animation: { rotate: [0, 4, 0] }, options: { duration: 1400 } }),
    ])
  })

  it('registers the shared choreography in the NativeScript catalog', async () => {
    const tables = await curveTablesFor(
      sourceFiles(
        ['examples/catalog/src', 'examples/catalog/shared', 'packages/nativescript/src'].map(
          (folder) => root + folder,
        ),
      ),
    )
    const config = readFileSync(root + 'examples/catalog/webpack.config.js', 'utf8')
    expect(config).toContain('.use(JoltWebpackPlugin,')
    expect(config).toContain("platform: 'nativescript'")
    expect(config).toMatch(/include:\s*\[[^\]]*'shared'/)
    expect(tables).toEqual(
      expect.arrayContaining(
        await curveTablesFor([root + 'examples/catalog/shared/tempo-motion.ts']),
      ),
    )
  })
})
