import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import ts from 'typescript'

// Only static programmer diagnostics. Keep messages that can reach the UI,
// device errors, interpolated values and exception types intact.
const prefix = { core: 'MC', web: 'MW' }[basename(process.cwd())]
if (!prefix) throw new Error('Run from the core or Web package.')
const messages = new Map()
for (const file of readdirSync('dist', { recursive: true })) {
  if (
    !file.endsWith('.js') ||
    /^(scheduler|image-crop|image-cropper|files|MFilePicker|shared-navigation|gesture-relations)\.js$/.test(
      basename(file),
    )
  )
    continue
  const path = join('dist', file)
  const source = readFileSync(path, 'utf8')
  if (!source.includes('throw new ')) continue
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS)
  const edits = []
  function visit(node) {
    if (!ts.isThrowStatement(node)) return ts.forEachChild(node, visit)
    const call = node.expression
    if (
      !ts.isNewExpression(call) ||
      !ts.isIdentifier(call.expression) ||
      !['TypeError', 'RangeError'].includes(call.expression.text) ||
      call.arguments?.length !== 1
    )
      return
    const arg = call.arguments[0]
    if (!ts.isStringLiteral(arg) || arg.text.length < 28) return
    const code =
      prefix + createHash('sha256').update(arg.text).digest('hex').slice(0, 6).toUpperCase()
    if (messages.has(code) && messages.get(code) !== arg.text)
      throw new Error('Duplicate Mavis code ' + code)
    messages.set(code, arg.text)
    const start = arg.getStart(tree)
    edits.push([
      start,
      arg.end,
      `import.meta.env?.PROD ? 'Mavis ${code}' : ${source.slice(start, arg.end)}`,
    ])
  }
  visit(tree)
  if (!edits.length) continue
  let output = source
  for (const [from, to, replacement] of edits.reverse())
    output = output.slice(0, from) + replacement + output.slice(to)
  writeFileSync(path, output)
}
// A lookup shipped with the matching version, outside every runtime dependency graph.
writeFileSync(
  'dist/validation-messages.json',
  JSON.stringify(Object.fromEntries([...messages].sort()), null, 2) + '\n',
)
