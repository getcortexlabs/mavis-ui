import type { Component, InjectionKey } from '@vue/runtime-core'
import type { MotionSurface } from '../experimental.js'

/** Only mounted slots are bound. A deck with one card has no back layers. */
export function deckDocument(threshold: number, animated: boolean, depth: number) {
  type Binding = {
    target: string
    property: 'x' | 'y' | 'rotate' | 'scale' | 'opacity'
    value: string
    map?: { input: number[]; output: number[]; clamp: boolean }
  }
  const bindings: Binding[] = [{ target: 'card', property: 'x', value: 'x' }]
  const bind = (target: string, property: Binding['property'], input: number[], output: number[]) =>
    bindings.push({ target, property, value: 'x', map: { input, output, clamp: true } })
  if (animated) {
    bind('card', 'rotate', [-1.75 * threshold, 1.75 * threshold], [-14, 14])
    for (const side of ['accept', 'reject']) {
      const accept = side === 'accept'
      const range = accept ? [0, threshold] : [-threshold, 0]
      bind(side, 'opacity', range, accept ? [0, 1] : [1, 0])
      bind(side, 'scale', range, accept ? [0.8, 1] : [1, 0.8])
      bind(side, 'rotate', range, accept ? [-10, -6] : [6, 10])
    }
    for (let i = 1; i <= depth; i++) {
      const y = i * 6,
        scale = 1 + (3 - i) * 0.02
      const range = [-threshold, 0, threshold]
      bind('layer' + i, 'y', range, [y - 6, y, y - 6])
      bind('layer' + i, 'scale', range, [scale, 1, scale])
    }
  }
  return {
    version: 1,
    interactions: {
      deck: {
        inputs: { swipe: { kind: 'pan', target: 'card', axis: 'x' } },
        values: {
          x: {
            kind: 'drag',
            input: 'swipe',
            axis: 'x',
            bounds: [-360, 360],
            release: { snap: [0], spring: 'snappy' },
          },
        },
        bindings,
        // Read x and its velocity synchronously. The event payload is the proposed stop (0).
        events: { release: { value: 'x', on: 'release' } },
      },
    },
  } as const
}

export interface DeckGraph {
  readonly frames: number
  readonly events: number
  readonly disposed: boolean
  value(name: string): number
  velocity(name: string): number
  to(name: string, target: number, options?: { animated?: boolean; velocity?: number }): void
  cancel(): void
  pause(): void
  play(): void
  dispose(): void
}

export interface DeckRenderer {
  Card: Component
  /** The Web renderer can keep the regular drag session while its graph code arrives. */
  prepare?(card: MotionSurface, ready: () => void): () => void
  attach(
    document: ReturnType<typeof deckDocument>,
    surfaces: Record<string, MotionSurface>,
    release: () => void,
  ): DeckGraph
}

/** @internal The catalog reads the executor counters on demand, never on a frame. */
export const deckDiagnostics: InjectionKey<{
  attach(graph: Pick<DeckGraph, 'frames' | 'events' | 'disposed'>): void
  move(): void
}> = Symbol('mavis.deck-diagnostics')
