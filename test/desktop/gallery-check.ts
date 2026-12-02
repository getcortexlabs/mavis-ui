import assert from 'node:assert/strict'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { defineComponent, h, nextTick } from 'vue'
import {
  createDesktopApp,
  createMavis,
  mavis,
  midnight,
  useMavisTheme,
  type MavisThemeContext,
  type NativeNode,
} from '../../packages/desktop/src/index'
import { createHost } from '../../packages/desktop/src/macos'
import { Gallery, brand } from './gallery'

const api = globalThis as any

export async function run(options: { output: string; window: boolean }) {
  const checks: string[] = []
  const pass = (name: string) => {
    checks.push(name)
    console.log(`AppKit: ${name}`)
  }
  const host = createHost({
    title: 'Mavis gallery',
    width: 900,
    height: 1180,
    offscreen: !options.window,
    fonts: join(options.output, 'fonts'),
  })
  let theme!: MavisThemeContext
  const app = createDesktopApp(
    host,
    defineComponent(() => {
      theme = useMavisTheme()
      return () => h(Gallery)
    }),
  )
  app.use(createMavis({ host, theme: mavis, darkTheme: midnight, appearance: 'light' }))
  app.mount(host.root)
  host.show()
  const settle = async () => {
    await nextTick()
    await delay(120)
  }
  await settle()
  const find = (id: string) => {
    const node = host.find(id)
    assert.ok(node, `Missing ${id}`)
    return node
  }
  const labelled = (label: string) => {
    const node = [...host.nodes].find((entry) => entry.props.label === label)
    assert.ok(node, `Missing ${label}`)
    return node
  }
  const frame = (node: NativeNode) => {
    const { origin, size } = node.native.frame
    return { x: origin.x, y: origin.y, width: size.width, height: size.height }
  }
  const fontOf = (node: NativeNode) =>
    node.native.attributedStringValue.attributeAtIndexEffectiveRange('NSFont', 0, null)
  const textOf = (node: NativeNode) => String(node.native.attributedStringValue.string)
  const picture = (name: string) => {
    const view = host.window.contentView
    view.layoutSubtreeIfNeeded()
    view.displayIfNeeded()
    const bounds = view.bounds
    const bitmap = view.bitmapImageRepForCachingDisplayInRect(bounds)
    view.cacheDisplayInRectToBitmapImageRep(bounds, bitmap)
    const data = bitmap.representationUsingTypeProperties(api.NSBitmapImageFileType.PNG, {})
    const file = join(options.output, `${name}.png`)
    data.writeToFileAtomically(file, true)
    return file
  }

  const title = find('title')
  assert.equal(textOf(title), 'Mavis on the desktop')
  assert.equal(fontOf(title).pointSize, mavis.typography.title.fontSize)
  assert.equal(String(title.native.accessibilityRole), 'AXHeading')
  pass('Text takes its variant from the theme and is a heading')

  const lead = find('lead')
  assert.equal(textOf(lead), 'Native controls, one shared screen.')
  const emphasised = lead.native.attributedStringValue.attributeAtIndexEffectiveRange(
    'NSFont',
    20,
    null,
  )
  assert.notEqual(String(emphasised.fontName), String(fontOf(lead).fontName))
  pass('Spans style a run inside one native label')

  const page = frame(find('page'))
  const header = frame(find('header'))
  const primary = find('primary')
  assert.equal(header.width, page.width - mavis.space.lg * 2)
  const right = frame(primary.parent!).x + frame(primary.parent!).width
  assert.ok(Math.abs(right - header.width) <= 1, 'The row pushes its last child to the far edge')
  pass('A row places children by justify instead of dividing the width')

  assert.ok(primary.native.layer.backgroundColor, 'Primary buttons are filled')
  assert.equal(find('ghost').native.layer.backgroundColor, null)
  assert.equal(frame(primary).height, mavis.control.md.height)
  assert.equal(frame(find('small')).height, mavis.control.sm.height)
  assert.equal(frame(find('large')).height, mavis.control.lg.height)
  assert.equal(frame(find('ghost')).width, frame(find('ghost')).height)
  pass('Buttons take variant and size from the theme, and an icon alone is square')

  assert.equal(String(primary.native.keyEquivalent), 's')
  assert.ok(primary.native.keyEquivalentModifierMask & api.NSEventModifierFlags.Command)
  primary.native.performClick(null)
  await settle()
  const caption = primary.children.find((child) => child.kind === 'text' && !child.props.icon)!
  assert.equal(textOf(caption), 'Saved 1')
  assert.equal(
    String(fontOf(primary.children.find((child) => child.props.icon)!).fontName),
    'lucide',
  )
  pass('A native click runs the handler, and icons are glyphs of the bundled font')

  assert.equal(find('disabled').native.enabled, false)
  assert.equal(find('loading').native.enabled, false)
  assert.ok(find('loading').children.some((child) => child.kind === 'spinner'))
  find('disabled').native.performClick(null)
  pass('Disabled and loading buttons do not act, and loading shows the system indicator')

  const grid = frame(find('grid'))
  const card = frame(find('card'))
  const wide = frame(find('wide'))
  assert.ok(card.width < grid.width / 2)
  assert.ok(wide.width > card.width * 2)
  const clamp = find('clamped')
  const line = api.NSLayoutManager.new().defaultLineHeightForFont(fontOf(clamp))
  assert.ok(frame(clamp).height > line * 1.5, 'The clamped text wraps to a second line')
  assert.ok(frame(clamp).height <= Math.ceil(line * 2 + mavis.typography.body.fontSize))
  assert.equal(clamp.native.maximumNumberOfLines, 2)
  pass('The grid fits columns to the width, spans an item and clamps long text')

  const action = find('action-card')
  assert.equal(String(action.native.accessibilityRole), 'AXButton')
  assert.equal(String(action.native.accessibilityLabel), 'Open library')
  assert.ok(action.native.shadow, 'Elevation is a native shadow')
  assert.equal(find('card').native.shadow, null)
  action.native.performClick(null)
  await settle()
  assert.equal(textOf(caption), 'Saved 2')
  pass('An interactive card is one native button with arbitrary content')

  const name = find('name')
  assert.equal(String(name.state.editor.stringValue), 'Ada Lovelace')
  name.state.editor.stringValue = 'Grace Hopper'
  name.state.delegate.controlTextDidChange(null)
  await settle()
  assert.equal(name.props.value, 'Grace Hopper')
  const password = find('password')
  assert.ok(password.state.editor.isKindOfClass(api.NSSecureTextField.class()))
  password.state.editor.stringValue = 'a'.repeat(40)
  password.state.delegate.controlTextDidChange(null)
  await settle()
  assert.equal(String(password.state.editor.stringValue).length, 16)
  labelled('Show password').native.performClick(null)
  await settle()
  assert.equal(password.state.editor.isKindOfClass(api.NSSecureTextField.class()), false)
  assert.equal(String(password.state.editor.stringValue).length, 16)
  pass('Inputs edit the model, limit their length and switch between secure and plain')

  const notes = find('notes')
  assert.ok(frame(notes).height >= notes.state.line * 3)
  assert.equal(find('broken').parent!.native.layer.borderWidth, 2)
  pass('A multiline input takes its rows and an error draws the field border')

  for (const node of host.nodes) {
    if (!node.native || !node.parent?.frame || node.props.hidden || !node.frame) continue
    assert.ok(
      node.frame.x >= -1 && node.frame.x + node.frame.width <= node.parent.frame.width + 1,
      `${node.kind} ${node.props.identifier ?? node.props.text ?? ''} leaves its parent`,
    )
  }
  pass('No view is laid out past the width of its parent')

  const brandTitle = fontOf(find('brand-title'))
  assert.equal(String(brandTitle.familyName), 'Georgia')
  assert.equal(brandTitle.pointSize, 30)
  assert.equal(find('brand-card').native.layer.cornerRadius, 9)
  const themed = find('brand-action')
  // The control size is a minimum: the label and the button's own padding can ask for more.
  assert.ok(frame(themed).height >= 40 && frame(themed).height < mavis.control.md.height)
  assert.equal(themed.native.layer.cornerRadius, 6)
  const fill = api.NSColor.colorWithCGColor(themed.native.layer.backgroundColor)
  assert.deepEqual(
    [fill.redComponent, fill.greenComponent, fill.blueComponent].map((part) =>
      Math.round(part * 255),
    ),
    [0x00, 0x55, 0xaa],
  )
  assert.equal(brand.colors.primary, '#0055AA')
  pass('A scoped project theme sets the family, sizes, radii and colours of native views')

  const light = picture('gallery-light')
  const glyph = find('ghost').children.find((child) => child.props.icon)!
  const tint = (node: NativeNode) =>
    String(node.native.attributedStringValue.attributeAtIndexEffectiveRange('NSColor', 0, null))
  const before = [tint(glyph), tint(title)]
  theme.setAppearance('dark')
  await settle()
  assert.equal(String(host.window.appearance.name), 'NSAppearanceNameDarkAqua')
  assert.notEqual(tint(glyph), before[0], 'Icons repaint with the theme')
  assert.notEqual(tint(title), before[1], 'Text repaints with the theme')
  const dark = picture('gallery-dark')
  theme.setAppearance('light')
  await settle()
  pass('The window follows the appearance the application selects')

  labelled('Dismiss message').native.performClick(null)
  await settle()
  await delay(400)
  assert.equal(host.find('alert'), undefined)
  assert.equal(host.find('reveal'), undefined)
  assert.ok(host.find('error'))
  pass('Dismissing an alert asks its owner, and the reveal leaves with it')

  if (options.window) while (!host.closed) await delay(100)
  app.unmount()
  host.stop()
  assert.equal(host.nodes.size, 0)
  pass('Unmounting releases every native node')
  return { checks, picture: light, dark }
}
