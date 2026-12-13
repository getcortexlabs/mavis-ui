import {
  filePickerProps,
  fileStatusMoment,
  fileStatusTone,
  fileSummary,
  useButtonAction,
  useRemovalLayout,
  useFilePickerState,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import {
  computed,
  defineComponent,
  h,
  markRaw,
  mergeProps,
  nextTick,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  ref,
  watch,
  type PropType,
} from 'vue'
import {
  fileKind,
  fileKindIcons,
  momentStagger,
  type FileItem,
  type InputHandle,
} from '@getcortexlabs/mavis-core'
import { createMotionSurface, type MotionDecoration } from '@getcortexlabs/mavis-core/experimental'
import { createWebFilePicker, createWebFileSource } from '../files.js'
import { useComponentPaint, useElementMoment } from '../component-motion.js'
import { useMotionContext } from '../motion-context.js'
import { MBox, MColumn } from './layout.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { MProgress } from './MProgress.js'
import { MIcon } from './MIcon.js'
import { installMotionFeatures } from '../motion-features.js'
import { layout } from '../features/layout.js'

installMotionFeatures([layout])

const FileMark = defineComponent({
  name: 'MavisFileMark',
  props: { failed: Boolean },
  setup(props) {
    const element = ref<HTMLElement>()
    useElementMoment(element, () => props.failed, 'pop', 'pop')
    return () =>
      h(
        'span',
        {
          ref: element,
          class: 'm-file-mark',
          'data-tone': props.failed ? 'danger' : 'success',
          'aria-hidden': 'true',
        },
        h(MIcon, { name: props.failed ? 'circle-alert' : 'check', size: 12, tone: 'background' }),
      )
  },
})

const FileRow = defineComponent({
  name: 'MavisFileRow',
  props: {
    item: { type: Object as PropType<FileItem>, required: true },
    index: { type: Number, required: true },
    preview: { type: String, default: undefined },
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
    discard: () => true,
  },
  setup(props, { emit }) {
    const { theme } = useMavisTheme()
    const row = ref<HTMLElement>()
    useElementMoment(
      row,
      () => props.item.status,
      (status, previous) => (fileStatusMoment(status, previous) === 'shake' ? 'shake' : false),
      'arrive',
      () => momentStagger(theme.value, props.index),
    )
    return () => {
      const { item } = props
      const again = item.status === 'failed' || item.status === 'cancelled'
      const action = again ? props.retryLabel : props.uploadLabel
      return h('div', { class: 'm-file-row', 'data-status': item.status, ref: row }, [
        h('span', { class: 'm-file-thumb' }, [
          props.preview
            ? h('img', {
                src: props.preview,
                alt: '',
                width: 44,
                height: 44,
                onError: () => emit('discard'),
              })
            : h(MIcon, { name: fileKindIcons[fileKind(item)], size: 22, tone: 'primary' }),
          item.status === 'uploaded' || item.status === 'failed'
            ? h(FileMark, { key: item.status, failed: item.status === 'failed' })
            : null,
        ]),
        h('div', { class: 'm-file-copy' }, [
          h(MText, { text: item.name, weight: '600', style: { overflowWrap: 'anywhere' } }),
          h(MText, {
            text: props.summary,
            variant: 'caption',
            tone: fileStatusTone(item.status),
            'aria-live': 'polite',
          }),
          item.error ? h(MText, { text: item.error, tone: 'danger', variant: 'caption' }) : null,
        ]),
        h('div', { class: 'm-file-actions' }, [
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
        item.status === 'uploading'
          ? h(
              'div',
              { class: 'm-file-progress' },
              h(MProgress, {
                size: 'sm',
                value: (item.progress ?? 0) * 100,
                indeterminate: item.progress === undefined,
                label: `${props.uploadLabel}: ${item.name}`,
                indeterminateLabel: props.pendingLabel,
              }),
            )
          : null,
      ])
    }
  },
})

const FileZone = defineComponent({
  name: 'MavisFileZone',
  props: {
    chooseLabel: { type: String, required: true },
    cancelLabel: { type: String, required: true },
    dropLabel: { type: String, required: true },
    dropActiveLabel: { type: String, required: true },
    emptyLabel: { type: String, required: true },
    hint: { type: String, default: undefined },
    count: { type: Number, required: true },
    disabled: Boolean,
    picking: Boolean,
    refused: { type: Object as PropType<object>, default: undefined },
    celebration: { type: Number, required: true },
  },
  emits: {
    choose: () => true,
    cancel: () => true,
    add: (_files: readonly File[]) => true,
  },
  setup(props, { emit }) {
    const { theme } = useMavisTheme()
    const context = useMotionContext()
    const zone = ref<HTMLElement>()
    const art = ref<HTMLElement>()
    const glyph = ref<HTMLElement>()
    const over = ref(false)
    const near = ref(false)
    const party = markRaw(createMotionSurface())
    const idle = computed(() => !props.disabled && !props.picking)
    let inside = 0
    let around = 0
    let burst: MotionDecoration | undefined
    useComponentPaint(
      art,
      () => ({ y: over.value ? -6 : 0, scale: over.value ? 1.16 : near.value ? 1.06 : 1 }),
      'feedback',
    )
    useElementMoment(
      glyph,
      () => props.count,
      (count, previous) => (count > previous ? 'bump' : false),
    )
    useElementMoment(
      zone,
      () => props.refused,
      (refused) => (refused ? 'shake' : false),
    )
    watch(
      () => props.celebration,
      () => {
        burst?.dispose()
        burst = undefined
        const document = zone.value?.ownerDocument
        if (!document || !party.available || !party.supports('confetti')) return
        const lease = context.acquire(document)
        const reduced = lease.runtime.reducedMotion()
        lease.release()
        if (reduced) return
        const { primary, accent, success } = theme.value.colors
        burst = party.confetti({ count: 36, colors: [primary, accent, success] })
      },
    )
    const carriesFiles = (event: DragEvent) =>
      Boolean(event.dataTransfer && Array.from(event.dataTransfer.types).includes('Files'))
    function approach(event: DragEvent) {
      if (!carriesFiles(event) || !idle.value) return
      around++
      near.value = true
    }
    function retreat() {
      around = Math.max(0, around - 1)
      if (!around) near.value = false
    }
    function settle() {
      around = 0
      inside = 0
      near.value = false
      over.value = false
    }
    let listening: Document | undefined
    function listen() {
      const document = zone.value?.ownerDocument
      if (!document || listening) return
      listening = document
      document.addEventListener('dragenter', approach)
      document.addEventListener('dragleave', retreat)
      document.addEventListener('drop', settle)
      document.addEventListener('dragend', settle)
    }
    function ignore() {
      settle()
      if (!listening) return
      listening.removeEventListener('dragenter', approach)
      listening.removeEventListener('dragleave', retreat)
      listening.removeEventListener('drop', settle)
      listening.removeEventListener('dragend', settle)
      listening = undefined
    }
    onMounted(listen)
    onActivated(listen)
    onDeactivated(ignore)
    onBeforeUnmount(() => {
      ignore()
      burst?.dispose()
    })
    function dropped(event: DragEvent) {
      if (!carriesFiles(event)) return
      event.preventDefault()
      if (!idle.value) return
      const transfer = event.dataTransfer!
      const entries = Array.from(transfer.items ?? [])
      const files = entries.length
        ? entries
            .filter((entry) => entry.kind === 'file' && !entry.webkitGetAsEntry?.()?.isDirectory)
            .map((entry) => entry.getAsFile())
            .filter((file): file is File => file !== null)
        : Array.from(transfer.files)
      if (files.length) emit('add', files)
    }
    return () =>
      h(
        'div',
        {
          ref: zone,
          class: 'm-file-zone',
          'data-over': over.value ? '' : undefined,
          'data-near': near.value ? '' : undefined,
          'data-disabled': props.disabled ? '' : undefined,
          onDragenter: (event: DragEvent) => {
            if (!carriesFiles(event) || !idle.value) return
            event.preventDefault()
            inside++
            over.value = true
          },
          onDragover: (event: DragEvent) => {
            if (!carriesFiles(event) || !idle.value) return
            event.preventDefault()
            event.dataTransfer!.dropEffect = 'copy'
          },
          onDragleave: () => {
            inside = Math.max(0, inside - 1)
            if (!inside) over.value = false
          },
          onDrop: dropped,
          onClick: (event: MouseEvent) => {
            if (!(event.target as Element).closest('button')) emit('choose')
          },
        },
        [
          h('div', { class: 'm-file-zone-surface' }, [
            h(
              'span',
              { ref: art, class: 'm-file-zone-art', 'aria-hidden': 'true' },
              h(
                'span',
                { ref: glyph, class: 'm-file-zone-glyph' },
                h(MIcon, { name: 'cloud-upload', size: 26, tone: 'primary' }),
              ),
            ),
            h('div', { class: 'm-file-zone-copy' }, [
              h('div', { class: 'm-file-zone-actions' }, [
                h(MButton, {
                  text: props.chooseLabel,
                  variant: 'secondary',
                  disabled: props.disabled || props.picking,
                  'data-file-choose': '',
                  onClick: () => emit('choose'),
                }),
                props.picking
                  ? h(MButton, {
                      text: props.cancelLabel,
                      variant: 'ghost',
                      onClick: () => emit('cancel'),
                    })
                  : null,
                h(
                  'span',
                  { class: 'm-file-zone-prompt' },
                  h(MText, {
                    text: over.value ? props.dropActiveLabel : props.dropLabel,
                    tone: over.value ? 'primary' : 'muted',
                    weight: over.value ? '600' : undefined,
                  }),
                ),
              ]),
              props.hint ? h(MText, { text: props.hint, tone: 'muted', variant: 'caption' }) : null,
              !props.count
                ? h(MText, { text: props.emptyLabel, tone: 'muted', variant: 'caption' })
                : null,
            ]),
          ]),
          h(MBox, { class: 'm-file-zone-party', motionSurface: party, accessibilityHidden: true }),
        ],
      )
  },
})

const FilePicker = defineComponent({
  name: 'MFilePicker',
  inheritAttrs: false,
  props: filePickerProps,
  setup(props, { attrs, expose }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const root = ref<HTMLElement>()
    const celebration = ref(0)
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
    const picker = createWebFilePicker()
    let mounted = false
    const idle = () => !props.disabled && !state.value.picking
    watch(complete, (done) => {
      if (done && props.celebrate && mounted) celebration.value++
    })
    onMounted(() => {
      mounted = true
    })
    onDeactivated(() => props.selection.pause())
    onBeforeUnmount(() => {
      mounted = false
      release()
      props.selection.pause()
    })
    function focusChoose() {
      if (!mounted || !idle()) return
      root.value
        ?.querySelector<HTMLButtonElement>('[data-file-choose]')
        ?.focus({ preventScroll: true })
    }
    expose({
      focus: focusChoose,
      blur: () => root.value?.querySelector<HTMLButtonElement>('[data-file-choose]')?.blur(),
    } satisfies InputHandle)
    function choose() {
      if (!mounted || !idle()) return
      focusChoose()
      const selection = props.selection
      void selection.select(picker).finally(async () => {
        await nextTick()
        if (mounted && props.selection === selection && !props.disabled) focusChoose()
      })
    }
    function add(files: readonly File[]) {
      if (!mounted || !idle() || !files.length) return
      void props.selection.select(createWebFileSource(files))
    }
    function pasted(event: ClipboardEvent) {
      const files = Array.from(event.clipboardData?.files ?? [])
      if (!files.length || !idle()) return
      event.preventDefault()
      add(files)
    }
    return () => {
      if (!props.label.trim()) throw new TypeError('FilePicker needs a non-empty label')
      const selection = props.selection
      const { colors, radius } = theme.value
      const { items, error, picking } = state.value
      return h(
        'div',
        mergeProps(attrs, {
          ref: root,
          class: 'm-file-picker',
          role: 'group',
          'aria-label': props.label,
          onPaste: pasted,
          style: {
            minWidth: 0,
            '--m-file-primary': colors.primary,
            '--m-file-soft': colors.primarySoft,
            '--m-file-surface': colors.surface,
            '--m-file-border': colors.border,
            '--m-file-success': colors.success,
            '--m-file-danger': colors.danger,
            '--m-file-radius': `${radius.lg}px`,
            '--m-file-row-radius': `${radius.md}px`,
          },
        }),
        [
          h(
            MColumn,
            { gap: 'md', motionRegion: layout },
            {
              default: () => [
                h(MText, { text: props.label, weight: '600' }),
                h('div', { class: 'm-file-slot' }, [
                  h(FileZone, {
                    chooseLabel: props.chooseLabel,
                    cancelLabel: props.cancelLabel,
                    dropLabel: props.dropLabel,
                    dropActiveLabel: props.dropActiveLabel,
                    emptyLabel: props.emptyLabel,
                    hint: props.hint,
                    count: items.length,
                    disabled: props.disabled,
                    picking,
                    refused: error,
                    celebration: celebration.value,
                    onChoose: choose,
                    onCancel: () => {
                      selection.cancelSelection()
                      focusChoose()
                    },
                    onAdd: add,
                  }),
                ]),
                error
                  ? h('div', { role: 'alert' }, [
                      h(MText, {
                        text: props.errorLabels[error.code] ?? error.message,
                        tone: 'danger',
                      }),
                    ])
                  : null,
                ...items.map((item, index) => {
                  const preview = selection.preview(item.id)
                  return h('div', { key: item.id, class: 'm-file-slot' }, [
                    h(FileRow, {
                      item,
                      index,
                      preview: typeof preview === 'string' ? preview : undefined,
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
                      onDiscard: () => selection.discardPreview(item.id),
                    }),
                  ])
                }),
              ],
            },
          ),
        ],
      )
    }
  },
})

export const MFilePicker = FilePicker as typeof FilePicker & {
  new (): InstanceType<typeof FilePicker> & InputHandle
}
