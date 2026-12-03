import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
const runCapture = promisify(execFile)
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { createRequire } from 'node:module'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

export default async function check({ host, application, storageFile, directory, router, theme }) {
  const checks = []
  const record = (name) => {
    checks.push(name)
    console.log(name)
  }
  const tick = () => delay(150)
  const capture = async (name) => {
    const output = resolve(dirname(process.env.MAVIS_DESKTOP_REPORT), `${name}.png`)
    await mkdir(dirname(output), { recursive: true })
    if (offscreen) {
      // Nothing is on screen to photograph, so AppKit draws the views into a bitmap.
      const view = host.window.contentView
      view.layoutSubtreeIfNeeded()
      view.displayIfNeeded()
      const bitmap = view.bitmapImageRepForCachingDisplayInRect(view.bounds)
      view.cacheDisplayInRectToBitmapImageRep(view.bounds, bitmap)
      bitmap
        .representationUsingTypeProperties(NSBitmapImageFileType.PNG, {})
        .writeToFileAtomically(output, true)
    } else if (windows) {
      // Wait for XAML to finish rendering, not only for measured layout/events.
      const bitmap = new api.UI.Xaml.Media.Imaging.RenderTargetBitmap()
      await runtime.awaitWithPump(runtime.toPromise(bitmap.RenderAsync(host.root.native)), 10000)
      await delay(250)
      await runCapture('pwsh', [
        '-NoProfile',
        '-File',
        resolve(dirname(fileURLToPath(import.meta.url)), 'capture-desktop-window.ps1'),
        '-WindowHandle',
        String(host.window.hwnd),
        '-Output',
        output,
        '-ExpectedBackground',
        name === 'dark' ? '#15121C' : '#FAF7FA',
      ])
    } else
      await runCapture('/usr/sbin/screencapture', [
        '-x',
        '-o',
        '-l',
        String(host.window.windowNumber),
        output,
      ])
  }
  const byId = (id) => host.find(id)
  /** What a control says: its own text or the text of the labels inside it. */
  const label = (node) =>
    node.kind === 'text' ? String(node.props.text ?? node.text) : node.children.map(label).join('')
  const windows = process.platform === 'win32'
  // A Mac someone is using: the app runs with no window on screen.
  const offscreen = process.env.MAVIS_DESKTOP_OFFSCREEN === '1'
  const runtime = windows
    ? createRequire(resolve(process.cwd(), 'package.json'))('@nativescript/windows-napi')
    : null
  const api = runtime?.Windows
  async function click(id) {
    const node = byId(id)
    assert(node?.native, `Missing native control ${id}`)
    if (windows) {
      const peer = new api.UI.Xaml.Automation.Peers.ButtonAutomationPeer(node.native)
      peer.GetPattern(api.UI.Xaml.Automation.Peers.PatternInterface.Invoke).Invoke()
    } else node.native.performClick(null)
    await tick()
  }
  const reveal = () => [...host.nodes].find((entry) => entry.props.state)
  async function checkReveal() {
    for (let i = 0; i < 40 && reveal()?.props.state !== 'open'; i++) await delay(100)
    const node = reveal()
    assert.equal(node?.props.state, 'open', 'The mounted reveal settles through its Jolt playback')
    assert.equal(windows ? node.native.Opacity : node.native.layer.opacity, 1)
    record('Saved reveal completes native opacity playback')
  }
  async function type(id, value) {
    const node = byId(id)
    const field = node?.state?.editor
    assert(field, `Missing native editor ${id}`)
    if (windows) field.Text = value
    else {
      host.window.makeFirstResponder(field)
      const editor = field.currentEditor()
      assert(editor, 'Native text editor owns focus')
      editor.selectAll(null)
      editor.insertText(value)
    }
    await tick()
  }
  try {
    await tick()
    if (offscreen) record('Generated native tree is mounted off screen')
    else {
      assert(host.window.visible)
      record('Generated native window is visible')
    }
    const field = byId(directory ? 'directory-search' : 'project-name').state.editor
    assert(windows ? field.ActualWidth > 0 : field.frame.size.width > 0)
    record('Generated native input has measured geometry')
    if (windows) {
      const geometry = [...host.nodes]
        .filter((n) => n.native)
        .map((n) => ({
          kind: n.kind,
          id: n.props.identifier,
          parent: n.parent?.kind,
          width: n.native.Width,
          height: n.native.Height,
          actualWidth: n.native.ActualWidth,
          actualHeight: n.native.ActualHeight,
          visibility: n.native.Visibility,
          opacity: n.native.Opacity,
          children: n.state?.content?.Children?.Size,
          point: n.native.TransformToVisual(host.root.native).TransformPoint({ X: 0, Y: 0 }),
        }))
      await mkdir(dirname(process.env.MAVIS_DESKTOP_REPORT), { recursive: true })
      await writeFile(
        resolve(dirname(process.env.MAVIS_DESKTOP_REPORT), 'geometry.json'),
        JSON.stringify(geometry, null, 2),
      )
      console.log('Native geometry', JSON.stringify(geometry))
    }
    if (process.env.MAVIS_DESKTOP_CAPTURE) await capture('initial')
    if (directory) {
      assert(byId('entry-library'))
      await type('directory-search', 'Library')
      assert.equal(directory.query.value, 'Library')
      assert.equal(
        [...host.nodes].filter((node) => String(node.props.identifier ?? '').startsWith('entry-'))
          .length,
        1,
      )
      record('Native input filters shared Directory state')
      await click('entry-library')
      assert.equal(router.currentRoute.value.path, '/entries/library')
      await click('edit-place')
      assert.equal(router.currentRoute.value.path, '/entries/library/edit')
      record('Native buttons navigate shared routes')
      await type('place-name', 'Native desktop library')
      await click('save-place')
      for (
        let i = 0;
        i < 30 && !directory.entries.value.some((e) => e.name === 'Native desktop library');
        i++
      )
        await tick()
      assert(directory.entries.value.some((e) => e.name === 'Native desktop library'))
      assert((await readFile(storageFile, 'utf8')).includes('Native desktop library'))
      record('Native editing commits through the host persistence service')
      await checkReveal()
      await router.push('/')
      await tick()
      await type('directory-search', '')
      assert(byId('entry-library'))
      record('Navigation remounts the native screen without stale input state')
    } else {
      await type('project-name', 'Native desktop project')
      assert.equal(
        windows ? byId('greeting').native.Text : byId('greeting').native.stringValue,
        'Native desktop project',
      )
      record('Native input updates shared Vue state')
      const [first, second] = [byId('increment'), byId('save-project')].map((node) => node.applied)
      assert(first.width < second.width && first.x + first.width <= second.x)
      record('A row sizes each button from its label instead of dividing the width')
      await click('increment')
      assert.equal(label(byId('increment')), 'Count 1')
      record('Native button updates shared Vue state')
      await click('save-project')
      for (let i = 0; i < 30 && !reveal(); i++) await tick()
      assert.equal(await readFile(storageFile, 'utf8'), 'Native desktop project')
      record('Native save action writes through the application service')
      await checkReveal()
    }
    theme.setAppearance('dark')
    await tick()
    if (windows) assert.equal(host.root.native.RequestedTheme, api.UI.Xaml.ElementTheme.Dark)
    else assert.equal(String(host.window.appearance.name), 'NSAppearanceNameDarkAqua')
    record('Native dark appearance applied')
    if (process.env.MAVIS_DESKTOP_CAPTURE) await capture('dark')
    host.close()
    await tick()
    assert.equal(host.closed, true)
    assert.equal(host.nodes.size, 0)
    record('Closing unmounts the Vue tree and releases native listeners')
    await mkdir(resolve(process.env.MAVIS_DESKTOP_REPORT, '..'), { recursive: true })
    await writeFile(
      process.env.MAVIS_DESKTOP_REPORT,
      JSON.stringify(
        {
          platform: process.platform,
          input: offscreen
            ? 'native control events with no window on screen'
            : 'native control events; not physical pointer acceptance',
          checks,
        },
        null,
        2,
      ),
    )
  } finally {
    if (!host.closed) {
      application.unmount()
      host.close()
      host.stop()
    }
  }
}
