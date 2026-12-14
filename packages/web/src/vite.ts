import { componentNames, icons, type IconName } from '@getcortexlabs/mavis-core'
import { MagicString, babelParse } from 'vue/compiler-sfc'

// The Vue compiler already knows whether a local binding, directive or custom element wins.
// Only replace its unresolved, literal component lookups. Dynamic names stay with the app.
const components = new Map<string, string>()
for (const name of componentNames) {
  components.set(name, name)
  components.set(
    name
      .replace(/([A-Z])/g, '-$1')
      .slice(1)
      .toLowerCase(),
    name,
  )
}

/** Opt-in template imports for Vue's client and SSR render functions. */
export function mavisWeb(options: { iconNames?: readonly IconName[] } = {}) {
  // Limit the internal font lookup only on explicit opt-in. Importing the public catalog
  // still exposes every name. Keep the original code points even for a one-icon subset.
  const subset: Record<string, number> = Object.create(null)
  for (const name of options.iconNames ?? []) {
    if (!Object.prototype.hasOwnProperty.call(icons, name))
      throw new RangeError('Unknown Mavis icon: ' + name)
    subset[name] = icons[name]
  }
  return {
    name: 'mavis:components',
    enforce: 'post' as const,
    // Resolve from the renderer, so a workspace with multiple Jolt versions cannot
    // bind a gesture to a different runtime. RC.28 keeps the synchronous fallback.
    resolveId: {
      order: 'pre' as const,
      async handler(
        this: {
          resolve(
            source: string,
            importer: string,
            options: { skipSelf: boolean },
          ): Promise<{ id: string } | null>
        },
        source: string,
        importer?: string,
      ) {
        if (
          source !== './swipe-driver.js' ||
          !importer
            ?.replaceAll('\\', '/')
            .endsWith('/@getcortexlabs/mavis-web/dist/features/swipe.js')
        )
          return null
        try {
          return (
            (await this.resolve('@rafaelaugusto/jolt/web/value-drag', importer, { skipSelf: true }))
              ?.id ?? null
          )
        } catch {
          return null
        }
      },
    },
    transform(code: string, id: string) {
      const [path, query] = id.split('?')
      if (options.iconNames && path?.endsWith('/@getcortexlabs/mavis-core/dist/icon.js')) {
        // Only the packed renderer lookup. The public icons.js and external SSR dependencies
        // remain untouched. An unfamiliar core version safely retains the complete lookup.
        const source = /import\s*\{\s*iconCodes\s*\}\s*from\s*['"]\.\/icons\.js['"];?/.exec(code)
        if (!source) return null
        const result = new MagicString(code)
        result.overwrite(
          source.index,
          source.index + source[0].length,
          'const mavisSubset = Object.assign(Object.create(null), ' +
            JSON.stringify(subset) +
            '); function iconCodes(){ return mavisSubset }',
        )
        return {
          code: result.toString(),
          map: result.generateMap({ hires: true, source: id, includeContent: true }),
        }
      }
      if (
        !path?.endsWith('.vue') ||
        path.includes('/node_modules/') ||
        (query && new URLSearchParams(query).get('type') !== 'template') ||
        !code.includes('resolveComponent') ||
        !code.includes('_component_')
      )
        return null
      const ast = babelParse(code, { sourceType: 'module', plugins: ['typescript', 'jsx'] })
      const resolvers = new Set<string>()
      for (const node of ast.program.body) {
        if (node.type !== 'ImportDeclaration' || node.source.value !== 'vue') continue
        for (const specifier of node.specifiers) {
          if (
            specifier.type === 'ImportSpecifier' &&
            specifier.imported.type === 'Identifier' &&
            specifier.imported.name === 'resolveComponent'
          )
            resolvers.add(specifier.local.name)
        }
      }
      if (!resolvers.size) return null
      const imports = new Map<string, string>()
      const result = new MagicString(code)
      // Vue uses a top-level render declaration in dev and an inline render closure in production.
      const visit = (value: unknown) => {
        if (!value || typeof value !== 'object') return
        const node = value as (typeof ast.program.body)[number]
        if (node.type === 'VariableDeclaration') {
          for (const declaration of node.declarations) {
            const call = declaration.init
            if (
              declaration.id.type !== 'Identifier' ||
              !declaration.id.name.startsWith('_component_') ||
              call?.type !== 'CallExpression' ||
              call.callee.type !== 'Identifier' ||
              !resolvers.has(call.callee.name) ||
              call.arguments.length !== 1 ||
              call.arguments[0]?.type !== 'StringLiteral'
            )
              continue
            const name = components.get(call.arguments[0].value)
            if (!name) continue
            let alias = imports.get(name)
            if (!alias) {
              alias = '__mavis_' + name
              while (code.includes(alias)) alias += '_'
              imports.set(name, alias)
            }
            result.overwrite(call.start!, call.end!, alias)
          }
        }
        for (const [key, child] of Object.entries(value))
          if (key !== 'loc' && key !== 'extra') visit(child)
      }
      visit(ast.program.body)
      if (!imports.size) return null
      const names = [...imports].map(([name, alias]) => name + ' as ' + alias)
      result.prepend('import { ' + names.join(', ') + " } from '@getcortexlabs/mavis-web'\n")
      return {
        code: result.toString(),
        map: result.generateMap({ hires: true, source: id, includeContent: true }),
      }
    },
  }
}
