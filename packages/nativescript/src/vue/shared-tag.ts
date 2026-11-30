import type { View } from '@nativescript/core'

export function findSharedTag(root: View, tag: string) {
  let result: View | undefined
  function visit(view: View) {
    if (view.sharedTransitionTag === tag && !view.sharedTransitionIgnore) {
      result = view
      return
    }
    if (view !== root && (view.typeName === 'Frame' || view.typeName === 'Page')) return
    view.eachChildView((child) => {
      visit(child)
      return !result
    })
  }
  visit(root)
  return result
}
