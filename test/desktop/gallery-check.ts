import type strict from 'node:assert/strict'
import { quietAssert } from './quiet-assert'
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
import type { AppKitContext } from './sections/context'
import * as charts from './sections/charts'
import * as choices from './sections/choices'
import * as dates from './sections/dates'
import * as feedback from './sections/feedback'
import * as fields from './sections/fields'
import * as lists from './sections/lists'
import * as media from './sections/media'
import * as motion from './sections/motion'
import * as replaced from './sections/replaced'
import * as navigation from './sections/navigation'
import * as overlays from './sections/overlays'
import * as regions from './sections/regions'
import * as structure from './sections/structure'

const assert: typeof strict = quietAssert()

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
  // macOS 26 observes a window that holds a text control, and the runtime then sends a window
  // subclass's super call back to the subclass (#496). Observe the window on every system.
  class WindowObserver extends api.NSObject {
    static {
      api.NativeClass(this)
    }
    observeValueForKeyPathOfObjectChangeContext() {}
  }
  const observer = WindowObserver.new()
  host.window.addObserverForKeyPathOptionsContext(observer, 'title', 0, null)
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
    // A parent that clips shows the part of a larger child inside it: a comparison, a zoom.
    if (node.parent.props.clip) continue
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

  const pointer = () => textOf(find('pointer'))
  const waitFor = async (expected: string) => {
    for (let attempt = 0; attempt < 40 && pointer() !== expected; attempt++) await delay(50)
    assert.equal(pointer(), expected)
  }
  await waitFor('loaded 1x1')
  const shown = find('picture')
  assert.ok(shown.native.layer.contents, 'The picture is the contents of its layer')
  assert.equal(frame(shown).height, Math.round(frame(shown).width / 4))
  assert.equal(shown.native.layer.cornerRadius, 8)
  assert.equal(String(shown.native.accessibilityLabel), 'A pixel')
  pass('A picture loads off the drawing thread and takes the height of its ratio')

  const handle = find('handle')
  assert.equal(String(handle.native.toolTip), 'Drag to resize')
  // The tooltip brings a tracking area of its own; this is the one for the hover.
  assert.ok(handle.native.trackingAreas.containsObject(handle.native.tracking))
  handle.native.mouseEntered(null)
  await waitFor('inside')
  handle.native.mouseExited(null)
  await waitFor('outside')
  assert.equal(handle.native.gestureRecognizers.count, 1)
  handle.state.pan.target.activate({
    state: 2,
    locationInView: () => ({ x: 30, y: 4 }),
    translationInView: () => ({ x: 18, y: 0 }),
  })
  await waitFor('move 18')
  pass('A view reports the pointer over it and a drag, and has a tooltip')

  const stepper = find('stepper')
  const press = (code: number, characters: string, flags = 0) =>
    stepper.native.keyDown(
      api.NSEvent.keyEventWithTypeLocationModifierFlagsTimestampWindowNumberContextCharactersCharactersIgnoringModifiersIsARepeatKeyCode(
        api.NSEventType.KeyDown,
        { x: 0, y: 0 },
        flags,
        0,
        host.window.windowNumber,
        null,
        characters,
        characters,
        false,
        code,
      ),
    )
  press(124, String.fromCharCode(0xf703), api.NSEventModifierFlags.Shift)
  await waitFor('shift ArrowRight')
  pass('A focused control reports the keys it is given')

  const keyEvent = (code: number, characters: string, flags = 0) =>
    api.NSEvent.keyEventWithTypeLocationModifierFlagsTimestampWindowNumberContextCharactersCharactersIgnoringModifiersIsARepeatKeyCode(
      api.NSEventType.KeyDown,
      { x: 0, y: 0 },
      flags,
      0,
      host.window.windowNumber,
      null,
      characters,
      characters,
      false,
      code,
    )
  const type = (code: number, characters: string, flags = 0) =>
    host.sendEvent(keyEvent(code, characters, flags))
  const scope = find('scope')
  host.backend.focus(stepper)
  assert.equal(host.backend.focused(), stepper)
  let escaped = 0
  const release = host.focusScope(scope, { onEscape: () => escaped++ })
  await settle()
  assert.equal(host.backend.focused(), find('scope-first'), 'A scope starts on its first control')
  assert.equal(find('scope-skipped').native.refusesFirstResponder, true)
  type(48, '\t')
  assert.equal(host.backend.focused(), find('scope-field'), 'Tab skips what is not focusable')
  type(48, '\t')
  assert.equal(host.backend.focused(), find('scope-last'))
  type(48, '\t')
  assert.equal(host.backend.focused(), find('scope-first'), 'Tab comes back to the first control')
  type(48, String.fromCharCode(25), api.NSEventModifierFlags.Shift)
  assert.equal(host.backend.focused(), find('scope-last'))
  type(53, String.fromCharCode(27))
  assert.equal(escaped, 1)
  assert.match(String(api.NSStringFromClass(api.object_getClass(host.window))), /^NSKVONotifying_/)
  release()
  assert.equal(host.backend.focused(), stepper, 'The keyboard returns to where it was')
  type(53, String.fromCharCode(27))
  assert.equal(escaped, 1)
  pass(
    'A scope keeps Tab among its controls, reports Escape and gives the keyboard back, in an observed window',
  )

  const field = find('scope-field')
  assert.equal(
    field.state.delegate.controlTextViewDoCommandBySelector(null, null, 'moveDown:'),
    true,
  )
  await waitFor('field ArrowDown')
  assert.equal(
    field.state.delegate.controlTextViewDoCommandBySelector(null, null, 'moveUp:'),
    false,
  )
  await waitFor('field ArrowUp')
  const corner = host.frameInWindow(scope)
  const tall = Number(host.window.contentView.frame.size.height)
  scope.native.rightMouseDown(
    api.NSEvent.mouseEventWithTypeLocationModifierFlagsTimestampWindowNumberContextEventNumberClickCountPressure(
      api.NSEventType.RightMouseDown,
      { x: corner.x + 5, y: tall - (corner.y + 7) },
      0,
      0,
      host.window.windowNumber,
      null,
      0,
      1,
      1,
    ),
  )
  await waitFor('context 5,7')
  pass('An editor reports the keys it does not type, and a view a secondary click')

  const board = api.NSPasteboard.pasteboardWithUniqueName()
  board.clearContents()
  board.writeObjects([api.NSURL.fileURLWithPath(join(options.output, 'fonts', 'lucide.ttf'))])
  assert.equal(Number(scope.native.draggingEntered()), 1)
  await waitFor('drop over')
  assert.equal(scope.native.performDragOperation({ draggingPasteboard: board }), true)
  await waitFor('dropped lucide.ttf')
  board.releaseGlobally()
  assert.equal(
    Number(find('handle').native.draggingEntered()),
    0,
    'Only a view that asks takes a drop',
  )
  const panel = host.filePanel({ multiple: true, accept: ['.pdf', 'image/*'] })
  assert.equal(panel.allowsMultipleSelection, true)
  assert.equal(panel.canChooseDirectories, false)
  assert.equal(Number(panel.allowedContentTypes.count), 2)
  assert.equal(String(panel.allowedContentTypes.objectAtIndex(0).identifier), 'com.adobe.pdf')
  assert.equal(
    Number(
      host.filePanel({ multiple: false, accept: ['.pdf', 'x/unknown'] }).allowedContentTypes.count,
    ),
    0,
    'A type the system does not know leaves the dialog open',
  )
  assert.equal(await host.backend.chooseFiles({ multiple: false, accept: [] }), null)
  pass('A view takes dropped files, and the file dialog asks for the types of the request')

  const bar = host.menuBar
  const menus = Number(bar.numberOfItems)
  let reloaded = 0
  const remove = host.backend.menu('View', [
    { label: 'Reload', shortcut: 'mod+shift+r', action: () => reloaded++ },
    { label: 'Zoom', disabled: true, action: () => reloaded++ },
  ])
  assert.equal(Number(bar.numberOfItems), menus + 1)
  const added = bar.itemAtIndex(menus).submenu
  assert.equal(String(added.title), 'View')
  const reload = added.itemAtIndex(0)
  assert.equal(String(reload.title), 'Reload')
  assert.equal(String(reload.keyEquivalent), 'r')
  const flags = api.NSEventModifierFlags
  assert.equal(
    Number(reload.keyEquivalentModifierMask) & (flags.Command | flags.Shift),
    flags.Command | flags.Shift,
  )
  assert.equal(added.itemAtIndex(1).enabled, false)
  added.performActionForItemAtIndex(0)
  added.performActionForItemAtIndex(1)
  assert.equal(reloaded, 1)
  remove()
  assert.equal(Number(bar.numberOfItems), menus)
  const named = String(host.window.title)
  host.backend.title('Mavis gallery: Places')
  assert.equal(String(host.window.title), 'Mavis gallery: Places')
  host.backend.title(named)
  pass('Commands join the menu bar with their shortcuts, and the window takes a title')

  const strip = find('strip')
  host.backend.scrollTo(strip, 0, 60)
  assert.deepEqual(host.backend.scrollOffset(strip), { x: 0, y: 60 })
  await waitFor('scrolled 60')
  host.backend.scrollTo(strip, 0, 5000)
  assert.equal(host.backend.scrollOffset(strip).y, 300 - 80)
  pass('A scrolling view reports its offset and moves to one, within its content')

  // The colour of a point of a view, drawn on its own.
  const pixel = (node: NativeNode, x: number, y: number) => {
    const view = node.native
    const bitmap = view.bitmapImageRepForCachingDisplayInRect(view.bounds)
    view.cacheDisplayInRectToBitmapImageRep(view.bounds, bitmap)
    // The bitmap has the pixels of the screen: two or more per point.
    const scale = Number(bitmap.pixelsWide) / Number(view.bounds.size.width)
    const tint = bitmap.colorAtXY(Math.round(x * scale), Math.round(y * scale))
    return tint
      ? [tint.redComponent, tint.greenComponent, tint.blueComponent, tint.alphaComponent].map(
          (channel: number) => Math.round(channel * 255),
        )
      : [0, 0, 0, 0]
  }
  const triangle = find('triangle')
  assert.deepEqual(frame(triangle), { x: 0, y: 0, width: 40, height: 40 })
  const inside = pixel(triangle, 6, 6)
  // Colour management moves pure red a little: the triangle is red, not exactly #FF0000.
  assert.ok(
    inside[0]! > 200 && inside[2]! < 60 && inside[3]! > 200,
    `The triangle fills its top left half: ${inside}`,
  )
  assert.equal(pixel(triangle, 34, 34)[3], 0, 'and nothing below its diagonal')
  assert.equal(triangle.native.accessibilityLabel, 'A triangle')
  const ring = find('ring').native.layer.sublayers.objectAtIndex(0)
  assert.equal(String(ring.lineCap), 'round')
  assert.equal(Number(ring.lineWidth), 4)
  assert.equal(Number(ring.lineDashPattern.count), 2)
  assert.ok(ring.path, 'The ring has a path')
  assert.equal(pixel(find('ring'), 20, 20)[3], 0, 'A stroked ring is empty inside')
  const fade = find('fade')
  const [leftRed, , leftBlue] = pixel(fade, 6, 20)
  const [rightRed, , rightBlue] = pixel(fade, 74, 20)
  assert.ok(leftRed! > 200 && leftBlue! < 60, `The gradient starts red: ${leftRed}, ${leftBlue}`)
  assert.ok(rightBlue! > 200 && rightRed! < 60, `and ends blue: ${rightRed}, ${rightBlue}`)
  assert.equal(pixel(fade, 0, 0)[3], 0, 'A rounded box clips its gradient')
  pass('A shape draws path data in its view box, and a view paints a gradient')

  const meter = find('meter').native
  assert.equal(meter.indeterminate, false)
  assert.equal(meter.doubleValue, 0.25)
  const layer = host.overlay
  await settle()
  const middle = { x: 450, y: 300 }
  assert.equal(layer.native.hitTest(middle), null, 'An empty overlay is not under the pointer')
  assert.ok(host.window.contentView.hitTest(middle), 'The screen below still is')
  assert.equal(host.root.children.at(-1), layer)
  pass('The overlay sits above the screen and takes the pointer only where it has content')

  // An offscreen window does not route the mouse, so this does what NSWindow does for the
  // views: the view under the press receives it, and the events after it until the release.
  // The recognizers of a drag need a window on screen; sections drive them through their target.
  let pressed: any
  const mouse: AppKitContext['mouse'] = (node, type, at) => {
    const tall = Number(host.window.contentView.frame.size.height)
    let box = host.frameInWindow(node)
    if (type === 'down' && (box.y < 0 || box.y + box.height > tall)) {
      let scroller = node.parent
      while (scroller && scroller.kind !== 'scroll') scroller = scroller.parent
      assert.ok(scroller, 'A node out of the window is inside a scroll')
      const offset = host.backend.scrollOffset(scroller)
      host.backend.scrollTo(scroller, offset.x, offset.y + box.y - 120)
      box = host.frameInWindow(node)
    }
    const point = { x: box.x + at.x, y: tall - (box.y + at.y) }
    const kind = {
      down: api.NSEventType.LeftMouseDown,
      dragged: api.NSEventType.LeftMouseDragged,
      up: api.NSEventType.LeftMouseUp,
    }[type]
    const event =
      api.NSEvent.mouseEventWithTypeLocationModifierFlagsTimestampWindowNumberContextEventNumberClickCountPressure(
        kind,
        point,
        0,
        api.NSProcessInfo.processInfo.systemUptime,
        host.window.windowNumber,
        null,
        0,
        1,
        1,
      )
    if (type === 'down') pressed = host.window.contentView.hitTest(point)
    assert.ok(pressed, 'A view is under the pointer')
    pressed[{ down: 'mouseDown', dragged: 'mouseDragged', up: 'mouseUp' }[type]](event)
    if (type === 'up') pressed = undefined
    return box
  }
  const context: AppKitContext = {
    api,
    assert,
    host,
    find,
    labelled,
    frame,
    textOf,
    fontOf,
    settle,
    delay,
    pass,
    mouse,
  }
  const families = [
    structure,
    media,
    feedback,
    overlays,
    choices,
    fields,
    navigation,
    lists,
    dates,
    charts,
    replaced,
    motion,
    regions,
  ]
  for (const family of families) await family.appkit(context)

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
  host.window.removeObserverForKeyPath(observer, 'title')
  app.unmount()
  host.stop()
  assert.equal(host.nodes.size, 0)
  pass('Unmounting releases every native node')
  return { checks, picture: light, dark }
}
