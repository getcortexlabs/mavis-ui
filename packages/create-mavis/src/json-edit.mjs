const space = (text, index) => {
  while (/\s/.test(text[index] ?? '')) index++
  return index
}
function endOfValue(text, index) {
  if (text[index] === '"') {
    for (index++; text[index] !== '"'; index++) {
      if (text[index] === undefined) throw new Error('Unterminated string')
      if (text[index] === '\\') index++
    }
    return index + 1
  }
  if (text[index] === '{' || text[index] === '[') {
    for (let depth = 0; ; index++) {
      const character = text[index]
      if (character === undefined) throw new Error('Unterminated value')
      if (character === '"') index = endOfValue(text, index) - 1
      else if (character === '{' || character === '[') depth++
      else if ((character === '}' || character === ']') && --depth === 0) return index + 1
    }
  }
  while (index < text.length && !/[\s,}\]]/.test(text[index])) index++
  return index
}
function members(text, start) {
  const list = []
  let index = space(text, start + 1)
  while (text[index] !== '}') {
    if (text[index] !== '"') throw new Error('Unexpected member')
    const keyStart = index,
      keyEnd = endOfValue(text, index)
    index = space(text, keyEnd)
    if (text[index] !== ':') throw new Error('Unexpected member')
    const valueStart = space(text, index + 1),
      valueEnd = endOfValue(text, valueStart)
    list.push({ key: JSON.parse(text.slice(keyStart, keyEnd)), keyStart, valueStart, valueEnd })
    index = space(text, valueEnd)
    if (text[index] === ',') index = space(text, index + 1)
    else if (text[index] !== '}') throw new Error('Unexpected member')
  }
  return list
}
const record = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const same = (a, b) =>
  a === b ||
  (Boolean(a) &&
    Boolean(b) &&
    typeof a === 'object' &&
    typeof b === 'object' &&
    Array.isArray(a) === Array.isArray(b) &&
    Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((key) => key in b && same(a[key], b[key])))
const compact = (value) =>
  Array.isArray(value)
    ? `[${value.map(compact).join(', ')}]`
    : record(value)
      ? Object.keys(value).length
        ? `{ ${Object.entries(value)
            .map(([key, item]) => `${JSON.stringify(key)}: ${compact(item)}`)
            .join(', ')} }`
        : '{}'
      : JSON.stringify(value)
const lineIndent = (text, index) => /(?:^|\n)([ \t]*)[^\n]*$/.exec(text.slice(0, index))[1]

function rewrite(text, start, end, before, after, style) {
  if (same(before, after)) return text.slice(start, end)
  const pretty = (value, indent) =>
    JSON.stringify(value, null, style.unit).replace(/\n/g, style.eol + indent)
  if (record(before) && record(after) && Object.keys(before).every((key) => key in after)) {
    const list = members(text, start)
    if (!list.length) return pretty(after, lineIndent(text, start))
    const broken = text.slice(start, list[0].keyStart).includes('\n')
    const indent = lineIndent(text, list[0].keyStart)
    let result = '',
      at = start
    for (const member of list) {
      result +=
        text.slice(at, member.valueStart) +
        rewrite(
          text,
          member.valueStart,
          member.valueEnd,
          before[member.key],
          after[member.key],
          style,
        )
      at = member.valueEnd
    }
    for (const key of Object.keys(after))
      if (!(key in before))
        result += broken
          ? `,${style.eol}${indent}${JSON.stringify(key)}: ${pretty(after[key], indent)}`
          : `, ${JSON.stringify(key)}: ${compact(after[key])}`
    return result + text.slice(at, end)
  }
  return text.slice(start, end).includes('\n') || !(record(after) || Array.isArray(after))
    ? pretty(after, lineIndent(text, start))
    : compact(after)
}

/**
 * Serializes `value` over the JSON `text` it came from. Members that did not change keep their
 * bytes, formatting included; a changed member is rewritten and a new one is appended.
 */
export function editJson(text, value) {
  const whole = () => JSON.stringify(value, null, 2) + '\n'
  try {
    const mark = text.charCodeAt(0) === 0xfeff ? 1 : 0
    const start = space(text, mark),
      end = endOfValue(text, start)
    const style = {
      unit: /\n([ \t]+)"/.exec(text)?.[1] ?? '  ',
      eol: text.includes('\r\n') ? '\r\n' : '\n',
    }
    const result =
      text.slice(0, start) +
      rewrite(text, start, end, JSON.parse(text.slice(mark)), value, style) +
      text.slice(end)
    return same(JSON.parse(result.slice(mark)), value) ? result : whole()
  } catch {
    return whole()
  }
}
