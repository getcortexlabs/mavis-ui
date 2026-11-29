const revivers = new WeakMap<HTMLElement, Set<() => void>>()

/**
 * Jolt Web releases a surface's effects when its view leaves the document. A retained
 * surface brought back by KeepAlive rebuilds the effects it still owns from their last values.
 */
export function onDetachedRevive(target: HTMLElement, revive: () => void) {
  const set = revivers.get(target) ?? new Set<() => void>()
  revivers.set(target, set)
  set.add(revive)
  return () => {
    set.delete(revive)
  }
}

export function reviveDetachedEffects(target: HTMLElement | undefined) {
  if (!target?.isConnected) return
  for (const revive of [...(revivers.get(target) ?? [])]) revive()
}
