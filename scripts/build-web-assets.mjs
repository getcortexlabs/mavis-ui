// Package-only output. Keep SVG paths and the Lucide license on the same pinned source as the font.
import postcss from 'postcss'
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
const require = createRequire(import.meta.url)
const root = resolve(import.meta.dirname, '../packages/web')
const emit = (path, content) => writeFileSync(resolve(root, 'dist', path), content)
const nodes = require('lucide-static/icon-nodes.json')
const font = require('lucide-static/font/info.json')
const script = [
  `import { h } from 'vue'
const glyph = paths => props => h('svg', {
  xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', width: 24, height: 24, ...props,
}, paths.map(([tag, attrs]) => h(tag, attrs)))`,
]
const declarations = ["import type { FunctionalComponent, SVGAttributes } from 'vue'"]
const seen = new Set()
for (const name of Object.keys(nodes).sort()) {
  if (!font[name]) continue
  const symbol =
    'Icon' +
    name
      .split('-')
      .map((part) => part[0].toUpperCase() + part.slice(1))
      .join('')
  if (seen.has(symbol)) throw Error('Duplicate icon export ' + symbol)
  seen.add(symbol)
  script.push(
    'export const ' + symbol + ' = /* @__PURE__ */ glyph(' + JSON.stringify(nodes[name]) + ')',
  )
  declarations.push('export declare const ' + symbol + ': FunctionalComponent<SVGAttributes>')
}
emit('icons-svg.js', script.join('\n') + '\n')
emit('icons-svg.d.ts', declarations.join('\n') + '\n')

// Keep the source order, shared selectors, container queries and accessibility overrides.
// These entries are for applications that explicitly control the components on the page.
// Unrestricted templates keep base.css and never lose styles if they add another component.
const stylesheet = postcss.parse(readFileSync(resolve(root, 'src/base.css'), 'utf8'))
const controls = ['button', 'card', 'input', 'badge', 'link', 'chip', 'pin']
const styles = {
  button: ['button'],
  card: ['card'],
  input: ['input'],
  sheet: ['button', 'sheet'],
  controls,
}
for (const [name, prefixes] of Object.entries(styles)) {
  const sheet = stylesheet.clone()
  const groups = ['screen', 'box', 'icon', 'sr-only', ...prefixes]
  const keep = new RegExp('\\.m-(?:' + groups.join('|') + ')(?:-|\\b)')
  sheet.walkRules((rule) => {
    if (!rule.selectors.some((selector) => keep.test(selector))) rule.remove()
  })
  sheet.walkComments((comment) => comment.remove())
  const declarations = new Set()
  sheet.walkDecls((decl) => {
    if (decl.prop.startsWith('--')) declarations.add(decl.prop)
  })
  sheet.walkAtRules((rule) => {
    if (rule.name === 'property' && !declarations.has(rule.params)) rule.remove()
    if (rule.nodes?.length === 0) rule.remove()
  })
  emit(name + '.css', sheet.toString())
}
