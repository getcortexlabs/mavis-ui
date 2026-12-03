import { useDesktopRemoval } from './collection-motion.js'
import { defineComponent, h, nextTick, onBeforeUnmount, onDeactivated, onMounted, ref } from 'vue'
import {
  fileKind,
  fileKindIcons,
  resolveRadius,
  resolveSpace,
  type FileItem,
  type IconName,
  type MavisTheme,
} from '@getcortexlabs/mavis-core'
import {
  filePickerProps,
  fileStatusTone,
  fileSummary,
  useButtonAction,
  useFilePickerState,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import { createDesktopFilePicker, createDesktopFileSource } from '../files.js'
import { hostAttrs, typography, type DesktopTarget } from '../style.js'
import { MButton } from './actions.js'
import { MIcon } from './text.js'
import { descendant } from './field.js'

/** A square with an icon in its middle: the art of the drop area and of a file without preview. */
function tile(theme: MavisTheme, icon: IconName, size: number) {
  return h(
    'view',
    {
      layout: 'layers',
      width: size,
      height: size,
      shrink: 0,
      radius: resolveRadius(theme, 'md'),
      backgroundColor: theme.colors.primarySoft,
      accessibilityHidden: true,
    },
    [
      h(MIcon, {
        name: icon,
        size: Math.round(size * 0.5),
        tone: 'primary',
        native: { alignSelf: 'center', justifySelf: 'center' },
      }),
    ],
  )
}

/** How far an upload has gone: a bar when the total is known, the system ring when it is not. */
function progress(
  theme: MavisTheme,
  target: DesktopTarget,
  item: FileItem,
  labels: { upload: string; pending: string },
) {
  const { colors } = theme
  if (item.progress === undefined)
    return h('view', { direction: 'row', align: 'center', gap: 8 }, [
      h('spinner', { size: 14, color: colors.primary, shrink: 0 }),
      h('text', {
        text: labels.pending,
        ...typography(theme, target, 'caption'),
        color: colors.muted,
      }),
    ])
  const share = Math.max(0, Math.min(1, item.progress))
  return h(
    'view',
    {
      direction: 'row',
      height: 4,
      radius: 2,
      clip: true,
      backgroundColor: colors.border,
      role: 'status',
      label: `${labels.upload}: ${item.name} ${Math.round(share * 100)}%`,
    },
    [
      h('view', { width: 0, grow: share, backgroundColor: colors.primary }),
      h('view', { width: 0, grow: 1 - share }),
    ],
  )
}

export const MFilePicker = defineComponent({
  name: 'MFilePicker',
  inheritAttrs: false,
  props: filePickerProps,
  setup(props, { attrs, expose }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const root = useNode()
    const over = ref(false)
    const { state, release } = useFilePickerState(props)
    useDesktopRemoval(() => state.value.items.map((item) => item.id), {}, root)
    const picker = createDesktopFilePicker(host)
    let mounted = false
    const idle = () => !props.disabled && !state.value.picking
    onMounted(() => {
      mounted = true
    })
    onDeactivated(() => props.selection.pause())
    onBeforeUnmount(() => {
      mounted = false
      release()
      props.selection.pause()
    })
    const chooser = () =>
      descendant(
        root.value,
        (node) => node.kind === 'press' && node.props.label === props.chooseLabel,
      )
    function focusChoose() {
      if (mounted && idle()) host.backend.focus(chooser() ?? null)
    }
    expose({
      focus: focusChoose,
      blur: () => {
        const node = chooser()
        if (node && host.backend.focused() === node) host.backend.focus(null)
      },
    })
    function choose() {
      if (!mounted || !idle()) return
      focusChoose()
      const selection = props.selection
      void selection.select(picker).finally(async () => {
        await nextTick()
        if (mounted && props.selection === selection && !props.disabled) focusChoose()
      })
    }
    function drop(paths: string[]) {
      over.value = false
      if (!mounted || !idle() || !paths.length) return
      void props.selection.select(createDesktopFileSource(paths))
    }
    return () => {
      if (!props.label.trim()) throw new TypeError('FilePicker needs a non-empty label')
      const target = host.backend.target
      const { colors } = theme.value
      const selection = props.selection
      const { items, error, picking } = state.value
      const space = (token: 'xs' | 'sm' | 'md' | 'lg') => resolveSpace(theme.value, token)
      const caption = typography(theme.value, target, 'caption')
      return h(
        'view',
        {
          ref: root,
          direction: 'column',
          align: 'stretch',
          gap: space('md'),
          role: 'group',
          ...hostAttrs('MFilePicker', { accessibilityLabel: props.label }, attrs),
        },
        [
          h('text', {
            text: props.label,
            ...typography(theme.value, target, 'body', '600'),
            color: colors.text,
            accessibilityHidden: true,
          }),
          h(
            'view',
            {
              direction: 'row',
              align: 'center',
              gap: space('md'),
              paddingX: space('lg'),
              paddingY: space('lg'),
              radius: resolveRadius(theme.value, 'lg'),
              borderWidth: over.value ? 2 : 1,
              borderColor: over.value ? colors.primary : colors.border,
              backgroundColor: over.value ? colors.primarySoft : colors.surface,
              opacity: props.disabled ? 0.45 : 1,
              onDrop: props.disabled ? undefined : drop,
              onDropHover: props.disabled
                ? undefined
                : (inside: boolean) => {
                    over.value = inside && idle()
                  },
            },
            [
              tile(theme.value, 'cloud-upload', 48),
              h('view', { direction: 'column', gap: space('xs'), width: 0, grow: 1 }, [
                h('view', { direction: 'row', align: 'center', gap: space('sm'), wrap: true }, [
                  h(MButton, {
                    text: props.chooseLabel,
                    variant: 'secondary',
                    disabled: props.disabled || picking,
                    onClick: choose,
                  }),
                  picking
                    ? h(MButton, {
                        text: props.cancelLabel,
                        variant: 'ghost',
                        onClick: () => {
                          selection.cancelSelection()
                          focusChoose()
                        },
                      })
                    : null,
                  h('text', {
                    text: over.value ? props.dropActiveLabel : props.dropLabel,
                    ...typography(theme.value, target, 'body', over.value ? '600' : undefined),
                    color: over.value ? colors.primary : colors.muted,
                  }),
                ]),
                props.hint
                  ? h('text', { text: props.hint, ...caption, color: colors.muted })
                  : null,
                items.length
                  ? null
                  : h('text', { text: props.emptyLabel, ...caption, color: colors.muted }),
              ]),
            ],
          ),
          error
            ? h('text', {
                text: props.errorLabels[error.code] ?? error.message,
                ...typography(theme.value, target, 'body'),
                color: colors.danger,
                role: 'alert',
              })
            : null,
          ...items.map((item) => {
            const preview = selection.preview(item.id)
            const again = item.status === 'failed' || item.status === 'cancelled'
            const action = again ? props.retryLabel : props.uploadLabel
            return h(
              'view',
              {
                key: item.id,
                direction: 'column',
                align: 'stretch',
                gap: space('sm'),
                paddingX: space('md'),
                paddingY: space('sm'),
                radius: resolveRadius(theme.value, 'md'),
                borderWidth: 1,
                borderColor: item.status === 'failed' ? colors.danger : colors.border,
                backgroundColor: colors.surface,
              },
              [
                h('view', { direction: 'row', align: 'center', gap: space('sm') }, [
                  typeof preview === 'string'
                    ? h('image', {
                        source: preview,
                        width: 44,
                        height: 44,
                        radius: resolveRadius(theme.value, 'sm'),
                        fit: 'cover',
                        accessibilityHidden: true,
                        onError: () => selection.discardPreview(item.id),
                      })
                    : tile(theme.value, fileKindIcons[fileKind(item)], 44),
                  h('view', { direction: 'column', gap: 2, width: 0, grow: 1 }, [
                    h('text', {
                      text: item.name,
                      ...typography(theme.value, target, 'body', '600'),
                      color: colors.text,
                    }),
                    h('text', {
                      text: fileSummary(item, props.statusLabels, props.formatSize),
                      ...caption,
                      color: colors[fileStatusTone(item.status)],
                    }),
                    item.error
                      ? h('text', { text: item.error, ...caption, color: colors.danger })
                      : null,
                  ]),
                  item.status === 'uploading'
                    ? h(MButton, {
                        text: props.cancelLabel,
                        accessibilityLabel: `${props.cancelLabel}: ${item.name}`,
                        variant: 'secondary',
                        size: 'sm',
                        disabled: props.disabled,
                        onClick: () => selection.cancel(item.id),
                      })
                    : selection.canUpload && item.status !== 'uploaded'
                      ? h(MButton, {
                          text: action,
                          accessibilityLabel: `${action}: ${item.name}`,
                          icon: again ? 'rotate-cw' : 'upload',
                          variant: 'secondary',
                          size: 'sm',
                          disabled: props.disabled || !selection.hasFile(item.id),
                          onClick: () => {
                            void selection.upload(item.id)
                          },
                        })
                      : null,
                  h(MButton, {
                    icon: 'x',
                    accessibilityLabel: `${props.removeLabel}: ${item.name}`,
                    variant: 'ghost',
                    size: 'sm',
                    disabled: props.disabled,
                    onClick: () => {
                      focusChoose()
                      selection.remove(item.id)
                    },
                  }),
                ]),
                item.status === 'uploading'
                  ? progress(theme.value, target, item, {
                      upload: props.uploadLabel,
                      pending: props.pendingLabel,
                    })
                  : null,
              ],
            )
          }),
        ],
      )
    }
  },
})
