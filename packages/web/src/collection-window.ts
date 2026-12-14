import { VirtualRows } from '@getcortexlabs/mavis-core'
import type { CreateCollectionWindow } from '@getcortexlabs/mavis-core/vue'
import { ref, type VNode } from 'vue'

/**
 * The model owns logical coordinates, including cards outside the DOM. The viewport owns
 * measurements. No document access during SSR and no observer per row or per scroll event.
 */
export const createCollectionWindow: CreateCollectionWindow = (options, keys, items, gap = 0) => {
  const { height, overscan = 3, estimatedRowHeight = gap ? 156 : 60 } = options
  if (!Number.isFinite(estimatedRowHeight) || estimatedRowHeight <= 0)
    throw new RangeError('estimatedRowHeight must be positive.')
  const model = new VirtualRows(estimatedRowHeight + gap)
  model.setKeys(keys, items)
  const offset = ref(0)
  const revision = ref(0)
  const focused = ref<string>()
  const nodes = new Map<HTMLElement, string>()
  let root: HTMLElement | undefined
  let observer: ResizeObserver | undefined
  let header = 0
  let width = 0

  function sync() {
    if (root) offset.value = Math.max(0, root.scrollTop - header)
  }

  function measure(entries: ResizeObserverEntry[]) {
    if (!root) return
    const anchor = model.indexAt(offset.value)
    const before = model.top(anchor)
    const resized = root.clientWidth !== width
    if (resized) {
      width = root.clientWidth
      model.invalidate()
    }
    let changed = resized
    const targets = resized ? nodes.keys() : entries.map((e) => e.target as HTMLElement)
    for (const target of targets) {
      const key = nodes.get(target)
      if (key === undefined || !target.offsetHeight) continue
      if (model.measure(key, target.offsetHeight + gap)) changed = true
      if (model.indexOf(key) === 0) {
        // Header and optional full-lane notice sit above the data, inside the scroller.
        header =
          target.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop
      }
    }
    if (changed) {
      revision.value++
      // Rows that were estimated above the viewport must not move the first visible row.
      const delta = model.top(anchor) - before
      if (delta) root.scrollTop += delta
    }
    sync()
  }

  function attach(node: VNode) {
    const element = node.el as HTMLElement
    if (root === element) return
    observer?.disconnect()
    root = element
    const Resize = root.ownerDocument?.defaultView?.ResizeObserver
    if (Resize) {
      observer = new Resize(measure)
      observer.observe(root)
      for (const child of nodes.keys()) observer.observe(child)
    }
    sync()
  }
  function detach() {
    observer?.disconnect()
    observer = undefined
    root = undefined
    nodes.clear()
  }
  function space(start: number, end: number) {
    void revision.value
    return Math.max(0, model.top(end) - model.top(start) - gap)
  }
  return {
    height,
    get count() {
      return keys.length
    },
    dispose: detach,
    update(next, content) {
      keys = next
      model.setKeys(keys, content)
    },
    attrs: {
      onVnodeMounted: attach,
      onVnodeUpdated: attach,
      onVnodeBeforeUnmount: detach,
      onScroll: sync,
    },
    indices(...retain) {
      void revision.value
      const { start, end } = model.range(height, model.clamp(offset.value, height), overscan)
      const result = Array.from({ length: end - start }, (_, i) => start + i)
      for (const key of [focused.value, ...retain]) {
        if (key == null) continue
        const index = model.indexOf(key)
        if (index >= 0 && (index < start || index >= end) && !result.includes(index))
          result.push(index)
      }
      return result.sort((a, b) => a - b)
    },
    item(index) {
      const key = keys[index]!
      function bind(node: VNode) {
        const el = node.el as HTMLElement
        if (nodes.get(el) === key) return
        nodes.set(el, key)
        observer?.observe(el)
        if (el.contains(el.ownerDocument?.activeElement)) focused.value = key
      }
      return {
        onVnodeMounted: bind,
        onVnodeUpdated: bind,
        onVnodeBeforeUnmount(node: VNode) {
          const el = node.el as HTMLElement
          observer?.unobserve(el)
          nodes.delete(el)
        },
        onFocusin: () => {
          focused.value = key
        },
        onFocusout: () => {
          if (focused.value === key) focused.value = undefined
        },
      }
    },
    space,
    reveal(key) {
      const i = model.indexOf(key)
      if (i < 0 || !root) return
      const top = header + model.top(i)
      const end = top + model.heightAt(i) - gap
      if (top < root.scrollTop) root.scrollTop = top
      else if (end > root.scrollTop + height) root.scrollTop = end - height
      sync()
    },
    rect(index) {
      if (!root) return
      const box = root.getBoundingClientRect()
      return {
        x: box.x,
        y: box.y + header + model.top(index) - root.scrollTop,
        width: box.width,
        height: model.heightAt(index) - gap,
      }
    },
  }
}
