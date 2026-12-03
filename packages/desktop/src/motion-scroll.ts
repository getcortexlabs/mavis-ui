import { onBeforeUnmount, watch, type ShallowRef } from 'vue'
import {
  bindMotionScrollSource,
  motionScrollAdapter,
  type MotionScrollAdapter,
  type MotionScrollSource,
  type MotionSurfaceAdapter,
} from '@getcortexlabs/mavis-core/experimental'
import { scrollValue, scrollLinked, type DesktopScrollSource } from '@rafaelaugusto/jolt/windows'
import type { DesktopHost } from './host.js'
import type { DesktopMotion, NativeNode } from './node.js'

// Both desktop entries export the same layout and scroll algorithms. The host supplies
// geometry in DIPs and fans out its existing native scroll notifications to subscribers.
type JoltOwner = Parameters<typeof scrollLinked>[1]
const owners = new WeakMap<DesktopMotion, JoltOwner>()
export function registerMotion<T extends DesktopMotion & JoltOwner>(owner: T): T {
  owners.set(owner, owner)
  return owner
}
export function nativeOwner(host: DesktopHost, node: NativeNode) {
  return owners.get(host.motion(node))
}
interface ScrollInput {
  host: DesktopHost
  node: NativeNode
  source: DesktopScrollSource
  refresh(): void
}
const inputs = new WeakMap<MotionScrollAdapter, ScrollInput>()
export function desktopScrollInput(adapter: MotionScrollAdapter, host: DesktopHost) {
  const input = inputs.get(adapter)
  if (!input || input.host !== host)
    throw new TypeError('Use a desktop scroll source from the same window.')
  return input
}
export function observeScroll(
  host: DesktopHost,
  reference: MotionScrollSource,
  change: (y: number) => void,
) {
  return reference.onAvailable(() => {
    const value = scrollValue(desktopScrollInput(motionScrollAdapter(reference), host).source)
    change(value.get())
    const off = value.subscribe(change)
    return () => {
      off()
      change(0)
    }
  })
}
export function useScrollSource(
  host: DesktopHost,
  reference: () => MotionScrollSource | undefined,
  node: ShallowRef<NativeNode | undefined>,
) {
  let release: (() => void) | undefined
  watch(
    [reference, node],
    ([source, target]) => {
      release?.()
      release = undefined
      if (!source || !target) return
      const listeners = new Set<() => void>()
      const refresh = () => {
        for (const listener of listeners) listener()
      }
      const input: DesktopScrollSource = {
        viewport: () => ({
          ...host.backend.scrollOffset(target),
          width: target.frame?.width ?? 0,
          height: target.frame?.height ?? 0,
        }),
        frame(child) {
          const frame = host.frameInWindow(child as NativeNode),
            root = host.frameInWindow(target),
            offset = host.backend.scrollOffset(target)
          return { ...frame, x: frame.x - root.x + offset.x, y: frame.y - root.y + offset.y }
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => {
            listeners.delete(listener)
          }
        },
      }
      const adapter: MotionScrollAdapter = { kind: 'native' }
      inputs.set(adapter, { host, node: target, source: input, refresh })
      const unbind = bindMotionScrollSource(source, adapter)
      const off = host.onScroll((moved) => {
        if (moved === target) refresh()
      })
      const offLayout = host.onLayout(refresh)
      release = () => {
        unbind()
        off()
        offLayout()
        listeners.clear()
        inputs.delete(adapter)
      }
    },
    { immediate: true, flush: 'post' },
  )
  onBeforeUnmount(() => release?.())
}
export function desktopScrollLink(
  host: DesktopHost,
  node: NativeNode,
): NonNullable<MotionSurfaceAdapter['scrollLinked']> {
  return (source, frames, options) => {
    const input = desktopScrollInput(source, host),
      owner = nativeOwner(host, node)
    if (!owner) throw new Error('This desktop backend does not supply a Jolt motion owner.')
    const target = {
      ...owner,
      get reducedMotion() {
        return host.reducedMotion() || owner.reducedMotion
      },
    }
    const off = scrollLinked(input.source, target, frames, options)
    const offPreference = host.onReducedMotion(input.refresh)
    return {
      execution: 'native',
      refresh: input.refresh,
      dispose() {
        off()
        offPreference()
      },
    }
  }
}
