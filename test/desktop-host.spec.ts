import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import {
  createDesktopFilePicker,
  createDesktopFileSource,
  getDesktopFile,
} from '../packages/desktop/src/index'
import { hostAttrs } from '../packages/desktop/src/style'
import { harness } from './desktop-harness'

const Dialog = defineComponent({
  setup() {
    const open = ref(true)
    return () =>
      h('view', { identifier: 'screen', direction: 'column' }, [
        h('press', { identifier: 'opener', label: 'Open' }),
        open.value
          ? h('view', { identifier: 'dialog', direction: 'column' }, [
              h('press', { identifier: 'close', label: 'Close' }),
              h('press', { identifier: 'scrim', focusable: false }),
              h('input', { identifier: 'name', value: '' }),
              h('press', { identifier: 'off', disabled: true }),
              h('view', { identifier: 'hidden', hidden: true }, [
                h('press', { identifier: 'gone' }),
              ]),
              h('view', { identifier: 'list', direction: 'column' }, [
                h('press', { identifier: 'first' }),
                h('press', { identifier: 'second' }),
              ]),
              h('press', { identifier: 'confirm', label: 'Confirm' }),
            ])
          : null,
      ])
  },
})

describe('desktop files', () => {
  it('turns the paths the dialog returns into files the selection owns', async () => {
    const { host, log } = harness()
    const folder = mkdtempSync(join(tmpdir(), 'mavis-files-'))
    const photo = join(folder, 'photo.PNG')
    const notes = join(folder, 'notes')
    writeFileSync(photo, 'abc')
    writeFileSync(notes, 'hello')
    const picker = createDesktopFilePicker(host)
    const live = { cancelled: false, onCancel: () => () => {} }

    log.files = null
    expect(await picker.pick({ multiple: true, accept: ['image/*'] }, live)).toBeNull()
    expect(log.requests).toEqual([{ multiple: true, accept: ['image/*'] }])

    log.files = [photo, notes]
    const [first, second] = (await picker.pick({ multiple: true, accept: [] }, live))!
    expect([first!.name, first!.size, first!.type]).toEqual(['photo.PNG', 3, 'image/png'])
    expect([second!.name, second!.size, second!.type]).toEqual(['notes', 5, undefined])
    expect(getDesktopFile(first!.handle)).toEqual({
      path: photo,
      name: 'photo.PNG',
      size: 3,
      type: 'image/png',
    })
    expect(await first!.preview!()).toBe(photo)
    expect(await second!.preview!()).toBeUndefined()
    first!.release()
    expect(() => getDesktopFile(first!.handle)).toThrow('unavailable or has been released')
    expect(await first!.preview!()).toBeUndefined()

    expect(
      await picker.pick({ multiple: false, accept: [] }, { ...live, cancelled: true }),
    ).toBeNull()
    const dropped = await createDesktopFileSource([join(folder, 'missing.pdf')]).pick(
      { multiple: true, accept: [] },
      live,
    )
    expect([dropped![0]!.name, dropped![0]!.size, dropped![0]!.type]).toEqual([
      'missing.pdf',
      undefined,
      'application/pdf',
    ])
    rmSync(folder, { recursive: true })
  })
})

describe('desktop host keyboard', () => {
  it('lists the controls of a subtree that take the keyboard, in reading order', async () => {
    const { host, mount, find } = harness()
    await mount(Dialog)
    expect(host.tabStops(find('dialog')).map((node) => node.props.identifier)).toEqual([
      'close',
      'name',
      'first',
      'second',
      'confirm',
    ])
  })

  it('keeps Tab inside a scope, reports Escape and gives the keyboard back', async () => {
    const { host, mount, find, log, key, settle } = harness()
    await mount(Dialog)
    host.backend.focus(find('opener'))
    expect(key('Tab')).toBe(false)
    let escaped = 0
    const release = host.focusScope(find('dialog'), { onEscape: () => escaped++ })
    await settle()
    expect(log.focused).toBe(find('close'))

    expect(key('Tab')).toBe(true)
    expect(log.focused).toBe(find('name'))
    key('Tab')
    key('Tab')
    key('Tab')
    expect(log.focused).toBe(find('confirm'))
    key('Tab')
    expect(log.focused).toBe(find('close'))
    key('Tab', { shift: true })
    expect(log.focused).toBe(find('confirm'))
    // A key with Command or Control is a shortcut of the application, not a move of the focus.
    expect(key('Tab', { mod: true })).toBe(false)
    expect(key('a')).toBe(false)

    expect(key('Escape')).toBe(true)
    expect(escaped).toBe(1)
    release()
    expect(log.focused).toBe(find('opener'))
    expect(key('Escape')).toBe(false)
    release()
  })

  it('starts a scope on the control it is given and nests scopes', async () => {
    const { host, mount, find, log, key, settle } = harness()
    await mount(Dialog)
    const closed: string[] = []
    const outer = host.focusScope(find('dialog'), {
      initial: () => find('confirm'),
      onEscape: () => closed.push('dialog'),
    })
    await settle()
    expect(log.focused).toBe(find('confirm'))
    const inner = host.focusScope(find('list'), { onEscape: () => closed.push('list') })
    await settle()
    expect(log.focused).toBe(find('first'))
    key('Tab')
    key('Tab')
    expect(log.focused).toBe(find('first'))
    key('Escape')
    inner()
    expect(log.focused).toBe(find('confirm'))
    key('Escape')
    expect(closed).toEqual(['list', 'dialog'])
    // The control that opened a scope may be gone when it ends.
    outer()
    expect(log.focused).toBeNull()
  })

  it('asks the latest key listener first and stops at the one that keeps the key', async () => {
    const { host, mount, find, key } = harness()
    await mount(Dialog)
    const seen: string[] = []
    const first = host.onKey((event) => {
      seen.push(`first ${event.key}`)
    })
    const second = host.onKey((event) => {
      seen.push(`second ${event.key}`)
      return event.key === 'ArrowDown'
    })
    let escaped = 0
    host.focusScope(find('dialog'), { onEscape: () => escaped++ })
    expect(key('ArrowDown')).toBe(true)
    expect(key('Escape')).toBe(true)
    expect(seen).toEqual(['second ArrowDown', 'second Escape', 'first Escape'])
    expect(escaped).toBe(1)
    second()
    first()
    key('ArrowDown')
    expect(seen).toHaveLength(3)
  })

  it('names the window and adds commands through the backend', async () => {
    const { host, mount, log } = harness()
    await mount(Dialog)
    host.backend.title('Places')
    expect(log.title).toBe('Places')
    const remove = host.backend.menu('View', [{ label: 'Reload', shortcut: 'mod+r', action() {} }])
    expect(log.menus.map((menu) => menu.name)).toEqual(['View'])
    remove()
    expect(log.menus).toEqual([])
  })

  it('accepts a context click on a view and keys on an input', async () => {
    const { mount, find } = harness()
    const seen: unknown[] = []
    await mount(
      defineComponent({
        setup: () => () =>
          h('view', { identifier: 'row', onContext: (at: unknown) => seen.push(at) }, [
            h('input', {
              identifier: 'field',
              value: '',
              onKey: (event: { key: string }) => seen.push(event.key),
            }),
          ]),
      }),
    )
    find('row').props.onContext({ x: 4, y: 6 })
    find('field').props.onKey({ key: 'ArrowDown' })
    expect(seen).toEqual([{ x: 4, y: 6 }, 'ArrowDown'])
  })
})

describe('desktop host attributes', () => {
  it('leaves out what the component was not given, so it does not erase its own name', () => {
    const own = { label: 'Search places', identifier: 'search' }
    expect({ ...own, ...hostAttrs('MSearchBar', {}, {}) }).toEqual(own)
    expect(hostAttrs('MText', { accessibilityLabel: 'Total' }, { testId: 'total' })).toEqual({
      label: 'Total',
      identifier: 'total',
    })
  })
})
