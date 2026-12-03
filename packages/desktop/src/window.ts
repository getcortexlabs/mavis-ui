import {
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  toValue,
  watch,
  type MaybeRefOrGetter,
} from 'vue'
import { useDesktopHost } from './context.js'
import type { DesktopHost } from './host.js'
import type { MenuCommand } from './node.js'

interface Titles {
  claims: { text: string | undefined }[]
  route?: string
  name?: string
}
const titles = new WeakMap<DesktopHost, Titles>()
const titlesOf = (host: DesktopHost) => {
  let state = titles.get(host)
  if (!state) titles.set(host, (state = { claims: [] }))
  return state
}

/** The screen mounted last names the window; then the route, then the application. */
function showTitle(host: DesktopHost) {
  if (host.closed) return
  const state = titlesOf(host)
  const claim = [...state.claims].reverse().find((each) => each.text)
  const text = claim?.text ?? state.route ?? state.name
  if (text !== undefined) host.backend.title(text)
}

/** @internal What the router adapter knows: the title of the route and the application's name. */
export function setWindowTitles(host: DesktopHost, titles: { route?: string; name?: string }) {
  Object.assign(titlesOf(host), titles)
  showTitle(host)
}

/**
 * While the calling component is mounted, the window shows this title. The one mounted last
 * wins; when it goes away the window shows the previous one, then the title of the route.
 */
export function useWindowTitle(title: MaybeRefOrGetter<string | undefined>) {
  const host = useDesktopHost()
  const claim = { text: undefined as string | undefined }
  const { claims } = titlesOf(host)
  const hold = () => {
    if (!claims.includes(claim)) claims.push(claim)
    showTitle(host)
  }
  const leave = () => {
    const index = claims.indexOf(claim)
    if (index < 0) return
    claims.splice(index, 1)
    showTitle(host)
  }
  watch(
    () => toValue(title),
    (text) => {
      claim.text = text?.trim() || undefined
      if (claims.includes(claim)) showTitle(host)
    },
    { immediate: true },
  )
  hold()
  onActivated(hold)
  onDeactivated(leave)
  onBeforeUnmount(leave)
}

const modifiers = ['mod', 'shift', 'alt']
const portableKey = /^(?:[a-z0-9]|f(?:[1-9]|1\d|2[0-4])|enter|escape|space|tab)$/

/**
 * A shortcut both hosts read the same way: `mod`, `shift` and `alt` with a letter, a digit, F1 to
 * F24, `enter`, `escape`, `space` or `tab`. `mod` is Command on the Mac and Control on Windows.
 */
export function checkShortcut(value: string) {
  const parts = value.toLowerCase().split('+')
  const key = parts.pop()!
  if (
    !portableKey.test(key) ||
    parts.some((part) => !modifiers.includes(part)) ||
    new Set(parts).size !== parts.length
  )
    throw new TypeError(
      `"${value}" is not a shortcut both desktop hosts read: use mod, shift and alt with a letter, a digit, F1 to F24, enter, escape, space or tab.`,
    )
  return [...modifiers.filter((part) => parts.includes(part)), key].join('+')
}

interface Entry {
  commands: readonly MenuCommand[]
  portable: boolean
}
interface Menu {
  entries: Entry[]
  remove?: () => void
}
const menus = new WeakMap<DesktopHost, Map<string, Menu>>()

function rebuild(host: DesktopHost, name: string) {
  const all = menus.get(host)!
  const menu = all.get(name)
  if (!menu) return
  menu.remove?.()
  menu.remove = undefined
  if (!menu.entries.length) {
    all.delete(name)
    return
  }
  const commands = menu.entries.flatMap((entry) => entry.commands)
  if (!commands.length || host.closed) return
  menu.remove = host.backend.menu(
    name,
    commands.map((command) => ({
      label: command.label,
      shortcut: command.shortcut,
      disabled: command.disabled,
      action: () => command.action(),
    })),
  )
}

const shortcutOf = (entry: Entry, shortcut: string) =>
  entry.portable ? checkShortcut(shortcut) : shortcut.toLowerCase()

function check(host: DesktopHost, entry: Entry, commands: readonly MenuCommand[]) {
  const taken = new Map<string, string>()
  for (const [, menu] of menus.get(host) ?? [])
    for (const other of menu.entries)
      if (other !== entry)
        for (const command of other.commands)
          if (command.shortcut) taken.set(shortcutOf(other, command.shortcut), command.label)
  for (const command of commands) {
    if (typeof command.label !== 'string' || !command.label.trim())
      throw new TypeError('A desktop command needs a label.')
    if (typeof command.action !== 'function')
      throw new TypeError(`The command "${command.label}" needs an action.`)
    if (!command.shortcut) continue
    const shortcut = shortcutOf(entry, command.shortcut)
    const owner = taken.get(shortcut)
    if (owner !== undefined)
      throw new RangeError(
        `"${command.label}" and "${owner}" both use ${shortcut}; a shortcut reaches one command.`,
      )
    taken.set(shortcut, command.label)
  }
}

export interface DesktopCommands {
  /** Replaces the commands, keeping their place in the menu. */
  update(commands: readonly MenuCommand[]): void
  remove(): void
}

/** @internal `portable: false` lets the router adapter use the Mac's own `[` and `]`. */
export function addCommands(
  host: DesktopHost,
  name: string,
  commands: readonly MenuCommand[],
  portable = true,
): DesktopCommands {
  if (typeof name !== 'string' || !name.trim())
    throw new TypeError('Desktop commands need the name of their menu.')
  let all = menus.get(host)
  if (!all) menus.set(host, (all = new Map()))
  let menu = all.get(name)
  if (!menu) all.set(name, (menu = { entries: [] }))
  const entry: Entry = { commands: [], portable }
  check(host, entry, commands)
  entry.commands = [...commands]
  menu.entries.push(entry)
  rebuild(host, name)
  let removed = false
  return {
    update(next) {
      if (removed) return
      check(host, entry, next)
      entry.commands = [...next]
      rebuild(host, name)
    },
    remove() {
      if (removed) return
      removed = true
      const current = menus.get(host)?.get(name)
      if (!current) return
      current.entries.splice(current.entries.indexOf(entry), 1)
      rebuild(host, name)
    },
  }
}

/**
 * Commands of the application, under the name of a menu. On the Mac they are items of that menu
 * in the menu bar, with their shortcuts; Windows has no menu bar in this host, so there a command
 * is reached by its shortcut. Commands declared under the same name share one menu.
 */
export function addDesktopCommands(
  host: DesktopHost,
  menu: string,
  commands: readonly MenuCommand[],
): DesktopCommands {
  return addCommands(host, menu, commands)
}

/** The commands exist while the calling component is mounted, and follow the values they read. */
export function useDesktopCommands(
  menu: string,
  commands: MaybeRefOrGetter<readonly MenuCommand[]>,
) {
  const host = useDesktopHost()
  let added: DesktopCommands | undefined
  const add = () => {
    added ??= addDesktopCommands(host, menu, toValue(commands))
  }
  const remove = () => {
    added?.remove()
    added = undefined
  }
  watch(
    () => toValue(commands),
    (next) => added?.update(next),
    { deep: true },
  )
  add()
  onActivated(add)
  onDeactivated(remove)
  onBeforeUnmount(remove)
}
