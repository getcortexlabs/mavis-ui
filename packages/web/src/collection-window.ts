import { CollectionRows } from '@getcortexlabs/mavis-core'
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
  const model = new CollectionRows(estimatedRowHeight + gap)
  model.setKeys(keys, items)
  let offset = 0
  let first = 0
  let limit = 0
  let endPosition: number | undefined
  const revision = ref(0)
  const focused = ref<string>()
  const nodes = new Map<HTMLElement, string>()
  let root: HTMLElement | undefined
  let observer: ResizeObserver | undefined
  let frame: number | undefined
  const pending = new Set<HTMLElement>()
  let header = 0
  let width = 0

  const range = () => model.range(height, model.clamp(offset, height), overscan)
  function sync() {
    if (!root) return
    const scrollTop = root.scrollTop
    if (endPosition !== scrollTop) endPosition = undefined
    const next = Math.max(0, scrollTop - header)
    if (offset === next) return
    offset = next
    // Measurements still need the exact offset. Vue only needs new cells when
    // a boundary crosses a row, not for every pixel of the same window.
    const { start, end } = range()
    if (start !== first || end !== limit) revision.value++
  }
  function jump(end: boolean) {
    if (!root) return
    root.scrollTo({ top: end ? root.scrollHeight : 0, behavior: 'instant' })
    endPosition = end ? root.scrollTop : undefined
    sync()
  }
  function onKeydown(event: KeyboardEvent) {
    if (
      event.target !== root ||
      event.defaultPrevented ||
      event.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      (event.key !== 'Home' && event.key !== 'End')
    )
      return
    // Native keyboard scrolling in WebKit stops as soon as a measurement
    // corrects the anchor. Jump directly, leaving editor keys to the editor.
    event.preventDefault()
    jump(event.key === 'End')
  }

  // A new window mounts rows in response to measurement. Batch their reads
  // outside ResizeObserver delivery to avoid recursive notifications in WebKit.
  function schedule(entries: ResizeObserverEntry[]) {
    for (const entry of entries) pending.add(entry.target as HTMLElement)
    if (frame === undefined) frame = root?.ownerDocument.defaultView?.requestAnimationFrame(measure)
  }
  function measure() {
    frame = undefined
    if (!root) return
    const anchor = model.indexAt(offset)
    const before = model.top(anchor)
    const resized = root.clientWidth !== width
    if (resized) {
      width = root.clientWidth
      model.invalidate()
    }
    let changed = resized
    const targets = resized ? nodes.keys() : pending
    for (const target of targets) {
      const key = nodes.get(target)
      if (key === undefined) continue
      const size = target.offsetHeight
      if (!size) continue
      if (model.measure(key, size + gap)) changed = true
      if (model.indexOf(key) === 0) {
        // Header and optional full-lane notice sit above the data, inside the scroller.
        header =
          target.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop
      }
    }
    pending.clear()
    if (changed) {
      revision.value++
      // A short estimate can put the final row below the old end. Only follow
      // this change while the user is still at the requested position.
      if (root.scrollTop === endPosition) return jump(true)
      // Rows that were estimated above the viewport must not move the first visible row.
      const delta = model.top(anchor) - before
      if (delta) root.scrollTop += delta
    }
    sync()
  }

  function attach(node: VNode) {
    const element = node.el as HTMLElement
    if (root === element) {
      if (
        endPosition !== undefined &&
        (element.scrollTop === endPosition ||
          element.scrollTop + element.clientHeight >= element.scrollHeight - 1)
      )
        jump(true)
      return
    }
    observer?.disconnect()
    root = element
    const Resize = root.ownerDocument?.defaultView?.ResizeObserver
    if (Resize) {
      observer = new Resize(schedule)
      observer.observe(root)
      for (const child of nodes.keys()) observer.observe(child)
    }
    sync()
  }
  function detach() {
    observer?.disconnect()
    if (frame !== undefined) root?.ownerDocument.defaultView?.cancelAnimationFrame(frame)
    frame = undefined
    pending.clear()
    observer = undefined
    root = undefined
    endPosition = undefined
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
      endPosition = undefined
      keys = next
      model.setKeys(keys, content)
    },
    attrs: {
      onVnodeMounted: attach,
      onVnodeUpdated: attach,
      onVnodeBeforeUnmount: detach,
      onScroll: sync,
      onKeydown,
    },
    indices(...retain) {
      void revision.value
      const { start, end } = range()
      first = start
      limit = end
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
