import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { nextTick } from 'vue'

export async function checkDirectory({
  host,
  theme,
  directory,
  router,
  storageFile,
  hostOnly,
  failWrite,
  holdWrite,
  expectRestored,
}) {
  const report = {
    platform: process.platform,
    arch: process.arch,
    node: process.version,
    runtime: '0.5.0-beta.0',
    jolt: '0.1.0-rc.22',
    checks: [],
    input: hostOnly
      ? 'Native control actions/editor; not UI acceptance'
      : 'AppKit event queue and native text editor; no physical pointer claim',
  }
  const record = (name) => {
    report.checks.push(name)
    console.log(`AppKit: ${name}`)
  }
  const tick = async () => {
    await nextTick()
    await delay(70)
  }
  await mkdir('artifacts', { recursive: true })
  const capture = (name) => {
    if (hostOnly) return
    // View bitmap caching omits compositor-backed controls and the field editor.
    // Capture the actual window so the evidence includes native text and appearance.
    execFileSync('/usr/sbin/screencapture', [
      '-x',
      '-o',
      '-l',
      String(host.window.windowNumber),
      `${process.cwd()}/artifacts/${name}.png`,
    ])
  }
  const byId = (id) => host.find(id)
  const editorOf = (id) => byId(id)?.state?.editor
  const label = (node) =>
    node.kind === 'text' ? String(node.props.text ?? node.text) : node.children.map(label).join('')
  const reveal = () => [...host.nodes].find((node) => node.props.state)
  const click = async (id) => {
    const view = byId(id)?.native
    assert.ok(view, `Missing native control ${id}`)
    assert.ok(view.window, `Detached native control ${id}`)
    assert.ok(byId(id).state.action.respondsToSelector('activate'), 'Unregistered native action')
    if (hostOnly) {
      view.performClick(null)
      await tick()
      return
    }
    host.window.makeKeyWindow()
    assert.ok(
      host.window.keyWindow && host.window.windowNumber > 0,
      'Native UI acceptance requires a WindowServer session where the app can become key; use check:host only for the separate control-action probe.',
    )
    const point = view.convertPointToView(
      { x: view.bounds.size.width / 2, y: view.bounds.size.height / 2 },
      null,
    )
    // Both events are enqueued before AppKit enters NSButton's tracking loop.
    for (const type of [NSEventType.LeftMouseDown, NSEventType.LeftMouseUp]) {
      const event =
        NSEvent.mouseEventWithTypeLocationModifierFlagsTimestampWindowNumberContextEventNumberClickCountPressure(
          type,
          point,
          0,
          NSProcessInfo.processInfo.systemUptime,
          host.window.windowNumber,
          null,
          0,
          1,
          1,
        )
      NSApplication.sharedApplication.postEventAtStart(event, false)
    }
    await tick()
  }
  const type = async (id, value) => {
    const field = editorOf(id)
    assert.ok(field, `Missing editor ${id}`)
    host.window.makeFirstResponder(field)
    const editor = field.currentEditor()
    assert.ok(editor, 'Native field editor did not become first responder')
    if (hostOnly) {
      editor.selectAll(null)
      editor.insertText(value)
    } else {
      assert.ok(
        host.window.keyWindow && host.window.windowNumber > 0,
        'Native input needs a WindowServer session',
      )
      for (const [characters, flags] of [
        ['a', NSEventModifierFlags.Command],
        ...[...value].map((char) => [char, 0]),
      ])
        for (const eventType of [NSEventType.KeyDown, NSEventType.KeyUp])
          NSApplication.sharedApplication.postEventAtStart(
            NSEvent.keyEventWithTypeLocationModifierFlagsTimestampWindowNumberContextCharactersCharactersIgnoringModifiersIsARepeatKeyCode(
              eventType,
              { x: 0, y: 0 },
              flags,
              NSProcessInfo.processInfo.systemUptime,
              host.window.windowNumber,
              null,
              characters,
              characters,
              false,
              0,
            ),
            false,
          )
    }
    await tick()
  }
  // macOS 26 observes a window that holds a text control, and the runtime then sends a
  // subclass's super call back to the subclass (#496). Observe the window on every system.
  let observer
  if (!hostOnly) {
    class WindowObserver extends NSObject {
      static {
        NativeClass(this)
      }
      observeValueForKeyPathOfObjectChangeContext() {}
    }
    observer = WindowObserver.new()
    host.window.addObserverForKeyPathOptionsContext(observer, 'title', 0, null)
  }
  await tick()
  assert.equal(host.root.native.flipped, true, 'AppKit must observe top-down coordinates')
  assert.equal(directory.entries.value.length, 3)
  if (expectRestored) {
    assert.equal(
      directory.entries.value.find((entry) => entry.id === 'garden').name,
      'AppKit community garden',
    )
    record('a fresh process restores the saved edit')
  }
  capture('directory-light')
  await type('directory-search', 'Porto')
  assert.equal(directory.query.value, 'Porto')
  assert.ok(byId('entry-garden'))
  assert.equal(byId('entry-library'), undefined)
  record('native editor updates the unchanged shared Vue search/store')
  if (!hostOnly) {
    assert.match(String(NSStringFromClass(object_getClass(host.window))), /^NSKVONotifying_/)
    // The system may observe views too. The host's own classes call super, so none may be.
    const observed = [...host.nodes]
      .map((node) => node.native)
      .filter(
        (view) =>
          view && NSStringFromClass(object_getClass(view)) !== NSStringFromClass(view.class()),
      )
      .map((view) => String(NSStringFromClass(view.class())))
    report.observedViews = observed
    assert.deepEqual(
      observed.filter((name) => !name.startsWith('NS')),
      [],
      'A host view is observed by the system, so its super calls would come back to it',
    )
    record('keys reach a focused field and the host while the system observes the window')
  }
  const field = editorOf('directory-search')
  const wide = byId('entry-garden').applied.width
  host.window.setContentSize({ width: 440, height: 520 })
  theme.setAppearance('dark')
  await tick()
  assert.equal(editorOf('directory-search'), field)
  assert.equal(field.stringValue, 'Porto')
  assert.equal(String(host.window.appearance.name), 'NSAppearanceNameDarkAqua')
  const narrow = byId('entry-garden').applied.width
  assert.ok(narrow !== wide && narrow <= 440, 'The grid lays out again for the window width')
  record('resize and theme retain the editor and search state')
  capture('directory-dark')
  if (!hostOnly) {
    host.window.setContentSize({ width: 440, height: 380 })
    await tick()
    const screen = [...host.nodes].find((node) => node.kind === 'scroll').native
    assert.equal(screen.documentView.flipped, true)
    assert.ok(screen.documentView.frame.size.height > screen.contentView.bounds.size.height)
    const wheel = async (delta) => {
      // Seed the public CGEvent with AppKit's window association and coordinates.
      // A standalone CG scroll event has windowNumber=0 and cannot be routed by NSApp.
      const mouse =
        NSEvent.mouseEventWithTypeLocationModifierFlagsTimestampWindowNumberContextEventNumberClickCountPressure(
          NSEventType.MouseMoved,
          { x: 40, y: 40 },
          0,
          NSProcessInfo.processInfo.systemUptime,
          host.window.windowNumber,
          null,
          0,
          0,
          0,
        )
      const event = mouse.CGEvent
      CGEventSetType(event, CGEventType.ScrollWheel)
      CGEventSetIntegerValueField(event, CGEventField.ScrollWheelEventIsContinuous, 1)
      CGEventSetIntegerValueField(event, CGEventField.ScrollWheelEventDeltaAxis1, delta / 10)
      CGEventSetIntegerValueField(event, CGEventField.ScrollWheelEventPointDeltaAxis1, delta)
      const wheelEvent = NSEvent.eventWithCGEvent(event)
      assert.equal(wheelEvent.windowNumber, host.window.windowNumber)
      assert.equal(wheelEvent.scrollingDeltaY, delta)
      NSApplication.sharedApplication.postEventAtStart(wheelEvent, false)
      await tick()
    }
    await wheel(-180)
    assert.ok(
      screen.contentView.bounds.origin.y > 0,
      'Native scroll-wheel input did not move the document',
    )
    await wheel(1000)
    assert.ok(screen.contentView.bounds.origin.y < 1)
    host.window.setContentSize({ width: 440, height: 520 })
    await tick()
    record('native scroll-wheel input scrolls and returns to the top after resize')
  }
  await click('entry-garden')
  assert.equal(router.currentRoute.value.path, '/entries/garden')
  await click('edit-place')
  assert.equal(router.currentRoute.value.path, '/entries/garden/edit')
  record(`${hostOnly ? 'Native actions' : 'AppKit mouse events'} open shared details/edit routes`)
  await type('place-name', 'AppKit community garden')
  failWrite()
  await click('save-place')
  assert.ok(byId('save-error'))
  assert.equal(editorOf('place-name').stringValue, 'AppKit community garden')
  record('failed async save retains the draft and renders the shared error')
  capture('edit-error')
  const releaseWrite = holdWrite()
  await click('save-place')
  assert.equal(byId('save-place').native.enabled, false)
  assert.equal(editorOf('place-name').editable, false)
  assert.equal(label(byId('save-place')), 'Saving…')
  releaseWrite()
  for (let attempt = 0; attempt < 30 && !byId('save-place').native.enabled; attempt++) await tick()
  record('pending async saves disable submission and lock the native editor')
  assert.equal(byId('save-error'), undefined)
  assert.equal(
    directory.entries.value.find((entry) => entry.id === 'garden').name,
    'AppKit community garden',
  )
  assert.equal(
    JSON.parse(await readFile(storageFile, 'utf8')).find((entry) => entry.id === 'garden').name,
    'AppKit community garden',
  )
  record('successful async save commits through the existing host storage service')
  capture('edit-saved')
  for (let attempt = 0; attempt < 40 && reveal()?.props.state !== 'open'; attempt++) await tick()
  const shown = reveal()
  assert.equal(shown?.props.state, 'open', 'The reveal settles through its Jolt playback')
  assert.equal(shown.native.layer.opacity, 1)
  const motion = host.motion(shown)
  const timed = !hostOnly && !NSWorkspace.sharedWorkspace.accessibilityDisplayShouldReduceMotion
  if (timed) {
    const playback = motion.animate('opacity', 0.2)
    playback.cancel()
    assert.equal(await playback.finished, false)
  }
  if (timed) {
    const parent = shown.native.superview
    const loop = motion.animate({ opacity: [1, 0.7] }, { duration: 400, repeat: Infinity })
    const running = () => Boolean(shown.native.layer.animationForKey('jolt.opacity'))
    try {
      assert.equal(running(), true)
      shown.native.removeFromSuperview()
      await tick()
      assert.equal(running(), false, 'Detaching the view holds its endless playback')
      parent.addSubview(shown.native)
      await tick()
      assert.equal(running(), true, 'Reattaching the same view resumes its playback')
      loop.pause()
      shown.native.removeFromSuperview()
      parent.addSubview(shown.native)
      await tick()
      assert.equal(loop.paused, true, 'An explicit pause survives reattachment')
      assert.equal(running(), false)
      loop.play()
      assert.equal(running(), true)
      record('an endless Jolt animation observes view attachment and preserves an explicit pause')
    } finally {
      loop.cancel()
      if (!shown.native.superview) parent.addSubview(shown.native)
    }
  }
  const reduced = motion.animate('opacity', 1, { reducedMotion: true })
  assert.equal(await reduced.finished, true)
  assert.equal(shown.native.layer.opacity, 1)
  record('Jolt AppKit reveal reaches its resting opacity under reduced motion')
  const interrupted = timed ? motion.animate('opacity', 0, { duration: 1500 }) : null
  await router.push('/')
  await tick()
  assert.equal(directory.query.value, 'Porto')
  assert.equal(host.nodes.has(shown), false)
  if (interrupted) assert.equal(await interrupted.finished, false)
  record('navigation releases native views, delegates and reveal playback')
  if (!hostOnly) {
    host.window.miniaturize(null)
    for (let attempt = 0; attempt < 80 && host.visible(); attempt++) await tick()
    assert.equal(host.visible(), false, 'A minimized window cannot be seen')
    host.window.deminiaturize(null)
    for (let attempt = 0; attempt < 80 && !host.visible(); attempt++) await tick()
    assert.equal(host.visible(), true, 'A restored window can be seen again')
    record('minimizing the window hides it from the host and restoring it shows it')
  }
  if (observer) host.window.removeObserverForKeyPath(observer, 'title')
  host.window.performClose(null)
  assert.equal(host.closed, true)
  assert.equal(host.nodes.size, 0)
  record('closing the window releases the Vue tree, native owners and event pump')
  await writeFile(
    `artifacts/appkit-${hostOnly ? 'host' : 'native'}-check.json`,
    JSON.stringify(report, null, 2) + '\n',
  )
}
