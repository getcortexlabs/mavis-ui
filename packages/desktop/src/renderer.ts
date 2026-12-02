import { createRenderer } from 'vue'
import type { NativeHost, NativeNode } from './node.js'

/** Maps Vue's renderer protocol onto a native host. */
export function desktopRenderer(host: NativeHost) {
  function remove(node: NativeNode) {
    for (const child of [...node.children]) remove(child)
    const parent = node.parent
    if (parent) {
      parent.children.splice(parent.children.indexOf(node), 1)
      node.parent = null
    }
    node.dispose?.()
    host.detach(node)
    host.layout()
  }
  return createRenderer<NativeNode, NativeNode>({
    createElement: (kind) => host.create(kind),
    createText(text) {
      const node = host.create('#text')
      node.text = text
      return node
    },
    createComment: () => host.create('#comment'),
    insert(node, parent, anchor) {
      const previous = node.parent
      if (previous) previous.children.splice(previous.children.indexOf(node), 1)
      const index = anchor ? parent.children.indexOf(anchor) : parent.children.length
      parent.children.splice(index < 0 ? parent.children.length : index, 0, node)
      node.parent = parent
      host.attach(node, parent)
      host.layout()
    },
    remove,
    patchProp(node, key, previous, value) {
      if (value === undefined || value === null) delete node.props[key]
      else node.props[key] = value
      host.update(node, key, previous)
    },
    setElementText(node, text) {
      for (const child of [...node.children]) remove(child)
      node.text = text
      host.update(node)
    },
    setText(node, text) {
      node.text = text
      host.update(node)
    },
    parentNode: (node) => node.parent,
    nextSibling(node) {
      const siblings = node.parent?.children ?? []
      return siblings[siblings.indexOf(node) + 1] ?? null
    },
  })
}
