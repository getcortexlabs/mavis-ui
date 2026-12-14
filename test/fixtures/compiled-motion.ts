import { createPreset, createWebRuntime, sequence } from '@rafaelaugusto/jolt/web'
import { scrollLinked } from '@rafaelaugusto/jolt/web/scroll'

// Application-owned motion. No Mavis surface or region lends its runtime to the compiler.
const consumer = createWebRuntime(document)
consumer.definePreset('rise', createPreset('fadeInUp', { distance: 18, duration: 150 }))

export function enter(title: HTMLElement, caption: HTMLElement) {
  return sequence(consumer, [
    [title, 'rise'],
    [caption, { opacity: [1, 0.75] }, { duration: 100 }],
  ]).finished
}

export function list(source: HTMLElement, target: HTMLElement) {
  return scrollLinked(consumer, source, target, { x: [0, 96] }, { range: [0, 240] })
}

export function screen(source: HTMLElement, target: HTMLElement) {
  return scrollLinked(consumer, source, target, { x: [0, 96] }, { axis: 'x', range: [0, 240] })
}
