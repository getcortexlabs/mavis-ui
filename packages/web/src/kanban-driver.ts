import { shallowRef } from 'vue'
import type { dropZones } from '@rafaelaugusto/jolt/web/gestures'

export const boardDriver = /* @__PURE__ */ shallowRef<typeof dropZones>()
let pending: Promise<void> | undefined

export function prepareBoard() {
  if (boardDriver.value || pending) return
  pending = import('@rafaelaugusto/jolt/web/gestures').then(
    ({ dropZones }) => {
      boardDriver.value = dropZones
    },
    () => {
      pending = undefined
    },
  )
}
