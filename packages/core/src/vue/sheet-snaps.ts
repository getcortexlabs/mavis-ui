import { computed, nextTick, type ExtractPropTypes } from '@vue/runtime-core'
import { sheetStops, type SheetSnap } from '../sheet.js'
import type { sheetProps } from './props.js'

/** A gesture is a request. Read the parent's decision after its render, even on veto. */
export function useSheetSnaps(
  props: ExtractPropTypes<typeof sheetProps>,
  emit: (event: 'update:snap', point: SheetSnap) => void,
  restore: (point: SheetSnap) => void,
) {
  const points = computed(() => sheetStops(props))
  return {
    points,
    changed(point: SheetSnap) {
      if (!props.open || point === props.snap) return
      emit('update:snap', point)
      void nextTick(() => {
        if (props.open && props.snap !== undefined && props.snap !== point) restore(props.snap)
      })
    },
  }
}
