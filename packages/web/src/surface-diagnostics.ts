export interface SurfaceStyleChange {
  readonly property: string
  readonly previous: string
  readonly current: string
}
export interface SurfaceConflictError extends Error {
  readonly name: 'WebSurfaceConflictError'
  /** A selector-like description; the element itself is never retained. */
  readonly element: string
  readonly changes: readonly SurfaceStyleChange[]
}

const geometry = new Set(['width', 'height', 'transform-origin'])
const describe = (value: string) =>
  JSON.stringify(value.length > 180 ? `${value.slice(0, 180)}…` : value)

export function isSurfaceConflict(error: unknown): error is SurfaceConflictError {
  return (
    error instanceof Error &&
    error.name === 'WebSurfaceConflictError' &&
    typeof (error as Partial<SurfaceConflictError>).element === 'string' &&
    Array.isArray((error as Partial<SurfaceConflictError>).changes)
  )
}

/** Restate Jolt's ownership conflict in Mavis terms, keeping its details and the original as cause. */
export function explainSurfaceConflict(error: unknown) {
  if (!isSurfaceConflict(error) || error.cause !== undefined) return error
  const changes = error.changes.map((change) => Object.freeze({ ...change }))
  const details = changes
    .map(
      ({ property, previous, current }) =>
        `${property}: ${describe(previous)} → ${describe(current)}`,
    )
    .join('; ')
  const guidance = changes.some((change) => geometry.has(change.property))
    ? 'The motion surface changed size or pivot. For an intended layout change, call surface.refresh() after it; otherwise keep the animated element stable and animate a child.'
    : 'Something outside Jolt wrote these properties on a Mavis motion surface. Move that style to a wrapper element, or dispose this surface’s playback and bindings, apply the style, then start them again.'
  return Object.assign(
    new Error(`External style changes on ${error.element}: ${details}. ${guidance}`, {
      cause: error,
    }),
    { name: error.name, element: error.element, changes },
  )
}

export function explainSurfaceConflicts<T extends object>(target: T, keys: readonly (keyof T)[]) {
  for (const key of keys) {
    const method = target[key]
    if (typeof method !== 'function') continue
    target[key] = function (this: unknown, ...args: unknown[]) {
      try {
        return method.apply(this, args)
      } catch (error) {
        throw explainSurfaceConflict(error)
      }
    } as T[keyof T]
  }
  return target
}
