import {
  filePickerProps,
  fileStatusMoment,
  fileStatusTone,
  fileSummary,
  useButtonAction,
  useRemovalLayout,
  useComponentMoment,
  useFilePickerState,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import {
  defineComponent,
  h,
  markRaw,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  onDeactivated,
  watch,
  type PropType,
} from 'nativescript-vue'
import { fileKind, fileKindIcons, type FileItem, type InputHandle } from '@getcortexlabs/mavis-core'
import { createMotionSurface, type MotionDecoration } from '@getcortexlabs/mavis-core/experimental'
import { reducedMotion } from '@rafaelaugusto/jolt'
import { createNativeFilePicker } from '../../native/file-picker'
import { MBox, MColumn, MRow } from './layout.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { MProgress } from './MProgress.js'
import { MIcon } from './MIcon.js'
import { Application, isAndroid, type EventData, type View } from '@nativescript/core'

const FileMark = defineComponent({
  name: 'MavisFileMark',
  props: { failed: Boolean },
  setup(props) {
    const { theme } = useMavisTheme()
    const { surface } = useComponentMoment(undefined, 'pop', { appear: 'pop' })
    return () =>
      h(
        MBox,
        {
          width: 18,
          height: 18,
          radius: 9,
          backgroundColor: props.failed ? theme.value.colors.danger : theme.value.colors.success,
          motionSurface: surface,
          accessibilityHidden: true,
          style: { marginLeft: 26, marginTop: 26 },
        },
        () =>
          h(MIcon, {
            name: props.failed ? 'circle-alert' : 'check',
            size: 12,
            tone: 'background',
            style: { marginLeft: 3, marginTop: 3 },
          }),
      )
  },
})

const FileRow = defineComponent({
  name: 'MavisFileRow',
  props: {
    item: { type: Object as PropType<FileItem>, required: true },
    index: { type: Number, required: true },
    preview: null,
    summary: { type: String, required: true },
    disabled: Boolean,
    canUpload: Boolean,
    retained: Boolean,
    uploadLabel: { type: String, required: true },
    cancelLabel: { type: String, required: true },
    retryLabel: { type: String, required: true },
    removeLabel: { type: String, required: true },
    pendingLabel: { type: String, required: true },
  },
  emits: {
    upload: () => true,
    cancel: () => true,
    remove: () => true,
  },
  setup(props, { emit }) {
    const { theme } = useMavisTheme()
    const { surface } = useComponentMoment(
      () => props.item.status,
      (status, previous) => (fileStatusMoment(status, previous) === 'shake' ? 'shake' : false),
      { appear: 'arrive', index: () => props.index, haptic: 'light' },
    )
    return () => {
      const { item } = props
      const { colors, radius } = theme.value
      const again = item.status === 'failed' || item.status === 'cancelled'
      const action = again ? props.retryLabel : props.uploadLabel
      return h(
        MBox,
        {
          motionSurface: surface,
          padding: 'md',
          radius: 'md',
          backgroundColor: colors.surface,
          style: {
            borderWidth: 1,
            borderColor:
              item.status === 'failed'
                ? colors.danger
                : item.status === 'uploaded'
                  ? colors.success
                  : colors.border,
          },
        },
        () =>
          h(MColumn, { gap: 'sm' }, () => [
            h(MRow, { gap: 'md' }, () => [
              h(
                MBox,
                {
                  width: 44,
                  height: 44,
                  radius: radius.sm,
                  backgroundColor: colors.primarySoft,
                  shrink: 0,
                  accessibilityHidden: true,
                },
                () => [
                  props.preview
                    ? h('Image', {
                        src: props.preview,
                        width: 44,
                        height: 44,
                        stretch: 'aspectFill',
                        borderRadius: radius.sm,
                        accessible: false,
                        accessibilityHidden: true,
                      })
                    : h(MIcon, {
                        name: fileKindIcons[fileKind(item)],
                        size: 22,
                        tone: 'primary',
                        style: { marginLeft: 11, marginTop: 11 },
                      }),
                  item.status === 'uploaded' || item.status === 'failed'
                    ? h(FileMark, { key: item.status, failed: item.status === 'failed' })
                    : null,
                ],
              ),
              h(MColumn, { gap: 'xs', grow: 1, width: 0 }, () => [
                h(MText, { text: item.name, weight: '600' }),
                h(MText, {
                  text: props.summary,
                  variant: 'caption',
                  tone: fileStatusTone(item.status),
                }),
                item.error
                  ? h(MText, { text: item.error, tone: 'danger', variant: 'caption' })
                  : null,
              ]),
            ]),
            item.status === 'uploading'
              ? h(MProgress, {
                  size: 'sm',
                  value: (item.progress ?? 0) * 100,
                  indeterminate: item.progress === undefined,
                  label: `${props.uploadLabel}: ${item.name}`,
                  indeterminateLabel: props.pendingLabel,
                })
              : null,
            h(MRow, { gap: 'sm', wrap: true, justify: 'end' }, () => [
              item.status === 'uploading'
                ? h(MButton, {
                    text: props.cancelLabel,
                    accessibilityLabel: `${props.cancelLabel}: ${item.name}`,
                    variant: 'secondary',
                    size: 'sm',
                    disabled: props.disabled,
                    onClick: () => emit('cancel'),
                  })
                : props.canUpload && item.status !== 'uploaded'
                  ? h(MButton, {
                      text: action,
                      accessibilityLabel: `${action}: ${item.name}`,
                      icon: again ? 'rotate-cw' : 'upload',
                      variant: 'secondary',
                      size: 'sm',
                      disabled: props.disabled || !props.retained,
                      onClick: () => emit('upload'),
                    })
                  : null,
              h(MButton, {
                icon: 'x',
                accessibilityLabel: `${props.removeLabel}: ${item.name}`,
                variant: 'ghost',
                size: 'sm',
                disabled: props.disabled,
                onClick: () => emit('remove'),
              }),
            ]),
          ]),
      )
    }
  },
})

const FilePicker = defineComponent({
  name: 'MFilePicker',
  inheritAttrs: false,
  props: filePickerProps,
  setup(props, { attrs, expose }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const { state, complete, release } = useFilePickerState(props)
    // Rows glide when the list changes; a removed file fades out where it was.
    const layout = useRemovalLayout(
      () => [
        ':label',
        ':zone',
        ...(state.value.error ? [':error'] : []),
        ...state.value.items.map((item) => item.id),
      ],
      { focus: true },
    )
    const refusal = useComponentMoment(
      () => state.value.error,
      (error) => (error ? 'shake' : false),
    )
    const arrival = useComponentMoment(
      () => state.value.items.length,
      (count, previous) => (count > (previous ?? 0) ? 'bump' : false),
    )
    const party = markRaw(createMotionSurface())
    const picker = createNativeFilePicker()
    let chooseView: View | undefined
    let loaded = false
    let burst: MotionDecoration | undefined
    watch(complete, (done) => {
      burst?.dispose()
      burst = undefined
      if (!done || !props.celebrate || !loaded || !party.available) return
      if (!party.supports('confetti') || reducedMotion()) return
      const { primary, accent, success } = theme.value.colors
      burst = party.confetti({ count: 36, colors: [primary, accent, success] })
    })
    function unload() {
      loaded = false
      burst?.dispose()
      burst = undefined
      // Android stops/unloads the owner Activity when its system document picker opens.
      // Keep that intentional handoff alive; route unloads and component disposal still cancel.
      if (isAndroid && Application.android.paused && props.selection.state.picking) {
        for (const item of props.selection.state.items) props.selection.cancel(item.id)
      } else props.selection.pause()
      chooseView = undefined
    }
    onDeactivated(() => props.selection.pause())
    onBeforeUnmount(() => {
      release()
      props.selection.pause()
      unload()
    })
    function focusChoose() {
      if (loaded && !props.disabled && !state.value.picking) chooseView?.focus()
    }
    expose({
      focus: focusChoose,
      blur: () => {
        chooseView?.android?.clearFocus()
        chooseView?.ios?.resignFirstResponder()
      },
    } satisfies InputHandle)
    function choose() {
      if (!loaded || props.disabled || state.value.picking) return
      const selection = props.selection
      void selection.select(picker).finally(async () => {
        await nextTick()
        if (props.selection === selection) focusChoose()
      })
    }
    return () => {
      if (!props.label.trim()) throw new TypeError('FilePicker needs a non-empty label')
      const selection = props.selection
      const { colors } = theme.value
      const { items, error, picking } = state.value
      return h(
        MColumn,
        mergeProps(attrs, {
          gap: 'md',
          motionRegion: layout,
          onLoaded: () => {
            loaded = true
          },
          onUnloaded: unload,
        }),
        {
          default: () => [
            h(MText, { text: props.label, weight: '600' }),
            h(MBox, {}, () => [
              h(
                MBox,
                {
                  motionSurface: refusal.surface,
                  padding: 'md',
                  radius: 'lg',
                  backgroundColor: colors.surface,
                  style: {
                    borderWidth: 1,
                    borderColor: colors.border,
                    opacity: props.disabled ? 0.55 : 1,
                  },
                },
                () =>
                  h(MRow, { gap: 'md' }, () => [
                    h(
                      MBox,
                      {
                        width: 48,
                        height: 48,
                        radius: 24,
                        backgroundColor: colors.primarySoft,
                        shrink: 0,
                        accessibilityHidden: true,
                      },
                      () =>
                        h(MIcon, {
                          name: 'cloud-upload',
                          size: 26,
                          tone: 'primary',
                          motionSurface: arrival.surface,
                          style: { marginLeft: 11, marginTop: 11 },
                        }),
                    ),
                    h(MColumn, { gap: 'xs', grow: 1, width: 0, align: 'start' }, () => [
                      h(MRow, { gap: 'sm', wrap: true }, () => [
                        h(MButton, {
                          text: props.chooseLabel,
                          variant: 'secondary',
                          disabled: props.disabled || picking,
                          accessibilityLabel: `${props.chooseLabel}: ${props.label}`,
                          onClick: choose,
                          onLoaded: (event: EventData) => {
                            chooseView = event.object as View
                          },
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
                      ]),
                      props.hint
                        ? h(MText, { text: props.hint, tone: 'muted', variant: 'caption' })
                        : null,
                      !items.length
                        ? h(MText, { text: props.emptyLabel, tone: 'muted', variant: 'caption' })
                        : null,
                    ]),
                  ]),
              ),
              h(MBox, {
                motionSurface: party,
                accessibilityHidden: true,
                isUserInteractionEnabled: false,
              }),
            ]),
            error
              ? h(MText, {
                  text: props.errorLabels[error.code] ?? error.message,
                  tone: 'danger',
                })
              : null,
            ...items.map((item, index) =>
              h(MBox, { key: item.id }, () =>
                h(FileRow, {
                  item,
                  index,
                  preview: selection.preview(item.id),
                  summary: fileSummary(item, props.statusLabels, props.formatSize),
                  disabled: props.disabled,
                  canUpload: selection.canUpload,
                  retained: selection.hasFile(item.id),
                  uploadLabel: props.uploadLabel,
                  cancelLabel: props.cancelLabel,
                  retryLabel: props.retryLabel,
                  removeLabel: props.removeLabel,
                  pendingLabel: props.pendingLabel,
                  onUpload: () => {
                    void selection.upload(item.id)
                  },
                  onCancel: () => selection.cancel(item.id),
                  onRemove: () => {
                    focusChoose()
                    selection.remove(item.id)
                  },
                }),
              ),
            ),
          ],
        },
      )
    }
  },
})

export const MFilePicker = FilePicker as typeof FilePicker & {
  new (): InstanceType<typeof FilePicker> & InputHandle
}
