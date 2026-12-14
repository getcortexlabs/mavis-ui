import { percentageCases } from '../examples/catalog/shared/percentage-cases'

export interface Bounds {
  x: number
  y: number
  width: number
  height: number
}

function geometry(views: Record<string, Bounds>) {
  const failures: string[] = []
  const near = (actual: number, expected: number, label: string) => {
    if (!Number.isFinite(actual) || Math.abs(actual - expected) > 1.01) {
      failures.push(`${label}: expected ${expected}, got ${actual}`)
    }
  }
  const bounds = (id: string) => {
    const value = views[id]
    if (!value || value.width <= 0 || value.height <= 0) {
      throw new Error(`Missing layout for ${id}`)
    }
    return value
  }
  const inside = (parent: Bounds, child: Bounds, label: string) => {
    if (
      child.x < parent.x - 1 ||
      child.x + child.width > parent.x + parent.width + 1 ||
      child.y < parent.y - 1 ||
      child.y + child.height > parent.y + parent.height + 1
    ) {
      failures.push(`${label} extends outside its parent`)
    }
  }
  return { failures, near, bounds, inside }
}

/** The same geometry checks run against real browser and native view measurements. */
export function checkLayout(views: Record<string, Bounds>): string[] {
  const { failures, near, bounds, inside } = geometry(views)

  for (const group of ['percent', 'grow']) {
    const row = bounds(`${group}-row`)
    const first = bounds(`${group}-0`)
    const second = bounds(`${group}-1`)
    near(first.width, second.width, `${group} equal widths`)
    near(second.x - first.x - first.width, 14, `${group} gap`)
    near(first.width + second.width + 14, row.width, `${group} fills row`)
    inside(row, first, `${group} first card`)
    inside(row, second, `${group} second card`)
    for (let i = 0; i < 2; i++) {
      inside(bounds(`${group}-${i}`), bounds(`${group}-body-${i}`), `${group} text ${i}`)
    }
  }
  near(bounds('grow-row').height, bounds('percent-row').height, 'content height after growth')

  const wrap = bounds('wrap-row')
  for (let i = 1; i <= 3; i++) inside(wrap, bounds(`wrap-${i}`), `wrapped card ${i}`)
  const first = bounds('wrap-1')
  const last = bounds('wrap-3')
  if (wrap.width < 378) near(last.y - first.y - first.height, 9, 'wrapped row gap')
  else near(last.y, first.y, 'wide row stays on one line')

  near(bounds('ratio-2').width, bounds('ratio-1').width * 2, '1:2 growth')
  near(bounds('fixed').width, 48, 'shrink=0')
  inside(bounds('shrink-row'), bounds('long-text'), 'long localized text')
  const rtlFirst = bounds('rtl-first')
  const rtlSecond = bounds('rtl-second')
  near(rtlFirst.x - rtlSecond.x - rtlSecond.width, 13, 'RTL order and gap')

  const card = bounds('dynamic-card')
  const toggle = bounds('details-toggle')
  const lastChild = views.details ?? toggle
  near(card.y + card.height - lastChild.y - lastChild.height, 17, 'card bottom padding')
  if (views.details) {
    near(views.details.y - toggle.y - toggle.height, 16, 'Reveal gap')
    inside(card, views.details, 'revealed details')
  }
  for (const item of percentageCases(Boolean(views.details))) {
    const parent = bounds(`${item.id}-parent`)
    const child = bounds(`${item.id}-child`)
    const inset = item.padding + item.border
    const contentWidth = parent.width - inset * 2
    const basis = item.nested ? bounds(`${item.id}-inner`).width : contentWidth
    const requested = item.expectedWidth ?? item.width
    const width =
      typeof requested === 'string' ? (basis * parseFloat(requested)) / 100 : (requested ?? basis)
    near(child.width, width, `${item.id} content width`)
    if (item.align) {
      const space = contentWidth - child.width
      near(
        child.x - parent.x - inset,
        item.align === 'center' ? space / 2 : space,
        `${item.id} alignment`,
      )
    }
    inside(
      {
        x: parent.x + inset,
        y: parent.y + inset,
        width: contentWidth,
        height: parent.height - inset * 2,
      },
      child,
      `${item.id} content padding`,
    )
  }
  return failures
}

export const nativeLayoutChildren = [
  'core-grid',
  'core-stack',
  'core-grid-auto',
  'core-stack-auto',
  'box-auto',
  'box-fixed',
]

/** The sign-in layout from #505. A stretched effect host can still leave its inner Box at 300. */
export function checkEffectLayout(views: Record<string, Bounds>, expanded: boolean): string[] {
  const { failures, near, bounds, inside } = geometry(views)
  const stack = bounds('effect-stack')
  const hero = bounds('effect-hero')
  const form = bounds('effect-form')
  const gradient = bounds('gradient')
  const particles = bounds('particles')
  const confetti = bounds('confetti')
  const after = bounds('effect-after')
  near(gradient.height, expanded ? 240 : 300, 'gradient height')
  near(hero.height, gradient.height, 'gradient column height')
  near(gradient.y, stack.y, 'gradient starts at the top')
  near(form.y - gradient.y - gradient.height, 24, 'gap after gradient')
  near(particles.y, form.y, 'particles start at the top')
  near(particles.height, expanded ? 200 : 160, 'particle field height')
  near(confetti.y - particles.y - particles.height, 24, 'gap after particles')
  near(confetti.height, bounds('confetti-content').height, 'confetti content height')
  near(confetti.height, expanded ? 81 : 121, 'confetti resize')
  near(after.y - confetti.y - confetti.height, 24, 'gap after confetti')
  near(form.height, 481, 'form height')
  near(stack.height, gradient.height + 24 + 481, 'stack height')
  inside(stack, form, 'form')
  inside(form, after, 'last sibling')
  return failures
}

/** Core views and auto-sized Boxes keep their natural height inside a Mavis Column, with or without overflow. */
export function checkNativeLayout(views: Record<string, Bounds>, scroll = false): string[] {
  const { failures, near, bounds } = geometry(views)
  const column = bounds('native-layout')
  for (const id of ['core-grid', 'core-stack', 'box-fixed'])
    near(bounds(id).height, 58, `${id} height`)
  near(
    bounds('core-grid-auto').height,
    bounds('core-grid-label').height,
    'Core grid content height',
  )
  near(
    bounds('core-stack-auto').height,
    bounds('core-stack-label').height,
    'Core stack content height',
  )
  near(bounds('box-auto').height, bounds('box-auto-content').height, 'Box content height')
  near(bounds('box-auto-layer').height, bounds('box-auto').height, 'Box layer height')
  near(bounds('box-auto-layer').width, bounds('box-auto').width, 'Box layer width')
  for (const [index, id] of nativeLayoutChildren.entries()) {
    const child = bounds(id)
    near(child.width, column.width - 40, `${id} stretches to the column`)
    if (index === 0) continue
    const previous = bounds(nativeLayoutChildren[index - 1]!)
    near(child.y - previous.y - previous.height, 16, `gap before ${id}`)
  }
  // A Core view that opts into shrinking keeps its height until a bounded Screen really overflows.
  const shrinking = views['core-grid-shrink']
  const last = bounds(nativeLayoutChildren.at(-1)!)
  if (!shrinking) failures.push('Missing layout for core-grid-shrink')
  else if (scroll || bounds('filler').height < 100) {
    near(shrinking.height, 58, 'core-grid-shrink height without overflow')
    near(shrinking.y - last.y - last.height, 16, 'gap before core-grid-shrink')
  } else if (shrinking.height > 50) {
    failures.push(`core-grid-shrink did not shrink on overflow: ${shrinking.height}`)
  }
  return failures
}
