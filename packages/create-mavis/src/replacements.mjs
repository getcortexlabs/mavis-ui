/**
 * What to write instead of HTML and CSS in a shared screen. The portability audit and the
 * desktop adoption check quote the same suggestions, so a file can move one step at a time.
 */
const elements = [
  [
    ['div', 'section', 'main', 'article', 'header', 'footer', 'nav', 'aside', 'form', 'fieldset'],
    'MColumn, MRow or MBox',
  ],
  [
    ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'label', 'small', 'blockquote', 'pre', 'code'],
    'MText (its `as` prop keeps the heading level)',
  ],
  [['span', 'strong', 'em', 'b', 'i', 'u', 'mark'], 'MSpan inside MText'],
  [['button'], 'MButton'],
  [['a'], 'MLink, or `href` on MButton or MCard'],
  [['input', 'textarea'], 'MInput'],
  [['select', 'option'], 'MSelect'],
  [['img', 'picture', 'svg'], 'MImage or MIcon'],
  [['ul', 'ol', 'li', 'dl', 'dt', 'dd'], 'MColumn with one MRow or MListItem per entry'],
  [['hr'], 'MSeparator'],
  [['table', 'thead', 'tbody', 'tr', 'td', 'th'], 'MDataTable, or MGrid for a simple grid'],
  [['dialog'], 'MDialog or MSheet'],
  [['progress', 'meter'], 'MProgress'],
  [['br'], 'a second MText, or `gap` on the column'],
]

/** The Mavis component that takes the place of an HTML element, when there is one. */
export function elementReplacement(tag) {
  return elements.find(([tags]) => tags.includes(tag.toLowerCase()))?.[1]
}

// CSS property → the component property that says the same thing on every host.
const properties = {
  padding: 'padding',
  'padding-left': 'paddingX',
  'padding-right': 'paddingX',
  'padding-inline': 'paddingX',
  'padding-top': 'paddingY',
  'padding-bottom': 'paddingY',
  'padding-block': 'paddingY',
  gap: 'gap',
  'row-gap': 'gap',
  'column-gap': 'gap',
  'justify-content': 'justify',
  'align-items': 'align',
  'flex-wrap': 'wrap',
  'flex-grow': 'grow',
  'flex-shrink': 'shrink',
  flex: 'grow',
  'flex-direction': 'MRow or MColumn',
  width: 'width',
  height: 'height',
  background: 'backgroundColor',
  'background-color': 'backgroundColor',
  'border-radius': 'radius',
  'border-width': 'borderWidth on MBox',
  'border-color': 'borderColor on MBox',
  'box-shadow': 'elevation on MCard',
  color: 'tone',
  'font-size': 'variant on MText',
  'font-weight': 'weight on MText',
  'text-align': 'align on MText',
  'grid-template-columns': 'columns or minColumnWidth on MGrid',
  'grid-column': 'columnSpan on the grid item',
  '-webkit-line-clamp': 'maxLines on MText',
  'user-select': 'selectable on MText',
  'overflow-y': 'scroll on MScreen',
  overflow: 'scroll on MScreen',
}
const camel = (name) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

/**
 * The declarations of a style block, an inline style or a style object, split into the ones a
 * component property replaces and a count of the rest.
 */
export function styleReplacements(source) {
  const mapped = new Map()
  let other = 0
  const text = source.replace(/\/\*[\s\S]*?\*\//g, '')
  for (const match of text.matchAll(/(?:^|[;{,\s])['"]?(-?[a-zA-Z][a-zA-Z-]*)['"]?\s*:(?!:)/g)) {
    const property = camel(match[1])
    // A selector such as a:hover, or a pseudo-class, is not a declaration.
    if (!/^-?[a-z]+(-[a-z]+)*$/.test(property)) continue
    const replacement = properties[property]
    if (replacement) mapped.set(property, replacement)
    else other++
  }
  return { mapped: [...mapped], other }
}

/** One sentence naming the properties that replace the declarations found. */
export function describeStyles(source) {
  const { mapped, other } = styleReplacements(source)
  if (!mapped.length) return ''
  const list = mapped.map(([property, replacement]) => `${property} → ${replacement}`).join(', ')
  return `Use component properties instead: ${list}.${other ? ` ${other} other declaration${other === 1 ? ' has' : 's have'} no shared equivalent.` : ''}`
}
