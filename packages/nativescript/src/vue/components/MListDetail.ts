import {
  defineComponent,
  h,
  inject,
  mergeProps,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  registerElement,
  watch,
  type SlotsType,
  type VNode,
} from 'nativescript-vue'
import { isAndroid, type EventData, type ScrollView, type View } from '@nativescript/core'
import { animate, reducedMotion, set } from '@rafaelaugusto/jolt'
import {
  listDetailEntrance,
  nonNegative,
  positiveSize,
  type ListDetailKey,
  type ListDetailPane,
} from '@getcortexlabs/mavis-core'
import {
  listDetailEmits,
  listDetailProps,
  useListDetail,
  useMavisTheme,
  type ListDetailDetailScope,
  type ListDetailEmptyScope,
  type ListDetailHost,
  type ListDetailListScope,
} from '@getcortexlabs/mavis-core/vue'
import { MavisScreenScroll } from '../../native/screen-scroll'
import { watchBack } from '../../native/sheet'
import { notifyAccessibilityLayout } from '../../native/accessibility-layout'
import { focusedView, useNativeViewAttrs } from '../accessibility.js'
import { screenCovered } from '../layers.js'
import { systemBackKey } from '../system-back.js'
import { MColumn, MRow } from './layout.js'
import { MButton } from './MButton.js'

// The panes keep the screen's keyboard avoidance: a focused editor stays above the keyboard.
registerElement('MavisListDetailScroll', () => MavisScreenScroll, { viewFlags: 2 })

const empty = Symbol('empty')
const marker = 'data-mavis-focus-key'
type Marked = View & { [marker]?: string; dismissSoftInput?(): void }

function within(view: View | undefined, ancestor: View | undefined) {
  for (let node = view; node && ancestor; node = node.parent as View | undefined)
    if (node === ancestor) return true
  return false
}
function descendants(root: View | undefined, visit: (view: View) => boolean | void) {
  if (!root) return
  const walk = (view: View): boolean => {
    if (visit(view)) return true
    let found = false
    view.eachChildView((child) => {
      found = walk(child)
      return !found
    })
    return found
  }
  walk(root)
}
function keyboardFocus(root: View): View | undefined {
  let found: View | undefined
  descendants(root, (view) => {
    const own = isAndroid
      ? view.android?.hasFocus?.() && !view.android?.getFocusedChild?.()
      : view.ios?.isFirstResponder
    if (own) found = view
    return Boolean(own)
  })
  return found
}
function accessibilityFocus(view: View) {
  view.focus()
  if (isAndroid) view.android?.performAccessibilityAction(64, null)
  else notifyAccessibilityLayout(view)
}

/**
 * A list and the detail of its selected record. Both panes stay laid out in one cell or side by
 * side, so the detail keeps one owner and the list its scroll offset; a hidden pane takes no
 * touch, keyboard or accessibility focus. A stack answers the system back while it shows a detail.
 */
export const MListDetail = defineComponent({
  name: 'MListDetail',
  inheritAttrs: false,
  props: listDetailProps,
  emits: listDetailEmits,
  slots: Object as SlotsType<{
    list?: (scope: ListDetailListScope) => VNode[]
    detail?: (scope: ListDetailDetailScope) => VNode[]
    empty?: (scope: ListDetailEmptyScope) => VNode[]
  }>,
  setup(props, { attrs, slots, emit }) {
    const { theme } = useMavisTheme()
    const nativeAttrs = useNativeViewAttrs({ id: props.id })
    const state = useListDetail(props, emit)
    const claimBack = inject(systemBackKey, undefined)
    const covered = inject(screenCovered, () => false)
    let root: View | undefined
    let list: ScrollView | undefined
    let detail: View | undefined
    let content: View | undefined
    let bar: View | undefined
    let loaded = false
    let active = true
    let releaseBack = () => {}
    const waits = new Set<() => void>()
    const rtl = () => props.direction === 'rtl'

    const owns = () =>
      loaded && active && state.layout.value === 'stack' && props.selected !== null && !covered()
    function claim() {
      releaseBack()
      releaseBack = () => {}
      if (!owns()) return
      // Core's own navigation honors a cancelled press; a router that owns back asks claimants.
      const offPress = watchBack((event) => {
        if (event.cancel || !owns()) return
        event.cancel = true
        state.back()
      })
      const offClaim = claimBack?.({ owns, back: state.back }) ?? (() => {})
      releaseBack = () => {
        offPress()
        offClaim()
      }
    }
    watch([state.layout, () => props.selected], claim)
    onDeactivated(() => {
      active = false
      claim()
    })
    onActivated(() => {
      active = true
      claim()
    })

    function afterLayout(view: View, run: () => void) {
      const cancel = () => {
        waits.delete(cancel)
        view.off('layoutChanged', finish)
        clearTimeout(timer)
      }
      const finish = () => {
        cancel()
        if (view.isLoaded) run()
      }
      waits.add(cancel)
      view.on('layoutChanged', finish)
      // A pane whose size did not change reports no layout; its rows are already in place.
      const timer = setTimeout(finish, 120)
    }
    function rows(key?: string) {
      const found: Marked[] = []
      descendants(list, (view) => {
        const own = (view as Marked)[marker]
        if (own !== undefined && (key === undefined || own === key)) found.push(view as Marked)
        return key !== undefined && found.length > 0
      })
      return found
    }
    function rowFor(key: ListDetailKey | null | undefined): View | undefined {
      if (key === null || key === undefined) return undefined
      const registered = state.rowOf(key) as
        { $el?: { nativeView?: View }; nativeView?: View } | undefined
      const view = registered?.$el?.nativeView ?? registered?.nativeView
      return view?.isLoaded ? view : rows(String(key))[0]
    }
    const control = (view: View) => {
      let found: View | undefined
      descendants(view, (child) => {
        if (child.accessible && ['button', 'link'].includes(String(child.accessibilityRole)))
          found = child
        return Boolean(found)
      })
      return found ?? view
    }

    const host: ListDetailHost = {
      focused() {
        const page = root?.page
        const current = page && (keyboardFocus(page) ?? focusedView(page))
        if (within(current, list)) return 'list'
        if (within(current, detail)) return 'detail'
        return null
      },
      anchor() {
        if (!list?.isLoaded) return undefined
        let cut: { key: string; offset: number } | undefined
        for (const row of rows()) {
          const top = row.getLocationRelativeTo(list)?.y
          if (top === undefined || top + row.getActualSize().height <= 1) continue
          if (top >= -1) return { key: row[marker]!, offset: top }
          cut ??= { key: row[marker]!, offset: top }
        }
        return cut
      },
      restore(anchor) {
        const view = list
        if (!view) return
        const { key, offset } = anchor as { key: string; offset: number }
        afterLayout(view, () => {
          const row = rows(key)[0]
          const top = row?.getLocationRelativeTo(view)?.y
          if (top === undefined) return
          view.scrollToVerticalOffset(Math.max(0, view.verticalOffset + top - offset), false)
        })
      },
      focus(pane, key) {
        const page = root?.page
        const editor = page && (keyboardFocus(page) as Marked | undefined)
        const target =
          pane === 'detail' ? detail : (rowFor(key) ?? rows()[0] ?? (list as View | undefined))
        if (editor && !within(editor, target)) editor.dismissSoftInput?.()
        if (!target?.isLoaded) return
        if (pane === 'list') return accessibilityFocus(target === list ? target : control(target))
        let heading: View | undefined
        descendants(content, (view) => {
          if (view.accessibilityRole === 'header') heading = view
          return Boolean(heading)
        })
        accessibilityFocus(heading ?? (bar ? control(bar) : target))
      },
      enter(pane: ListDetailPane) {
        const view = pane === 'detail' ? detail : list
        if (!view?.isLoaded || reducedMotion()) return undefined
        const { keyframes, transition } = listDetailEntrance(theme.value, pane, rtl())
        const playback = animate(view, keyframes, transition)
        return {
          stop() {
            playback.stop()
            if (view.isLoaded) set(view, { x: 0, opacity: 1 })
          },
        }
      },
      release() {
        for (const cancel of [...waits]) cancel()
        releaseBack()
        releaseBack = () => {}
      },
    }
    state.attach(host)
    onBeforeUnmount(() => {
      loaded = false
      host.release()
    })

    return () => {
      state.check()
      const { colors } = theme.value
      const layout = state.layout.value
      const visible = state.panes.value
      const split = layout === 'split'
      const selected = props.selected
      const width = props.listWidth
      const columns = split ? (rtl() ? `*,${width}` : `${width},*`) : '*'
      const divider = rtl() ? 'borderLeftWidth' : 'borderRightWidth'
      return h(
        'GridLayout',
        mergeProps(
          {
            columns,
            rows: '*',
            height: props.height === undefined ? undefined : positiveSize(props.height, 'height'),
            flexGrow: nonNegative(props.grow, 'grow'),
            backgroundColor: colors.background,
            accessibilityLabel: props.label,
            onLoaded: (event: EventData) => {
              root = event.object as View
              loaded = true
              state.measure(root.getActualSize().width)
              claim()
            },
            onLayoutChanged: (event: EventData) =>
              state.measure((event.object as View).getActualSize().width),
            onUnloaded: () => {
              loaded = false
              claim()
            },
          },
          nativeAttrs(),
          attrs,
        ),
        [
          h(
            'MavisListDetailScroll',
            {
              key: 'list',
              row: 0,
              col: split && rtl() ? 1 : 0,
              visibility: visible.list ? 'visible' : 'hidden',
              isUserInteractionEnabled: visible.list,
              accessibilityLabel: props.listLabel,
              iosOverflowSafeArea: false,
              [divider]: split ? 1 : 0,
              borderColor: colors.border,
              onLoaded: (event: EventData) => {
                list = event.object as ScrollView
              },
            },
            [
              h(MColumn, {}, () =>
                slots.list?.({ selected, layout, select: state.select, row: state.row }),
              ),
            ],
          ),
          h(
            'GridLayout',
            {
              key: 'detail',
              row: 0,
              col: split && !rtl() ? 1 : 0,
              rows: 'auto,*',
              visibility: visible.detail ? 'visible' : 'hidden',
              isUserInteractionEnabled: visible.detail,
              accessibilityLabel: props.detailLabel,
              backgroundColor: colors.background,
              onLoaded: (event: EventData) => {
                detail = event.object as View
              },
            },
            [
              split
                ? null
                : h(
                    MRow,
                    {
                      row: 0,
                      paddingX: 'sm',
                      paddingY: 'xs',
                      onLoaded: (event: EventData) => {
                        bar = event.object as View
                      },
                      onUnloaded: () => {
                        bar = undefined
                      },
                    },
                    () =>
                      h(MButton, {
                        text: props.backLabel,
                        icon: rtl() ? 'arrow-right' : 'arrow-left',
                        variant: 'ghost',
                        size: 'sm',
                        onClick: state.back,
                      }),
                  ),
              h(
                'MavisListDetailScroll',
                {
                  row: 1,
                  iosOverflowSafeArea: false,
                  onLoaded: (event: EventData) => {
                    content = event.object as View
                  },
                },
                [
                  h(MColumn, { key: selected ?? empty }, () =>
                    selected === null
                      ? slots.empty?.({ layout })
                      : slots.detail?.({ selected, layout, back: state.back }),
                  ),
                ],
              ),
            ],
          ),
        ],
      )
    }
  },
})
