import { onBeforeUnmount, type ShallowRef } from 'vue'
import { useDesktopHost } from '../context.js'
import type { Frame } from '../layout.js'
import type { NativeNode } from '../node.js'

/**
 * Reads the frame of a node after every layout, for as long as the component exists. The reader
 * runs on each pass, so it only writes state when the value it cares about changed.
 */
export function useFrame(node: ShallowRef<NativeNode | undefined>, read: (frame: Frame) => void) {
  const host = useDesktopHost()
  const stop = host.onLayout(() => {
    const frame = node.value?.frame
    if (frame) read(frame)
  })
  onBeforeUnmount(stop)
  return host
}
