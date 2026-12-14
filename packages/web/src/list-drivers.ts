import type { listChanges } from '@rafaelaugusto/jolt/web/lists'
import type { reorder } from '@rafaelaugusto/jolt/web/reorder'

type Drivers = { listChanges: typeof listChanges; reorder: typeof reorder }
const ready: Partial<Drivers> = {}

export function registerListDrivers(drivers: Drivers) {
  Object.assign(ready, drivers)
}

export function listDriver<K extends keyof Drivers>(name: K): Drivers[K] | undefined {
  return ready[name]
}

export async function loadChanges() {
  return (ready.listChanges ??= (await import('@rafaelaugusto/jolt/web/lists')).listChanges)
}

export async function loadReorder() {
  return (ready.reorder ??= (await import('@rafaelaugusto/jolt/web/reorder')).reorder)
}
