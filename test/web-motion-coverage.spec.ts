import { readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import ts from 'typescript'
import { expect, it } from 'vitest'

const repo = process.cwd()
const web = join(repo, 'packages/web/src')
const core = join(repo, 'packages/core/src')
const sources = (directory: string): string[] =>
  readdirSync(directory).flatMap((name) => {
    const path = join(directory, name)
    if (statSync(path).isDirectory()) return sources(path)
    return path.endsWith('.ts') ? [path] : []
  })

/**
 * Follows what a bundler keeps from each Web module: the declarations it references and the
 * top-level effects of every module it enters. A surface or region method that needs a feature
 * must meet an install of that feature along the same path.
 */
function analyze() {
  const program = ts.createProgram(sources(web), {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    lib: ['lib.es2023.d.ts', 'lib.dom.d.ts'],
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    baseUrl: repo,
    paths: {
      '@getcortexlabs/mavis-core/experimental': ['packages/core/src/experimental.ts'],
      '@getcortexlabs/mavis-core/vue': ['packages/core/src/vue/index.ts'],
      '@getcortexlabs/mavis-core': ['packages/core/src/index.ts'],
    },
  })
  const checker = program.getTypeChecker()
  const owned = (file: ts.SourceFile) =>
    file.fileName.startsWith(web) || file.fileName.startsWith(core)

  const methods = new Map<string, string>()
  program.getSourceFile(join(web, 'motion-features.ts'))!.forEachChild(function visit(node) {
    if (
      ts.isVariableDeclaration(node) &&
      ['surfaceMethods', 'regionMethods'].includes(node.name.getText())
    ) {
      let table = node.initializer!
      while (!ts.isObjectLiteralExpression(table))
        table = (table as ts.SatisfiesExpression | ts.AsExpression).expression
      for (const property of table.properties)
        if (ts.isPropertyAssignment(property) && ts.isStringLiteral(property.initializer))
          methods.set(property.name.getText(), property.initializer.text)
    }
    node.forEachChild(visit)
  })
  // Renderer bridges that reach an adapter method without calling it on a surface.
  const bridges = new Map([['replaceMotionSymbol', 'symbolEffects']])

  const declarations = (node: ts.Node) => {
    let symbol = checker.getSymbolAtLocation(node)
    if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol)
    return symbol?.declarations ?? []
  }
  const container = (declaration: ts.Node) => {
    let node: ts.Node | undefined = declaration.parent
    while (node && !ts.isInterfaceDeclaration(node) && !ts.isTypeAliasDeclaration(node))
      node = node.parent
    return node?.name.text
  }
  // Methods applications call on surfaces, owners and regions; adapters are the renderer side.
  const publicMotion =
    /^(MotionSurface|MotionVisualSurface|MotionSurfaceEffects|MotionGlyphSurface|MotionRegion)$/
  const capability = (node: ts.PropertyAccessExpression) => {
    const feature = methods.get(node.name.text)
    if (!feature) return
    const receiver = checker.getTypeAtLocation(node.expression)
    if (/Adapter$/.test((receiver.aliasSymbol ?? receiver.symbol)?.name ?? '')) return
    const found = declarations(node.name)
    if (
      !found.some(
        (declaration) =>
          declaration.getSourceFile().fileName.startsWith(core) &&
          publicMotion.test(container(declaration) ?? ''),
      )
    )
      return
    if (feature === 'values' && node.name.text !== 'playbackProgress') return 'coreValues'
    if (feature === 'drag' && ts.isCallExpression(node.parent)) {
      const options = node.parent.arguments[0]
      if (
        options &&
        ts.isObjectLiteralExpression(options) &&
        options.properties.some(
          (prop) => ts.isPropertyAssignment(prop) && prop.name.getText() === 'value',
        )
      )
        return 'swipe'
    }
    return feature
  }
  const effectful = (statement: ts.Statement) => {
    if (ts.isExpressionStatement(statement)) return true
    if (!ts.isVariableStatement(statement)) return false
    let found = false
    statement.forEachChild(function visit(node) {
      if (found || ts.isFunctionLike(node)) return
      if (ts.isCallExpression(node) || ts.isNewExpression(node)) found = true
      else node.forEachChild(visit)
    })
    return found
  }
  const features = new Map<ts.Node, Set<string>>()
  const named = (expression: ts.Expression, into: Set<string>) => {
    const target = ts.isSpreadElement(expression) ? expression.expression : expression
    if (!ts.isIdentifier(target)) return
    for (const declaration of declarations(target)) {
      if (!ts.isVariableDeclaration(declaration) || !declaration.initializer) continue
      const value = declaration.initializer
      if (ts.isArrayLiteralExpression(value))
        for (const element of value.elements) named(element, into)
      if (!ts.isObjectLiteralExpression(value)) continue
      for (const property of value.properties) {
        if (!ts.isPropertyAssignment(property)) continue
        const key = property.name.getText()
        if (key === 'name' && ts.isStringLiteral(property.initializer))
          into.add(property.initializer.text)
        if (key === 'requires' && ts.isArrayLiteralExpression(property.initializer))
          for (const element of property.initializer.elements) named(element, into)
      }
    }
  }

  return (entry: string) => {
    const statements = new Set<ts.Node>()
    const modules = new Set<ts.SourceFile>()
    const queue: ts.Node[] = []
    const required = new Map<string, string>()
    const installed = new Set<string>()
    const add = (statement: ts.Node) => {
      if (statements.has(statement)) return
      statements.add(statement)
      queue.push(statement)
    }
    const enter = (file: ts.SourceFile) => {
      if (modules.has(file) || !owned(file)) return
      modules.add(file)
      for (const statement of file.statements) if (effectful(statement)) add(statement)
    }
    const where = (node: ts.Node) => {
      const file = node.getSourceFile()
      return `${relative(repo, file.fileName)}:${file.getLineAndCharacterOfPosition(node.getStart()).line + 1}`
    }
    const source = program.getSourceFile(entry)!
    enter(source)
    for (const statement of source.statements) add(statement)
    while (queue.length) {
      queue.pop()!.forEachChild(function visit(node) {
        if (
          ts.isImportDeclaration(node) ||
          ts.isTypeNode(node) ||
          ts.isInterfaceDeclaration(node) ||
          ts.isTypeAliasDeclaration(node)
        )
          return
        if (ts.isPropertyAccessExpression(node)) {
          const feature = capability(node)
          if (feature && !required.has(feature)) required.set(feature, where(node))
        }
        if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
          const bridge = bridges.get(node.expression.text)
          if (bridge && !required.has(bridge)) required.set(bridge, where(node))
          if (node.expression.text === 'installMotionFeatures' && node.arguments[0]) {
            const list = node.arguments[0]
            let cached = features.get(list)
            if (!cached) {
              cached = new Set()
              if (ts.isArrayLiteralExpression(list))
                for (const element of list.elements) named(element, cached)
              else named(list, cached)
              features.set(list, cached)
            }
            for (const name of cached) installed.add(name)
          }
        }
        if (ts.isIdentifier(node))
          for (const declaration of declarations(node)) {
            const file = declaration.getSourceFile()
            if (!owned(file) || ts.isSourceFile(declaration)) continue
            let top: ts.Node = declaration
            while (top.parent && !ts.isSourceFile(top.parent)) top = top.parent
            if (ts.isImportDeclaration(top)) continue
            enter(file)
            add(top)
          }
        node.forEachChild(visit)
      })
    }
    return { required, installed }
  }
}

it('installs every Web motion feature a component reaches', { timeout: 120_000 }, () => {
  const reach = analyze()
  const missing: string[] = []
  const reached = new Set<string>()
  for (const path of sources(web)) {
    if (path.includes('/features/')) continue
    const { required, installed } = reach(path)
    for (const [feature, site] of required) {
      reached.add(feature)
      if (feature === 'coreValues' && installed.has('values')) continue
      if (feature === 'swipe' && installed.has('drag')) continue
      if (!installed.has(feature))
        missing.push(`${relative(web, path)} needs "${feature}" (${site})`)
    }
  }
  expect(missing).toEqual([])
  // The analysis must keep seeing the component paths it guards.
  expect([...reached]).toEqual(
    expect.arrayContaining([
      'loading',
      'layout',
      'text',
      'drag',
      'coreValues',
      'swipe',
      'symbolEffects',
    ]),
  )
})
