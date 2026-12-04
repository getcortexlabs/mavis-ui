import { GlassDialPanel } from './GlassDialPanel.js'
import { ChromeGlass } from './ChromeGlass.js'
import { animate } from '@rafaelaugusto/jolt'
import {
  computed,
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  nextTick,
  onBeforeUnmount,
  provide,
  ref,
  shallowRef,
  watch,
  type PropType,
  type VNodeChild,
} from 'nativescript-vue'
import { isAndroid, ScrollView, type EventData, type View } from '@nativescript/core'
import {
  placePopover,
  resolveSpace,
  overlayMotion,
  overlayOriginFraction,
  type PopoverCloseReason,
} from '@getcortexlabs/mavis-core'
import {
  popoverProps,
  popoverTriggerGlyph,
  useCachedActivity,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useLayerHost } from '../layers.js'
import { systemBackKey } from '../system-back.js'
import { contentInsets, safeAreaOf, setModal, watchBack } from '../../native/sheet'
import { notifyAccessibilityLayout } from '../../native/accessibility-layout'
import { MButton } from './MButton.js'
import { MColumn } from './layout.js'

// The glass dial uses the same placement, dismissal and focus ownership as a popover.
function createPopover(glassDial = false) {
  return defineComponent({
    name: glassDial ? 'MGlassDialPopover' : 'MPopover',
    inheritAttrs: false,
    props: popoverProps,
    emits: {
      'update:open': (_open: boolean) => true,
      close: (_reason: PopoverCloseReason) => true,
      opened: () => true,
    },
    setup(props, { attrs, slots, emit }) {
      const glyph = inject(popoverTriggerGlyph, undefined)
      provide(popoverTriggerGlyph, undefined)
      const host = useLayerHost('MPopover')
      const { theme } = useMavisTheme()
      const active = useCachedActivity()
      const requested = computed(() => props.open && !props.disabled && active.value)
      const presented = ref(requested.value)
      const dial = shallowRef<{ toggle(open: boolean): Promise<unknown> }>()
      let presentation: View | undefined
      let playback: ReturnType<typeof animate> | undefined
      let revision = 0
      watch(requested, (open) => {
        const token = ++revision
        if (presentation) {
          presentation.accessibilityHidden = !open
          setModal(presentation, open)
        }
        const recipe = overlayMotion(theme.value)
        if (open) {
          presented.value = true
          if (glassDial) void dial.value?.toggle(true)
          else if (presentation)
            playback = animate(presentation, { opacity: 1, scale: 1 }, recipe.enter)
        } else if (presentation?.isLoaded && active.value) {
          // Shrink back toward the trigger the panel grew out of.
          const finished = glassDial
            ? (dial.value?.toggle(false) ?? Promise.resolve())
            : (playback = animate(presentation, recipe.to, recipe.leave)).finished
          void finished.then(() => {
            if (token === revision) presented.value = false
          })
        } else presented.value = false
      })
      const anchor = shallowRef<{ nativeView: View }>()
      const trigger = shallowRef<{ $el?: { nativeView?: View } }>()
      const provides =
        (getCurrentInstance() as { provides?: Record<PropertyKey, unknown> } | null)?.provides ?? {}
      const claimBack = inject(systemBackKey, undefined)
      let releaseBack = () => {}
      let releaseClaim = () => {}
      const scrollParents = new Map<View, { x: number; y: number } | undefined>()
      function close(reason: PopoverCloseReason) {
        if (!props.open) return
        emit('update:open', false)
        emit('close', reason)
      }
      let reposition: (() => void) | undefined
      const scrolled = (event: EventData) => {
        const parent = event.object as View
        if (parent instanceof ScrollView) {
          const previous = scrollParents.get(parent)
          const x = parent.horizontalOffset
          const y = parent.verticalOffset
          // Android may report the current offset again when the overlay takes focus.
          if (previous?.x === x && previous.y === y) return
          scrollParents.set(parent, { x, y })
        }
        if (slots.anchor) reposition?.()
        else close('program')
      }
      function cleanup() {
        releaseBack()
        releaseClaim()
        releaseBack = releaseClaim = () => {}
        for (const parent of scrollParents.keys()) parent.off('scroll', scrolled)
        scrollParents.clear()
      }
      watch(
        requested,
        (value) => {
          cleanup()
          if (!value) {
            void nextTick(() => {
              if (active.value && !props.open) trigger.value?.$el?.nativeView?.focus()
            })
            return
          }
          const back = () => close('back')
          releaseBack = watchBack((event) => {
            event.cancel = true
            back()
          })
          releaseClaim = claimBack?.({ owns: () => requested.value, back }) ?? (() => {})
          for (
            let parent = anchor.value?.nativeView.parent as View | undefined;
            parent;
            parent = parent.parent as View | undefined
          ) {
            scrollParents.set(
              parent,
              parent instanceof ScrollView
                ? { x: parent.horizontalOffset, y: parent.verticalOffset }
                : undefined,
            )
            parent.on('scroll', scrolled)
          }
        },
        { immediate: true },
      )
      watch(
        () => active.value && !props.disabled,
        (value) => {
          if (!value && props.open) close('program')
        },
      )
      const Layer = defineComponent({
        name: 'MPopoverLayer',
        props: { content: { type: Function as PropType<() => VNodeChild>, required: true } },
        setup(layer) {
          const seen = new Set<PropertyKey>()
          for (
            let source: object | null = provides;
            source && source !== Object.prototype;
            source = Object.getPrototypeOf(source)
          ) {
            for (const key of Reflect.ownKeys(source)) {
              if (seen.has(key)) continue
              seen.add(key)
              provide(key as string | symbol, (source as Record<PropertyKey, unknown>)[key])
            }
          }
          const root = shallowRef<View>()
          const panel = shallowRef<View>()
          const position = ref({ x: 8, y: 8, width: props.width, height: 400 })
          const anchorSize = ref({ width: 0, offset: 0, above: props.placement.startsWith('top') })
          let placementFrame: number | undefined
          const positioned = ref(false)
          function schedulePlace() {
            if (placementFrame !== undefined) return
            placementFrame = requestAnimationFrame(() => {
              placementFrame = undefined
              place()
            })
          }
          function place() {
            const container = root.value
            const target = trigger.value?.$el?.nativeView ?? anchor.value?.nativeView
            const surface = panel.value
            if (!container?.isLoaded || !target?.isLoaded || !surface) return
            const location = target.getLocationRelativeTo(container)
            if (!location) {
              close('program')
              return
            }
            const size = container.getActualSize()
            if (!size.width || !size.height || !surface.getActualSize().height) return
            const inset = contentInsets(container)
            const safe = safeAreaOf(container)
            const viewport = {
              x: inset.left,
              y: safe.top,
              width: size.width - inset.left - inset.right,
              height: size.height - safe.top - safe.bottom,
            }
            const width = Math.max(1, Math.min(props.width, viewport.width - 16))
            const height = Math.max(1, viewport.height - 16)
            const measured = surface.getActualSize()
            const rtl = isAndroid
              ? target.android?.getLayoutDirection?.() === 1
              : target.ios?.effectiveUserInterfaceLayoutDirection === 1
            const triggerSize = target.getActualSize()
            const actionsHeight = Math.max(
              0,
              measured.height - (glassDial ? triggerSize.height : 0),
            )
            const next = {
              ...placePopover(
                { ...location, ...target.getActualSize() },
                { width, height: Math.min(actionsHeight, height) },
                viewport,
                props.placement,
                rtl,
                glassDial ? 0 : 8,
              ),
              width,
              height,
            }
            if (glassDial) {
              const above = next.y < location.y
              const size = {
                above,
                width: Math.min(width, triggerSize.width),
                offset: Math.max(0, Math.min(width - triggerSize.width, location.x - next.x)),
              }
              if (JSON.stringify(size) !== JSON.stringify(anchorSize.value)) anchorSize.value = size
              next.y = above ? Math.max(viewport.y, location.y - actionsHeight) : location.y
              next.height = above
                ? location.y + triggerSize.height - viewport.y
                : viewport.y + viewport.height - location.y
            }
            if (JSON.stringify(next) !== JSON.stringify(position.value)) position.value = next
            if (!positioned.value) {
              positioned.value = true
              void nextTick(() => {
                if (!surface.isLoaded || !requested.value) return
                setModal(surface, true)
                if (isAndroid) surface.android?.performAccessibilityAction(64, null)
                else notifyAccessibilityLayout(surface)
                emit('opened')
              })
            }
            const origin = overlayOriginFraction(
              { ...location, ...target.getActualSize() },
              { x: next.x, y: next.y, width, height: Math.min(measured.height || height, height) },
            )
            surface.originX = origin.x
            surface.originY = origin.y
          }
          reposition = place
          onBeforeUnmount(() => {
            if (placementFrame !== undefined) cancelAnimationFrame(placementFrame)
            if (reposition === place) reposition = undefined
          })
          watch(
            () => [props.width, props.placement],
            () => void nextTick(place),
          )
          return () =>
            h(
              'GridLayout',
              {
                onLoaded: (event: EventData) => {
                  root.value = event.object as View
                  schedulePlace()
                },
                onLayoutChanged: schedulePlace,
              },
              [
                h('MavisBox', {
                  backgroundColor: 'transparent',
                  accessible: false,
                  onTap: () => close('outside'),
                }),
                h('AbsoluteLayout', { isPassThroughParentEnabled: true }, [
                  h(
                    'ScrollView',
                    {
                      visibility: positioned.value ? 'visible' : 'hidden',
                      left: position.value.x,
                      top: position.value.y,
                      width: position.value.width,
                      maxHeight: position.value.height,
                      id: props.id,
                      isUserInteractionEnabled: requested.value,
                      accessibilityHidden: !requested.value,
                      accessibilityLabel: props.label,
                      backgroundColor: glassDial ? undefined : theme.value.colors.surface,
                      borderColor: theme.value.colors.border,
                      borderWidth: glassDial ? 0 : 1,
                      borderRadius: glassDial ? 0 : theme.value.radius.md,
                      onLoaded: (event: EventData) => {
                        const view = event.object as View
                        panel.value = view
                        presentation = view
                        if (!requested.value) {
                          presented.value = false
                          return
                        }
                        const recipe = overlayMotion(theme.value)
                        if (!glassDial)
                          playback = animate(
                            view,
                            { opacity: [0, 1], scale: [recipe.from.scale, 1] },
                            recipe.enter,
                          )
                        schedulePlace()
                      },
                      onLayoutChanged: schedulePlace,
                      onUnloaded: () => {
                        if (panel.value) setModal(panel.value, false)
                        playback?.stop()
                        presentation = undefined
                        panel.value = undefined
                      },
                    },
                    [
                      glassDial
                        ? h(
                            GlassDialPanel,
                            {
                              ref: dial,
                              above: anchorSize.value.above,
                              anchorWidth: anchorSize.value.width,
                              anchorOffset: anchorSize.value.offset,
                            },
                            {
                              default: () => layer.content(),
                              trigger: () =>
                                h(MButton, {
                                  text: props.triggerLabel,
                                  icon: props.icon,
                                  variant: 'ghost',
                                  onClick: () => close('trigger'),
                                }),
                            },
                          )
                        : h(
                            MColumn,
                            { padding: resolveSpace(theme.value, props.padding), gap: 'sm' },
                            () => layer.content(),
                          ),
                    ],
                  ),
                ]),
              ],
            )
        },
      })
      const remove = host.add({
        component: Layer,
        props: { content: () => slots.default?.({ close: () => close('program') }) },
        presented,
      })
      onBeforeUnmount(() => {
        revision++
        playback?.stop()
        cleanup()
        remove()
      })
      return () => {
        if (!props.label.trim() || !props.triggerLabel.trim())
          throw new TypeError('Popovers require panel and trigger labels.')
        if (!Number.isFinite(props.width) || props.width <= 0)
          throw new RangeError('Popover width must be positive and finite.')
        const triggerButton = () =>
          h(
            MButton,
            {
              ref: trigger,
              text: props.triggerLabel,
              icon: glyph ? undefined : props.icon,
              variant: glassDial ? 'ghost' : props.variant,
              disabled: props.disabled,
              accessibilityState: props.open ? 'expanded' : '',
              onClick: () => (props.open ? close('trigger') : emit('update:open', true)),
            },
            glyph ? { leading: glyph } : undefined,
          )
        return h(
          'GridLayout',
          {
            rows: 'auto',
            columns: slots.anchor ? '*' : 'auto',
            ...attrs,
            ref: anchor,
            horizontalAlignment: slots.anchor ? 'stretch' : 'left',
            verticalAlignment: 'top',
          },
          [
            slots.anchor?.() ??
              (glassDial
                ? h(
                    ChromeGlass,
                    { capsule: true, visibility: presented.value ? 'hidden' : 'visible' },
                    triggerButton,
                  )
                : triggerButton()),
          ],
        )
      }
    },
  })
}
export const MPopover = createPopover()
export const MGlassDialPopover = createPopover(true)
