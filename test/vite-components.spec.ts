import { it, expect } from 'vitest'
import { compileTemplate } from 'vue/compiler-sfc'
import { mavisWeb } from '../packages/web/src/vite.js'

for (const ssr of [false, true]) {
  it(
    'imports only statically resolved Mavis tags in ' + (ssr ? 'SSR' : 'browser') + ' templates',
    () => {
      const { code, errors } = compileTemplate({
        source:
          '<m-button text="Hello"/><MCard/><MButton/><MAvatarGroup/><Other/><component :is="active"/>',
        filename: 'Page.vue',
        id: 'test',
        ssr,
        ssrCssVars: [],
      })
      expect(errors).toEqual([])
      const transformed = mavisWeb().transform(code, '/pages/Page.vue?vue&type=template')!
      const statement = transformed.code.split('\n')[0]!
      expect(statement.match(/MButton as/g)).toHaveLength(1)
      expect(statement).toContain('MCard as')
      expect(statement).toContain('MAvatarGroup as')
      expect(statement).not.toContain('Other')
      expect(transformed.code).toContain('resolveComponent("Other")')
      expect(transformed.code).toContain('resolveDynamicComponent')
      expect(transformed.code).not.toContain('resolveComponent("m-button")')
      expect(transformed.map.sourcesContent).toEqual([code])
    },
  )
}
it('preserves local bindings, self references, custom resolvers and third-party templates', () => {
  const plugin = mavisWeb()
  const code = `import {resolveComponent as _resolveComponent} from 'vue'
 const _component_MButton = _resolveComponent("MButton",true)
 const _component_MBox = resolveComponent("MBox")
 const user = _resolveComponent("MColumn")`
  expect(plugin.transform(code, 'Card.vue')).toBeNull()
  const eligible = code.replace('"MButton",true', '"MButton"')
  expect(plugin.transform(eligible, '/node_modules/pkg/Card.vue')).toBeNull()
  expect(plugin.transform(eligible, 'Card.vue?vue&type=style')).toBeNull()
  expect(plugin.transform(eligible, 'card.ts')).toBeNull()
})

it('only narrows the packed font lookup on request, preserving the original code points', async () => {
  const { icons } = await import('@getcortexlabs/mavis-core')
  const code =
    "import { iconCodes } from './icons.js';\nexport function glyph(name) { return iconCodes()[name] }"
  const file = '/app/node_modules/@getcortexlabs/mavis-core/dist/icon.js'
  expect(mavisWeb().transform(code, file)).toBeNull()
  const plugin = mavisWeb({ iconNames: ['sun', 'sun', 'arrow-right'] })
  expect(plugin.transform(code, file.replace('icon.js', 'icons.js'))).toBeNull()
  expect(plugin.transform(code, '/app/src/icon.js')).toBeNull()
  expect(plugin.transform('export const future = 1', file)).toBeNull()
  const result = plugin.transform(code, file)!
  expect(result.code).toContain(
    JSON.stringify({ sun: icons.sun, 'arrow-right': icons['arrow-right'] }),
  )
  expect(result.code).not.toContain('from')
  expect(result.map.sourcesContent).toEqual([code])
  expect(() => mavisWeb({ iconNames: ['not-an-icon' as never] })).toThrow(RangeError)
})
