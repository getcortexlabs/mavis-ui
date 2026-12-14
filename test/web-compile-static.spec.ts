import { readFileSync } from 'node:fs'
import { compileModule } from '@rafaelaugusto/jolt/compiler'
import { expect, it } from 'vitest'

const compile = (file: string) => compileModule(readFileSync(file, 'utf8'), file)

it('compiles the preset sequence and both literal scroll ranges in a Web consumer', async () => {
  const result = await compile('test/fixtures/compiled-motion.ts')
  expect(result?.warnings).toEqual([])
  expect(result?.compiled).toBe(4)
  expect(result?.code).toContain('@rafaelaugusto/jolt/web/compiled')
})

it('leaves region steps and surface links supplied by the application on their owner', async () => {
  for (const file of ['packages/web/src/motion-region.ts', 'packages/web/src/features/scroll.ts']) {
    const result = await compile(file)
    expect(result?.compiled ?? 0, file).toBe(0)
  }
})
