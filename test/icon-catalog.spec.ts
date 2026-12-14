import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { icons, iconGlyph, iconFontVersion, type IconName } from '../packages/core/src/index.js'

it('keeps every canonical Lucide code, including gaps and the public alphabetical order', () => {
  const root = dirname(createRequire(import.meta.url).resolve('lucide-static/package.json'))
  const read = (file: string) => JSON.parse(readFileSync(join(root, file), 'utf8'))
  const font = read('font/info.json')
  const keys = Object.keys(read('icon-nodes.json'))
    .filter((key) => font[key])
    .sort()
  expect(iconFontVersion).toBe(read('package.json').version)
  expect(Object.keys(icons)).toEqual(keys)
  for (const name of keys as IconName[]) {
    const code = parseInt(font[name].encodedCode.slice(1), 16)
    expect(icons[name]).toBe(code)
    expect(iconGlyph(name)).toBe(String.fromCodePoint(code))
  }
  for (const bad of ['not-a-glyph', '', 'constructor', 'toString', '__proto__'])
    expect(() => iconGlyph(bad as IconName)).toThrow(RangeError)
})
