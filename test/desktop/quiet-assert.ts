import strict from 'node:assert/strict'

const isObject = (value: unknown) => typeof value === 'object' && value !== null

/** A node or a native proxy as one line: inspecting one walks the whole tree and the runtime. */
function describe(value: unknown) {
  if (!isObject(value)) return String(value)
  const node = value as { kind?: unknown; props?: Record<string, unknown> }
  if (typeof node.kind === 'string' && node.props)
    return `${node.kind} ${String(node.props.identifier ?? '')} "${String(node.props.label ?? '')}"`
  return Object.prototype.toString.call(value)
}

/**
 * `node:assert/strict` whose equality checks describe nodes and native objects in one line when
 * they fail, instead of building a diff of the whole tree, which on Windows ran out of memory.
 */
export function quietAssert(): typeof strict {
  const same = (actual: unknown, expected: unknown, message?: string | Error) => {
    if (Object.is(actual, expected)) return
    // Node refuses an explicit undefined message, so only a given one is passed on.
    if (!isObject(actual) && !isObject(expected))
      return message === undefined
        ? strict.equal(actual, expected)
        : strict.equal(actual, expected, message as string)
    if (message instanceof Error) throw message
    throw new strict.AssertionError({
      message: `${message ? `${message}: ` : ''}${describe(actual)} is not ${describe(expected)}`,
      actual: describe(actual),
      expected: describe(expected),
      operator: 'strictEqual',
    })
  }
  const different = (actual: unknown, expected: unknown, message?: string | Error) => {
    if (!Object.is(actual, expected)) return
    if (message instanceof Error) throw message
    throw new strict.AssertionError({
      message: `${message ? `${message}: ` : ''}${describe(actual)} is the same`,
      actual: describe(actual),
      expected: describe(expected),
      operator: 'notStrictEqual',
    })
  }
  const quiet = ((value: unknown, message?: string | Error) =>
    strict.ok(value, message as string)) as typeof strict
  Object.assign(quiet, strict, {
    equal: same,
    strictEqual: same,
    notEqual: different,
    notStrictEqual: different,
  })
  return quiet
}
