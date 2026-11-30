/** One observer pair per mounted scroll source. All links refresh after layout delivery. */
export function scrollGeometry(source: HTMLElement, refresh: () => void) {
  const view = source.ownerDocument.defaultView!
  const anchors = new Map<Element, number>()
  const observed = new Set<Element>()
  let frame: number | undefined
  let disposed = false
  const schedule = () => {
    if (disposed || frame !== undefined) return
    frame = view.requestAnimationFrame(() => {
      frame = undefined
      refresh()
    })
  }
  const resize = new view.ResizeObserver(schedule)
  const update = () => {
    if (disposed) return
    const wanted = new Set<Element>([source, ...source.children])
    for (const anchor of anchors.keys()) {
      for (
        let node: Element | null = anchor;
        node && source.contains(node);
        node = node.parentElement
      ) {
        wanted.add(node)
        for (const sibling of node.parentElement?.children ?? []) wanted.add(sibling)
        if (node === source) break
      }
    }
    for (const node of observed) {
      if (wanted.has(node)) continue
      resize.unobserve(node)
      observed.delete(node)
    }
    for (const node of wanted) {
      if (observed.has(node)) continue
      resize.observe(node)
      observed.add(node)
    }
  }
  const mutations = new view.MutationObserver(() => {
    update()
    schedule()
  })
  update()
  mutations.observe(source, { childList: true, characterData: true, subtree: true })
  source.ownerDocument.fonts?.addEventListener('loadingdone', schedule)
  view.addEventListener('resize', schedule)
  return {
    anchor(element: Element) {
      anchors.set(element, (anchors.get(element) ?? 0) + 1)
      update()
      return () => {
        const count = anchors.get(element) ?? 0
        if (count > 1) anchors.set(element, count - 1)
        else anchors.delete(element)
        update()
      }
    },
    dispose() {
      disposed = true
      if (frame !== undefined) view.cancelAnimationFrame(frame)
      resize.disconnect()
      mutations.disconnect()
      anchors.clear()
      observed.clear()
      view.removeEventListener('resize', schedule)
      source.ownerDocument.fonts?.removeEventListener('loadingdone', schedule)
    },
  }
}
