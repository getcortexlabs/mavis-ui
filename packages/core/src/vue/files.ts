import {
  computed,
  markRaw,
  onBeforeUnmount,
  onDeactivated,
  shallowRef,
  watch,
  type PropType,
} from '@vue/runtime-core'
import {
  createFileSelection,
  fileSizeText,
  type FileSelectionController,
  type FileSelectionOptions,
  type FileItem,
  type FileSelectionErrorCode,
} from '../files.js'
import type { MomentMotion } from '../motion.js'

/** Own this in the component that owns the selected files, not in a module singleton. */
export function useFileSelection(options: FileSelectionOptions = {}) {
  const selection = markRaw(createFileSelection(options))
  onDeactivated(() => selection.pause())
  onBeforeUnmount(() => selection.dispose())
  return selection
}

export const filePickerProps = {
  selection: { type: Object as PropType<FileSelectionController>, required: true as const },
  label: { type: String, required: true as const },
  disabled: Boolean,
  chooseLabel: { type: String, default: 'Choose files' },
  /** Shown beside the choose action where files can be dragged in. Ignored by native targets. */
  dropLabel: { type: String, default: 'or drop them here' },
  dropActiveLabel: { type: String, default: 'Release to add' },
  /** Constraints in the host's words, such as accepted types and the size limit. */
  hint: { type: String, default: undefined },
  uploadLabel: { type: String, default: 'Upload' },
  cancelLabel: { type: String, default: 'Cancel' },
  retryLabel: { type: String, default: 'Retry' },
  removeLabel: { type: String, default: 'Remove' },
  emptyLabel: { type: String, default: 'No files selected' },
  pendingLabel: { type: String, default: 'Working' },
  statusLabels: {
    type: Object as PropType<Partial<Record<FileItem['status'], string>>>,
    default: () => ({}),
  },
  errorLabels: {
    type: Object as PropType<Partial<Record<FileSelectionErrorCode, string>>>,
    default: () => ({}),
  },
  /** Localized size text. The default uses binary units with a period as the decimal separator. */
  formatSize: { type: Function as PropType<(bytes: number) => string>, default: undefined },
  /** Opt-in burst when the last pending file finishes uploading. */
  celebrate: Boolean,
}

export function fileStatusText(
  item: FileItem,
  labels: Partial<Record<FileItem['status'], string>>,
) {
  return (
    labels[item.status] ??
    {
      selected: 'Ready',
      uploading: 'Uploading',
      uploaded: 'Uploaded',
      failed: 'Failed',
      cancelled: 'Cancelled',
    }[item.status]
  )
}

/** Status and size for one row, in the order a person reads them. */
export function fileSummary(
  item: FileItem,
  labels: Partial<Record<FileItem['status'], string>>,
  formatSize: ((bytes: number) => string) | undefined,
) {
  const status = fileStatusText(item, labels)
  if (item.size === undefined) return status
  return `${status} · ${(formatSize ?? fileSizeText)(item.size)}`
}

export function fileStatusTone(status: FileItem['status']) {
  return status === 'failed' ? 'danger' : status === 'uploaded' ? 'success' : 'muted'
}

/** The moment a row's artwork plays when its status changes; most changes are silent. */
export function fileStatusMoment(
  status: FileItem['status'],
  previous: FileItem['status'] | undefined,
): MomentMotion | undefined {
  if (status === previous) return undefined
  if (status === 'uploaded') return 'pop'
  if (status === 'failed') return 'shake'
  return undefined
}

/**
 * Subscription shared by both renderers. The picker pauses a replaced or disabled selection;
 * each renderer still decides what unmount and unload mean for its platform.
 */
export function useFilePickerState(props: {
  readonly selection: FileSelectionController
  readonly disabled: boolean
}) {
  const state = shallowRef(props.selection.state)
  let unsubscribe = () => {}
  watch(
    () => props.selection,
    (selection, previous) => {
      previous?.pause()
      unsubscribe()
      state.value = selection.state
      unsubscribe = selection.subscribe((value) => {
        state.value = value
      })
    },
    { immediate: true, flush: 'sync' },
  )
  watch(
    () => props.disabled,
    (disabled) => {
      if (disabled) props.selection.pause()
    },
  )
  /** Every file has arrived; a later selection or removal re-arms the celebration. */
  const complete = computed(
    () =>
      state.value.items.length > 0 && state.value.items.every((item) => item.status === 'uploaded'),
  )
  return { state, complete, release: () => unsubscribe() }
}
