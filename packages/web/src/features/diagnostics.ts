import type { WebDiagnostics, WebRuntime } from '@rafaelaugusto/jolt/web'
import { diagnostics as webDiagnostics } from '@rafaelaugusto/jolt/web/diagnostics'
import type { WebMotionFeature } from '../motion-features.js'

const collectors = new WeakMap<
  WebRuntime,
  { control: WebDiagnostics; releasing: Set<() => void> }
>()
export function webRegionDiagnostics(runtime: WebRuntime) {
  return collectors.get(runtime)
}

/** What Jolt is running in a region, for the inspector and for tests. */
export const diagnostics: WebMotionFeature = {
  name: 'diagnostics',
  region: ({ runtime }) => ({
    diagnostics(options) {
      const control = webDiagnostics(runtime, options)
      const releasing = new Set<() => void>()
      collectors.set(runtime, { control, releasing })
      return {
        snapshot: () => ({
          ...control.snapshot(),
          identity: options.identity,
          execution: 'jolt-web' as const,
        }),
        clear: () => control.clear(),
        dispose() {
          try {
            for (const release of releasing) release()
          } finally {
            releasing.clear()
            if (collectors.get(runtime)?.control === control) collectors.delete(runtime)
            control.dispose()
          }
        },
      }
    },
  }),
}
