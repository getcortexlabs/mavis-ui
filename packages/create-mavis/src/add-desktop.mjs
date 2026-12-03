import { lstat, mkdir, readFile, readdir, rename, rm, rmdir, writeFile } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve, sep, dirname, posix as paths } from 'node:path'
import ts from 'typescript'
import { parse } from '@vue/compiler-sfc'
import { desktopHostFiles } from './desktop.mjs'
import { copyTemplate } from './scaffold.mjs'
import { migrateConfig, targetNames, versions } from './capabilities.mjs'
import {
  commonAttributes,
  desktopComponents,
  desktopExports,
  gridItemAttributes,
} from './desktop-contract.mjs'
import { packageCommands, detectPackageManager } from './package-manager.mjs'
import { editJson } from './json-edit.mjs'
import { describeStyles, elementReplacement } from './replacements.mjs'
const json = (value) => JSON.stringify(value, null, 2) + '\n'
const posix = (path) => path.split(sep).join('/')
const tidy = (path) => paths.normalize(posix(path)).replace(/^\.\//, '').replace(/\/$/, '')
const absent = (error) => ['ENOENT', 'ENOTDIR', 'EISDIR'].includes(error.code)
// The order the host's bundler tries for an import without an extension.
const sourceExtensions = ['.ts', '.js', '.mjs', '.vue']
const conventionalRoots = ['shared', 'src/shared', 'app/shared']
const listed = 12
async function safe(root, name) {
  const path = resolve(root, name),
    rel = relative(root, path)
  if (!rel || isAbsolute(rel) || rel === '..' || rel.startsWith(`..${sep}`))
    throw new DesktopAdoptionError(
      'path',
      `Desktop source paths must stay inside the project: ${name}.`,
      {
        path: name,
      },
    )
  let current = root
  for (const part of rel.split(sep)) {
    current = join(current, part)
    let link = false
    try {
      link = (await lstat(current)).isSymbolicLink()
    } catch (error) {
      if (!absent(error)) throw error
    }
    if (link)
      throw new DesktopAdoptionError(
        'path',
        `Refusing the symlink ${posix(relative(root, current))}: desktop adoption reads and writes only files inside the project.`,
        { path: name },
      )
  }
  return path
}

/** A refusal the person can act on; `details` is what `--json` returns. */
export class DesktopAdoptionError extends Error {
  constructor(code, message, details = {}) {
    super(message)
    this.name = 'DesktopAdoptionError'
    this.code = code
    this.details = details
  }
}

const kindLabels = {
  property: (target) => `properties outside the ${target} contract`,
  component: () => 'Mavis components not implemented on desktop',
  element: () => 'HTML elements with no desktop control',
  import: () => '#mavis imports the desktop package does not have',
  style: () => '<style> blocks',
  modifier: () => 'directive modifiers',
  directive: () => 'dynamic bindings and other directives',
  slot: () => 'slots the desktop component does not have',
}
const kebab = (name) => name.replace(/[A-Z]/g, (c, i) => (i ? '-' : '') + c.toLowerCase())
const pascal = (tag) => tag.replace(/(?:^|-)([a-z])/g, (_match, letter) => letter.toUpperCase())

/** Value imports of a module, with the line (from 1, after `offset`) each one is on. */
function moduleImports(code, kind = ts.ScriptKind.TS, offset = 0) {
  const names = []
  const file = ts.createSourceFile('module.ts', code, ts.ScriptTarget.Latest, false, kind)
  const add = (literal) =>
    names.push({
      name: literal.text,
      line: offset + file.getLineAndCharacterOfPosition(literal.getStart(file)).line + 1,
    })
  const visit = (node) => {
    if (
      ts.isImportDeclaration(node)
        ? !node.importClause?.isTypeOnly
        : ts.isExportDeclaration(node) && !node.isTypeOnly
    ) {
      if (node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier))
        add(node.moduleSpecifier)
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments[0] &&
      ts.isStringLiteralLike(node.arguments[0])
    )
      add(node.arguments[0])
    ts.forEachChild(node, visit)
  }
  visit(file)
  return names
}

/** Value names imported from the shared facade, with the line each one is on. */
function facadeImports(code, kind = ts.ScriptKind.TS) {
  const names = []
  const file = ts.createSourceFile('module.ts', code, ts.ScriptTarget.Latest, false, kind)
  for (const node of file.statements) {
    if (!ts.isImportDeclaration(node) || node.importClause?.isTypeOnly) continue
    if (!ts.isStringLiteral(node.moduleSpecifier) || node.moduleSpecifier.text !== '#mavis')
      continue
    const bindings = node.importClause?.namedBindings
    if (!bindings || !ts.isNamedImports(bindings)) continue
    for (const element of bindings.elements)
      if (!element.isTypeOnly)
        names.push({
          name: (element.propertyName ?? element.name).text,
          line: file.getLineAndCharacterOfPosition(element.getStart(file)).line,
        })
  }
  return names
}

function inspect(file, source, target) {
  const findings = [],
    notes = [],
    imports = []
  const report = (line, kind, name, message, component = null, property = null) =>
    findings.push({ file, line, kind, name, component, property, message })
  // Accepted and ignored on desktop: worth knowing, never a reason to refuse the host.
  const note = (line, kind, name, message) => notes.push({ file, line, kind, name, message })
  const facade = (code, kind, offset = 0) => {
    for (const { name, line } of facadeImports(code, kind)) {
      if (desktopExports.includes(name)) continue
      const component = /^M[A-Z]/.test(name) ? name : null
      report(
        offset + line + 1,
        'import',
        name,
        component
          ? `${name} is not implemented on desktop.`
          : `${name} is not exported by the desktop package.`,
        component,
      )
    }
  }
  if (!file.endsWith('.vue')) {
    facade(source, /sx$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
    return {
      findings,
      notes,
      imports: moduleImports(source, /sx$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS),
    }
  }
  const { descriptor, errors } = parse(source, { filename: file })
  if (errors.length) throw new Error(`${file}: ${errors[0].message}`)
  for (const block of [descriptor.script, descriptor.scriptSetup]) {
    if (!block) continue
    if (block.src) imports.push({ name: block.src, line: block.loc.start.line })
    const kind = /sx$/.test(block.lang ?? '') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
    imports.push(...moduleImports(block.content, kind, block.loc.start.line - 1))
    facade(block.content, kind, block.loc.start.line - 1)
  }
  for (const style of descriptor.styles)
    note(
      style.loc.start.line,
      'style',
      '<style>',
      ['This <style> block is not applied on desktop.', describeStyles(style.content)]
        .filter(Boolean)
        .join(' '),
    )
  const visit = (node) => {
    if (node.type === 1) {
      const key = Object.keys(desktopComponents).find(
        (name) => name === node.tag || kebab(name) === node.tag,
      )
      if (key) {
        const component = desktopComponents[key]
        const props = [
          'key',
          'ref',
          ...commonAttributes,
          ...gridItemAttributes,
          ...component.props,
          ...(component[target] ?? []),
        ]
        for (const child of node.children ?? []) {
          const slot =
            child.type === 1 && child.tag === 'template'
              ? child.props.find((prop) => prop.type === 7 && prop.name === 'slot')
              : undefined
          const name = slot?.arg?.isStatic ? slot.arg.content : slot && !slot.arg ? 'default' : null
          // `cell:<key>` names one column's cell: the component declares the `cell` slot.
          const declared = component.slots ?? []
          if (name && !declared.includes(name) && !declared.includes(name.split(':')[0]))
            report(
              child.loc.start.line,
              'slot',
              `${key}#${name}`,
              `${key} has no ${name} slot on desktop.`,
              key,
              name,
            )
        }
        for (const prop of node.props) {
          let name = prop.name
          const line = prop.loc.start.line
          if (prop.type === 7) {
            const written = prop.rawName ?? `v-${name}`
            if (prop.modifiers.length) {
              report(
                line,
                'modifier',
                written,
                `v-${name} modifiers need an explicit desktop implementation.`,
                key,
                written,
              )
              continue
            }
            if (['if', 'else', 'else-if', 'for', 'once', 'memo'].includes(name)) continue
            if (name === 'slot') continue
            if (name === 'model' && (!prop.arg || prop.arg.isStatic))
              name = prop.arg ? prop.arg.content : 'modelValue'
            else if (name === 'bind' && prop.arg?.isStatic) name = prop.arg.content
            else if (name === 'on' && prop.arg?.isStatic)
              name = 'on' + prop.arg.content[0].toUpperCase() + prop.arg.content.slice(1)
            else {
              report(
                line,
                'directive',
                written,
                `dynamic bindings or directive v-${name} need an explicit desktop implementation.`,
                key,
                written,
              )
              continue
            }
          }
          const camel = name.replace(/-([a-z])/g, (_match, letter) => letter.toUpperCase())
          if (/^(data|aria)-/.test(name)) continue
          if (camel === 'class') {
            note(line, 'class', `${key}.class`, 'class is ignored on desktop.')
            continue
          }
          if (camel === 'style') {
            const written =
              prop.type === 6 ? (prop.value?.content ?? '') : (prop.exp?.content ?? '')
            report(
              line,
              'property',
              `${key}.style`,
              ['Inline styles are not applied on desktop.', describeStyles(written)]
                .filter(Boolean)
                .join(' '),
              key,
              'style',
            )
            continue
          }
          if (component.refused?.[camel])
            report(
              line,
              'property',
              `${key}.${camel}`,
              `${key}.${camel} is not available on desktop. ${component.refused[camel]}`,
              key,
              camel,
            )
          else if (!props.includes(camel))
            report(
              line,
              'property',
              `${key}.${camel}`,
              `${key}.${camel} is outside the ${target} contract.`,
              key,
              camel,
            )
        }
      } else if (/^[Mm][-A-Z]/.test(node.tag))
        report(
          node.loc.start.line,
          'component',
          node.tag,
          `${node.tag} is not implemented on desktop.`,
          pascal(node.tag),
        )
      else if (node.tagType === 0 && !['template', 'slot'].includes(node.tag)) {
        const replacement = elementReplacement(node.tag)
        report(
          node.loc.start.line,
          'element',
          node.tag,
          `<${node.tag}> has no desktop control.${replacement ? ` Use ${replacement}.` : ''}`,
        )
      }
    }
    for (const child of node.children ?? []) visit(child)
  }
  if (descriptor.template?.ast) visit(descriptor.template.ast)
  return { findings, notes, imports }
}

/** What the desktop ignores in the files it checked, as lines for a person to read. */
export function formatNotes(notes) {
  if (!notes.length) return []
  const count = (kind) => notes.filter((item) => item.kind === kind).length
  const plural = (total, word) => `${total} ${word}${total === 1 ? '' : 's'}`
  const parts = [
    count('style') && plural(count('style'), '<style> block'),
    count('class') && plural(count('class'), 'class attribute'),
  ].filter(Boolean)
  return [
    `Ignored on desktop: ${parts.join(' and ')}. Colours, spacing and type come from the theme and from component properties.`,
    ...notes
      .filter((item) => item.kind === 'style')
      .map((item) => `  ${item.file}:${item.line} ${item.message}`),
  ]
}

/** Imports the check could not follow, as lines for a person to read. */
export function formatWarnings(warnings) {
  if (!warnings.length) return []
  return [
    `Not followed (${warnings.length === 1 ? 'one import' : `${warnings.length} imports`}); the host is written anyway:`,
    ...warnings.map((item) => `  ${item.file}:${item.line} ${item.message}`),
  ]
}

/** Counts by file and by kind, and one group per repeated finding with the lines it is on. */
export function summarizeFindings(findings) {
  const kinds = {},
    files = new Map(),
    groups = new Map()
  for (const item of findings) {
    kinds[item.kind] = (kinds[item.kind] ?? 0) + 1
    const file = files.get(item.file) ?? { file: item.file, total: 0, kinds: {} }
    file.total++
    file.kinds[item.kind] = (file.kinds[item.kind] ?? 0) + 1
    files.set(item.file, file)
    const id = [item.file, item.kind, item.name].join('\n')
    const group = groups.get(id) ?? {
      file: item.file,
      kind: item.kind,
      name: item.name,
      component: item.component,
      property: item.property,
      count: 0,
      lines: [],
    }
    group.count++
    group.lines.push(item.line)
    groups.set(id, group)
  }
  return { total: findings.length, kinds, files: [...files.values()], groups: [...groups.values()] }
}

export function formatFindings(findings, target) {
  const summary = summarizeFindings(findings)
  const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`
  const byCount = (counts) => Object.entries(counts).sort((a, b) => b[1] - a[1])
  const width = String(summary.total).length
  const lines = [
    `Desktop adoption cannot reuse these sources yet: ${plural(summary.total, 'finding')} in ${plural(summary.files.length, 'file')}.`,
    '',
    ...byCount(summary.kinds).map(
      ([kind, count]) => `  ${String(count).padStart(width)}  ${kindLabels[kind](target)}`,
    ),
  ]
  for (const file of summary.files) {
    lines.push('', `${file.file} (${file.total})`)
    for (const [kind, count] of byCount(file.kinds)) {
      lines.push(`  ${kindLabels[kind](target)} (${count})`)
      for (const group of summary.groups
        .filter((group) => group.file === file.file && group.kind === kind)
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)))
        lines.push(
          `    ${group.name}: line${group.count === 1 ? '' : 's'} ${group.lines.join(', ')}${
            kind === 'property' && desktopComponents[group.component]?.refused?.[group.property]
              ? `. ${desktopComponents[group.component].refused[group.property]}`
              : kind === 'element' && elementReplacement(group.name)
                ? `. Use ${elementReplacement(group.name)}.`
                : ''
          }`,
        )
    }
  }
  return lines.join('\n')
}

export async function planDesktop(options, cwd = process.cwd()) {
  const root = resolve(cwd),
    original = new Map(),
    files = new Map(),
    diagnostics = []
  const target = options.target
  if (!['macos', 'windows'].includes(target))
    throw new Error('Choose --add-macos or --add-windows.')
  const read = async (name) => {
    let value
    try {
      value = await readFile(await safe(root, name), 'utf8')
    } catch (error) {
      if (!absent(error)) throw error
    }
    original.set(name, value)
    return value
  }
  const manifest = await read('package.json')
  if (manifest === undefined)
    throw new DesktopAdoptionError(
      'project',
      `No package.json was found in ${root}. Run this inside the existing Mavis Vue project.`,
      { lookedFor: [join(root, 'package.json')] },
    )
  const pkg = JSON.parse(manifest)
  const raw = await read('mavis.config.json')
  const recorded = raw ? JSON.parse(raw) : undefined
  let prior = {}
  try {
    if (recorded) prior = migrateConfig(recorded)
  } catch (error) {
    throw new DesktopAdoptionError('project', error.message)
  }
  if (prior.mode === 'portable' || prior.apps?.macos?.toolkit === 'swiftui')
    throw new DesktopAdoptionError(
      'project',
      'This project uses the SwiftUI compiler. Use its pinned creator or the archive/swiftui branch.',
    )
  const manager =
    options.packageManager ??
    prior.packageManager ??
    pkg.packageManager?.split('@')[0] ??
    detectPackageManager()
  const commands = packageCommands(manager)
  const destination = `apps/${target}`
  const run = {
    install: commands.installAt(destination),
    start: commands.run(target),
    build: commands.run(`build:${target}`),
    package: commands.run(`package:${target}`),
  }
  const marker = `${destination}/mavis.host.json`
  const previous = await read(marker)
  if (previous) {
    const state = JSON.parse(previous)
    if (
      state.kind !== 'nativescript-desktop' ||
      state.target !== target ||
      (options.entry && state.entry !== tidy(options.entry))
    )
      throw new DesktopAdoptionError(
        'destination',
        `${destination} already belongs to another host configuration.`,
        { entry: state.entry ?? null },
      )
    return {
      root,
      original,
      files,
      destination,
      target,
      entry: state.entry,
      manager,
      commands: run,
      diagnostics,
      findings: [],
      warnings: [],
      checked: [],
      starter: null,
      alreadyAdded: true,
    }
  }
  try {
    await lstat(await safe(root, destination))
    throw new DesktopAdoptionError(
      'destination',
      `${destination} already exists; no files were changed.`,
    )
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  const manifests = [pkg]
  for (const name of [
    'apps/web/package.json',
    'apps/mobile/package.json',
    'apps/macos/package.json',
    'apps/windows/package.json',
  ]) {
    const value = await read(name)
    if (value) manifests.push(JSON.parse(value))
  }
  const dependencies = manifests.map((pkg) => ({ ...pkg.devDependencies, ...pkg.dependencies }))
  if (
    !dependencies.some(
      (dep) =>
        dep['@getcortexlabs/mavis-web'] ||
        dep['@getcortexlabs/mavis'] ||
        dep['@getcortexlabs/mavis-core'],
    )
  )
    throw new DesktopAdoptionError(
      'project',
      'Desktop adoption needs an existing Mavis Vue project.',
    )
  for (const dep of dependencies)
    for (const name of [
      '@getcortexlabs/mavis-core',
      '@getcortexlabs/mavis-web',
      '@getcortexlabs/mavis',
    ])
      if (
        dep[name] &&
        ![versions.mavis, `^${versions.mavis}`, `~${versions.mavis}`].includes(dep[name])
      )
        throw new DesktopAdoptionError(
          'project',
          `Align ${name} with this creator (${versions.mavis}) before adding desktop.`,
        )
  // The host installs its own Vue, router and Jolt, at the versions the project already uses.
  const pins = {},
    kept = [],
    added = []
  for (const [key, name] of [
    ['vue', 'vue'],
    ['router', 'vue-router'],
    ['jolt', '@rafaelaugusto/jolt'],
  ]) {
    const spec = dependencies
      .map((dep) => dep[name])
      .find((value) => typeof value === 'string' && /^[~^]?\d+\.\d+\.\d+/.test(value))
    if (spec) {
      pins[key] = spec
      kept.push(`${name} ${spec}`)
    } else added.push(`${name} ${versions[key]}`)
  }
  const folder = async (name) => {
    try {
      return (await lstat(await safe(root, name))).isDirectory()
    } catch (error) {
      if (!absent(error)) throw error
      return false
    }
  }
  const found = []
  for (const candidate of conventionalRoots) if (await folder(candidate)) found.push(candidate)
  const roots = (options.roots ?? prior.portability?.roots)?.map(tidy) ?? found
  if (!roots.length)
    throw new DesktopAdoptionError(
      'shared-root',
      `No shared root was found: looked for ${conventionalRoots.join(', ')} in ${root}.\nName the folder that holds the shared Vue screens with --shared-root.`,
      { lookedFor: conventionalRoots.map((name) => join(root, name)), available: [] },
    )
  if (roots.length !== 1)
    throw new DesktopAdoptionError(
      'shared-root',
      `Choose one --shared-root for the desktop entry and its shared imports. ${options.roots ? 'Given' : 'Found'}: ${roots.join(', ')}.`,
      { lookedFor: roots.map((name) => join(root, name)), available: roots },
    )
  const sourceRoot = roots[0]
  if (!(await folder(sourceRoot)))
    throw new DesktopAdoptionError(
      'shared-root',
      `The shared root ${sourceRoot} was not found: looked for ${join(root, sourceRoot)}.\n${found.length ? `Shared folders in this project: ${found.join(', ')}.` : `This project has no ${conventionalRoots.join(', ')} folder.`}\nPass an existing folder with --shared-root.`,
      { sharedRoot: sourceRoot, lookedFor: [join(root, sourceRoot)], available: found },
    )
  const vueFiles = async () => {
    const names = []
    const walk = async (name) => {
      const items = await readdir(await safe(root, name), { withFileTypes: true })
      for (const item of items.sort((a, b) => a.name.localeCompare(b.name))) {
        if (item.isDirectory()) {
          if (!['node_modules', '.git', 'dist'].includes(item.name))
            await walk(`${name}/${item.name}`)
        } else if (item.isFile() && item.name.endsWith('.vue')) names.push(`${name}/${item.name}`)
      }
    }
    await walk(sourceRoot)
    return names
  }
  const describe = (names) =>
    names.length
      ? `Vue files under ${sourceRoot}: ${names.slice(0, listed).join(', ')}${names.length > listed ? ` and ${names.length - listed} more` : ''}.`
      : `There are no Vue files under ${sourceRoot}.`
  const exists = async (name) => (await read(name)) !== undefined
  const starterEntry = async () => {
    for (const candidate of [`${sourceRoot}/Welcome.vue`, `${sourceRoot}/desktop/Welcome.vue`])
      if (!(await exists(candidate))) return candidate
  }
  const entry = options.entry
    ? tidy(options.entry)
    : options.starter
      ? await starterEntry()
      : `${sourceRoot}/${prior.example === 'directory' ? 'Directory' : 'Welcome'}.vue`
  if (!entry)
    throw new DesktopAdoptionError(
      'starter',
      `${sourceRoot}/Welcome.vue and ${sourceRoot}/desktop/Welcome.vue already exist. Name a new file for the starter with --entry.`,
      { sharedRoot: sourceRoot },
    )
  if (!entry.endsWith('.vue')) {
    const available = await vueFiles()
    throw new DesktopAdoptionError(
      'entry',
      `--entry must name a Vue component (.vue); got ${entry}.\n${describe(available)}`,
      { sharedRoot: sourceRoot, entry, available },
    )
  }
  const entryRelative = posix(relative(resolve(root, sourceRoot), resolve(root, entry)))
  if (!entryRelative || entryRelative.startsWith('..') || isAbsolute(entryRelative))
    throw new DesktopAdoptionError(
      'entry',
      `--entry must be inside --shared-root: ${entry} is not under ${sourceRoot}.`,
      { sharedRoot: sourceRoot, entry },
    )
  const name = String(prior.name ?? pkg.name ?? 'mavis-app')
    .replace(/^@[^/]+\//, '')
    .replace(/[^a-z0-9-]/g, '-')
    .slice(0, 64)
  const present = await exists(entry)
  const starter = new Map()
  const answers = (code) =>
    ['projectServiceKey', 'useProjectService'].every((exported) =>
      new RegExp(`export\\s+(?:const|function)\\s+${exported}\\b`).test(code),
    )
  // The module the starter screen imports its service from; beside it unless one is shared.
  let services = ''
  if (options.starter) {
    if (present)
      throw new DesktopAdoptionError(
        'starter',
        `${entry} already exists, and --starter never overwrites a file. Drop --starter to use it as the entry, or name a new file with --entry.`,
        { sharedRoot: sourceRoot, entry },
      )
    const template = new Map()
    await copyTemplate(template, 'desktop/welcome', '', { NAME: name })
    starter.set(entry, template.get('Welcome.vue'))
    const beside = paths.dirname(entry)
    services = `${beside}/services.ts`
    const local = await read(services)
    if (local === undefined) {
      let siblings = []
      try {
        siblings = await readdir(await safe(root, beside))
      } catch (error) {
        if (!absent(error)) throw error
      }
      const taken = siblings.find((item) => item.replace(/\.[^.]+$/, '') === 'services')
      if (taken)
        throw new DesktopAdoptionError(
          'starter',
          `${beside}/${taken} already answers the starter's ./services import. Name a file in another folder with --entry.`,
          { sharedRoot: sourceRoot, entry },
        )
      // A services.ts higher in the shared root that already exports the names is reused.
      let shared
      for (let folder = beside; folder !== sourceRoot && !shared;) {
        folder = paths.dirname(folder)
        const code = await read(`${folder}/services.ts`)
        if (code !== undefined && answers(code)) shared = `${folder}/services.ts`
      }
      if (shared) {
        services = shared
        const welcome = starter.get(entry)
        const from = "from './services'"
        if (!welcome.includes(from))
          throw new Error('The desktop starter screen no longer matches its template.')
        const path = paths.relative(beside, shared.replace(/\.ts$/, ''))
        starter.set(
          entry,
          welcome.replace(from, () => `from '${path}'`),
        )
      } else {
        await copyTemplate(template, 'shared', '.shared', {})
        starter.set(services, template.get('.shared/services.ts'))
      }
    } else if (!answers(local))
      throw new DesktopAdoptionError(
        'starter',
        `${beside}/services.ts exists and does not export projectServiceKey and useProjectService, which the starter screen uses. Name a file in another folder with --entry.`,
        { sharedRoot: sourceRoot, entry },
      )
  } else if (!present) {
    const available = await vueFiles()
    const suggested = options.entry ? entry : await starterEntry()
    throw new DesktopAdoptionError(
      'entry',
      [
        `The entry ${entry} was not found: looked for ${join(root, entry)}.${options.entry ? '' : " No --entry was given, so this project's default was used."}`,
        describe(available),
        `Choose one with --entry${suggested ? `, or add --entry ${suggested} --starter to write a starter screen that fits the desktop contract` : ''}.`,
      ].join('\n'),
      {
        sharedRoot: sourceRoot,
        entry,
        lookedFor: [join(root, entry)],
        available,
        starter: suggested ?? null,
      },
    )
  }
  const sourceOf = async (name) => starter.get(name) ?? (await read(name))
  const directory =
    !options.starter &&
    prior.example === 'directory' &&
    entry.endsWith('/Directory.vue') &&
    (await exists(`${sourceRoot}/routes.ts`))
  const preset = {
    name,
    theme: prior.theme ?? 'mavis',
    packageManager: manager,
    example: directory ? 'directory' : 'welcome',
  }
  const hostFiles = await desktopHostFiles(
    preset,
    target,
    copyTemplate,
    posix(relative(resolve(root, destination), resolve(root, sourceRoot))),
    pins,
  )
  const list = (items) =>
    items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items[0]
  diagnostics.push(
    [
      kept.length ? `${destination} uses ${list(kept)}, as the project does` : '',
      added.length
        ? `${kept.length ? ', and ' : `${destination} adds `}${list(added)} from this creator`
        : '',
    ].join('') + '.',
  )
  if (options.starter) {
    const imports = {
      "'#shared-ui/Welcome.vue'": `'#shared-ui/${entryRelative}'`,
      "'#shared-ui/services'": `'#shared-ui/${paths.relative(sourceRoot, services.replace(/\.ts$/, ''))}'`,
    }
    let main = hostFiles.get('src/main.ts')
    for (const [from, to] of Object.entries(imports)) {
      if (!main.includes(from))
        throw new Error('The desktop starter entry no longer matches its host template.')
      main = main.replace(from, () => to)
    }
    hostFiles.set('src/main.ts', main)
  } else if (!directory) {
    hostFiles.set(
      'src/main.ts',
      [
        "import { createHost } from '#desktop-host'",
        "import { createDesktopApp, createMavis, mavis, midnight } from '#mavis'",
        `import Entry from '#shared-ui/${entryRelative}'`,
        'let app: ReturnType<typeof createDesktopApp> | undefined',
        'const host = createHost({',
        `  title: ${JSON.stringify(name)},`,
        '  onClose() {',
        '    app?.unmount()',
        '  },',
        '})',
        'app = createDesktopApp(host, Entry)',
        'app.use(',
        '  createMavis({',
        '    host,',
        '    theme: mavis,',
        '    darkTheme: midnight,',
        `    appearance: ${JSON.stringify(preset.theme === 'midnight' ? 'dark' : 'light')},`,
        '  }),',
        ')',
        '// Install the providers and the router your screens use here, before mounting.',
        'app.mount(host.root)',
        'host.show()',
        '',
      ].join('\n'),
    )
    diagnostics.push(
      `Review ${destination}/src/main.ts to install any application-specific providers or router before mounting.`,
    )
  }
  /**
   * The project file an import reaches, or why the check cannot read it. Packages are left to
   * the bundler.
   */
  const locate = async (from, specifier) => {
    const base = specifier.startsWith('.')
      ? paths.join(paths.dirname(from), specifier)
      : specifier.startsWith('#shared-ui/')
        ? paths.join(sourceRoot, specifier.slice('#shared-ui/'.length))
        : null
    if (!base) return {}
    if (base === '..' || base.startsWith('../') || paths.isAbsolute(base))
      return { reason: `${specifier} leaves the project, so it was not checked.` }
    for (const candidate of [
      base,
      ...(/\.m?js$/.test(base) ? [base.replace(/\.m?js$/, '.ts')] : []),
      ...sourceExtensions.map((extension) => base + extension),
      ...sourceExtensions.map((extension) => `${base}/index${extension}`),
    ])
      if (
        sourceExtensions.includes(paths.extname(candidate)) &&
        (await sourceOf(candidate)) !== undefined
      )
        return { file: candidate }
    try {
      if ((await lstat(await safe(root, base))).isFile())
        return { reason: `${specifier} is not a script or a Vue file, so it was not checked.` }
    } catch (error) {
      if (!absent(error)) throw error
    }
    return { reason: `${specifier} does not resolve to a file; the host build will stop on it.` }
  }
  // The bundle is what the host entry reaches, so that is what has to fit the contract.
  const reached = [entry]
  for (const { name: specifier } of moduleImports(hostFiles.get('src/main.ts'))) {
    if (!specifier.startsWith('#shared-ui/')) continue
    const { file } = await locate(entry, specifier)
    if (file && !reached.includes(file)) reached.push(file)
  }
  const findings = [],
    notes = [],
    // Imports the check could not read: reported, never a reason to refuse the host.
    warnings = []
  for (let index = 0; index < reached.length; index++) {
    const file = reached[index]
    const result = inspect(file, await sourceOf(file), target)
    findings.push(...result.findings)
    notes.push(...result.notes)
    for (const { name: specifier, line } of result.imports) {
      const { file: next, reason } = await locate(file, specifier)
      if (reason) warnings.push({ file, line, specifier, message: reason })
      if (next && !reached.includes(next)) reached.push(next)
    }
  }
  if (findings.length) {
    const suggested = options.starter ? undefined : await starterEntry()
    throw new DesktopAdoptionError(
      'findings',
      [
        formatFindings(findings, target),
        '',
        ...formatNotes(notes),
        ...(notes.length ? [''] : []),
        ...formatWarnings(warnings),
        ...(warnings.length ? [''] : []),
        'No files changed. Keep the existing app and adapt a separate shared entry to the desktop contract.',
        ...(suggested
          ? [
              `To start from a screen that fits the contract, rerun with --entry ${suggested} --starter: it writes that file and leaves yours as they are.`,
            ]
          : []),
      ].join('\n'),
      {
        sharedRoot: sourceRoot,
        entry,
        checked: reached,
        findings,
        notes,
        warnings,
        summary: summarizeFindings(findings),
        starter: suggested ?? null,
      },
    )
  }
  diagnostics.push(...formatNotes(notes), ...formatWarnings(warnings))
  hostFiles.set(
    'mavis.host.json',
    json({ schemaVersion: 1, kind: 'nativescript-desktop', target, entry }),
  )
  for (const [path, value] of starter) files.set(path, value)
  for (const [path, value] of hostFiles) {
    const file = posix(join(destination, path))
    if ((await read(file)) !== undefined) throw new Error(`Refusing to overwrite ${file}.`)
    files.set(file, value)
  }
  const scripts = {
    [target]: commands.run('dev', destination),
    [`build:${target}`]: commands.run('build', destination),
    [`package:${target}`]: commands.run('package', destination),
  }
  for (const [key, value] of Object.entries(scripts))
    if (pkg.scripts?.[key] && pkg.scripts[key] !== value)
      throw new DesktopAdoptionError(
        'scripts',
        `The existing ${key} script conflicts with this host.`,
      )
  const nextManifest = editJson(manifest, { ...pkg, scripts: { ...pkg.scripts, ...scripts } })
  if (nextManifest !== manifest) files.set('package.json', nextManifest)
  const installed = targetNames.filter(
    (name) =>
      (name === 'web' && dependencies.some((dep) => dep['@getcortexlabs/mavis-web'])) ||
      (name === 'native' && dependencies.some((dep) => dep['@getcortexlabs/mavis'])),
  )
  const withTarget = (list) => {
    if (list.includes(target)) return list
    const after = list.findIndex((name) => targetNames.indexOf(name) > targetNames.indexOf(target))
    return after < 0 ? [...list, target] : [...list.slice(0, after), target, ...list.slice(after)]
  }
  const runtime = target === 'macos' ? 'macosNodeApi' : 'windowsNapi'
  const app = {
    toolkit: target === 'macos' ? 'nativescript-appkit' : 'nativescript-xaml',
    framework: 'vue',
    runtime: versions[runtime],
  }
  const toolkit = target === 'macos' ? { macosRuntime: 'appkit' } : {}
  // Only what this host adds is written; the project's other choices and pins stay as recorded.
  const config = recorded
    ? editJson(raw, {
        ...recorded,
        ...(recorded.schemaVersion === undefined ? { schemaVersion: 2 } : {}),
        targets: withTarget(
          Array.isArray(recorded.targets) ? recorded.targets : (prior.targets ?? installed),
        ),
        apps: { ...(recorded.apps ?? prior.apps), [target]: app },
        ...toolkit,
        desktop: { ...recorded.desktop, existing: true },
        versions: {
          esbuild: versions.esbuild,
          ...recorded.versions,
          [runtime]: versions[runtime],
        },
      })
    : json({
        schemaVersion: 2,
        name,
        targets: withTarget(installed),
        framework: 'vue',
        authoring: 'vue',
        mode: 'direct',
        execution: 'components',
        packageManager: manager,
        ...toolkit,
        apps: { [target]: app },
        desktop: { existing: true },
        versions: {
          mavis: versions.mavis,
          jolt: pins.jolt ?? versions.jolt,
          vue: pins.vue ?? versions.vue,
          router: pins.router ?? versions.router,
          [runtime]: versions[runtime],
          esbuild: versions.esbuild,
        },
      })
  if (config !== raw) files.set('mavis.config.json', config)
  return {
    root,
    original,
    files,
    destination,
    target,
    sharedRoot: sourceRoot,
    entry,
    manager,
    commands: run,
    diagnostics,
    findings,
    notes,
    warnings,
    checked: reached,
    starter: starter.size ? [...starter.keys()] : null,
    alreadyAdded: false,
  }
}

async function optional(path) {
  try {
    return await readFile(path, 'utf8')
  } catch (error) {
    if (!absent(error)) throw error
  }
}
/** Optimistic transaction: refuse concurrent edits; roll back only bytes written by this plan. */
export async function applyDesktop(plan, { signal } = {}) {
  if (plan.alreadyAdded) return
  const written = []
  try {
    for (const [name, expected] of plan.original) {
      if ((await optional(await safe(plan.root, name))) !== expected)
        throw new Error(`${name} changed after the preview. Preview the desktop target again.`)
    }
    for (const [name, data] of plan.files) {
      signal?.throwIfAborted()
      const path = await safe(plan.root, name)
      await mkdir(dirname(path), { recursive: true })
      if (plan.original.get(name) === undefined) await writeFile(path, data, { flag: 'wx' })
      else {
        if ((await optional(path)) !== plan.original.get(name))
          throw new Error(`${name} changed during creation.`)
        const staging = `${path}.mavis-${process.pid}.tmp`
        try {
          await writeFile(staging, data, { flag: 'wx' })
          await rename(staging, path)
        } finally {
          await rm(staging, { force: true })
        }
      }
      written.push(name)
    }
  } catch (error) {
    for (const name of written.reverse()) {
      const path = join(plan.root, name)
      const current = await readFile(path).catch(() => null)
      if (!current?.equals(Buffer.from(plan.files.get(name)))) continue
      const prior = plan.original.get(name)
      if (prior === undefined) await rm(path)
      else await writeFile(path, prior)
      for (let folder = dirname(path); folder !== plan.root; folder = dirname(folder))
        await rmdir(folder).catch(() => {})
    }
    throw error
  }
}
