import { inject, onBeforeUnmount, shallowRef, type InjectionKey, type ShallowRef } from 'vue'
import type { DesktopHost } from './host.js'
import type { NativeNode } from './node.js'

export const desktopHostKey: InjectionKey<DesktopHost> = Symbol('mavis.desktop-host')

export function useDesktopHost(): DesktopHost {
  const host = inject(desktopHostKey, undefined)
  if (!host) throw new Error('Install createMavis({ host }) before using Mavis desktop components.')
  return host
}

/** A template ref for the root host node of a component. */
export function useNode() {
  const node: ShallowRef<NativeNode | undefined> = shallowRef()
  onBeforeUnmount(() => {
    node.value = undefined
  })
  return node
}
