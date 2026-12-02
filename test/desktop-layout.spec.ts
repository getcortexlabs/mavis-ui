import { describe, expect, it } from 'vitest'
import { layoutTree, type LayoutNode, type LayoutProps } from '../packages/desktop/src/layout'

const box = (props: LayoutProps = {}, children: LayoutNode[] = []): LayoutNode => ({
  props,
  children,
})
let measures = 0
/** Eight points a character and twenty a line, wrapping at the width it is given. */
const text = (characters: number, props: LayoutProps = {}): LayoutNode => ({
  props,
  children: [],
  measure(width) {
    measures++
    const natural = characters * 8
    if (!Number.isFinite(width) || width >= natural) return { width: natural, height: 20 }
    return { width, height: Math.ceil(natural / Math.max(1, width)) * 20 }
  },
})
const fixed = (width: number, height: number, props: LayoutProps = {}) =>
  box({ width, height, ...props })
const frames = (node: LayoutNode) =>
  node.children.map(({ frame }) => [frame!.x, frame!.y, frame!.width, frame!.height])
const root = (child: LayoutNode, width = 400, height = 300) => {
  const node = box({ layout: 'layers' }, [child])
  layoutTree(node, width, height)
  return child
}

describe('desktop layout', () => {
  it('stacks a column, stretching children across the padded width', () => {
    const column = root(box({ paddingX: 16, paddingY: 12, gap: 8 }, [text(10), fixed(50, 30)]))
    expect(frames(column)).toEqual([
      [16, 12, 368, 20],
      [16, 40, 50, 30],
    ])
  })

  it('lets a column align children to their own width', () => {
    const column = root(box({ align: 'center' }, [text(10), fixed(100, 10, { alignSelf: 'end' })]))
    expect(frames(column)).toEqual([
      [160, 0, 80, 20],
      [300, 20, 100, 10],
    ])
  })

  it('shares the free height of a column by grow and places the rest by justify', () => {
    const grown = root(box({ gap: 10 }, [fixed(10, 40), box({ grow: 1 }), fixed(10, 50)]))
    expect(frames(grown).map((frame) => [frame[1], frame[3]])).toEqual([
      [0, 40],
      [50, 190],
      [250, 50],
    ])
    for (const [justify, tops] of [
      ['center', [100, 150]],
      ['end', [200, 250]],
      ['between', [0, 250]],
      ['around', [50, 200]],
    ] as const) {
      const column = root(box({ justify }, [fixed(10, 50), fixed(10, 50)]))
      expect(frames(column).map((frame) => frame[1])).toEqual(tops)
    }
  })

  it('sizes a row from its children instead of dividing it evenly', () => {
    const row = root(box({ direction: 'row', gap: 10 }, [fixed(60, 20), text(5), fixed(100, 40)]))
    expect(frames(row)).toEqual([
      [0, 140, 60, 20],
      [70, 140, 40, 20],
      [120, 130, 100, 40],
    ])
  })

  it('gives the remaining width of a row to the child that grows', () => {
    const row = root(
      box({ direction: 'row', gap: 8, align: 'start' }, [
        fixed(32, 32),
        text(80, { width: 0, grow: 1 }),
        fixed(44, 44),
      ]),
    )
    expect(frames(row)).toEqual([
      [0, 0, 32, 32],
      [40, 0, 308, 60],
      [356, 0, 44, 44],
    ])
  })

  it('shrinks text in a row so it wraps, and leaves children that do not shrink alone', () => {
    const row = root(
      box({ direction: 'row', align: 'start' }, [text(60, { shrink: 1 }), fixed(100, 20)]),
      300,
    )
    expect(frames(row)).toEqual([
      [0, 0, 200, 60],
      [200, 0, 100, 20],
    ])
  })

  it('resolves percentages against the content width of the row', () => {
    const row = root(
      box({ direction: 'row', gap: 20, paddingX: 10 }, [
        box({ width: '50%', height: 10, shrink: 1 }),
        box({ width: '50%', height: 10, shrink: 1 }),
      ]),
    )
    expect(frames(row).map((frame) => [frame[0], frame[2]])).toEqual([
      [10, 180],
      [210, 180],
    ])
  })

  it('justifies a row and stretches children to the tallest one', () => {
    const row = box({ direction: 'row', justify: 'between', align: 'stretch' }, [
      box({ width: 50 }, [fixed(10, 10)]),
      fixed(50, 80),
    ])
    root(box({}, [row]))
    expect(frames(row)).toEqual([
      [0, 0, 50, 80],
      [350, 0, 50, 80],
    ])
  })

  it('wraps a row into lines, each with its own height', () => {
    const row = root(
      box({ direction: 'row', wrap: true, gap: 10, align: 'start' }, [
        fixed(180, 20),
        fixed(180, 40),
        fixed(180, 30),
      ]),
      400,
    )
    expect(frames(row)).toEqual([
      [0, 0, 180, 20],
      [190, 0, 180, 40],
      [0, 50, 180, 30],
    ])
  })

  it('lays a grid out with fixed columns, a minimum column width and spans', () => {
    const cells = () => [text(4), fixed(10, 50), text(4, { span: 2 }), text(4)]
    const three = root(box({ layout: 'grid', columns: 3, gap: 20 }, cells()))
    expect(frames(three)).toEqual([
      [0, 0, 120, 50],
      [140, 0, 10, 50],
      [0, 70, 260, 20],
      [280, 70, 120, 20],
    ])
    const fitted = root(box({ layout: 'grid', minColumnWidth: 150, gap: 20 }, cells()), 400)
    expect(frames(fitted).map((frame) => [frame[0], frame[1], frame[2]])).toEqual([
      [0, 0, 190],
      [210, 0, 10],
      [0, 70, 400],
      [0, 110, 190],
    ])
    const narrow = root(
      box({ layout: 'grid', columns: 3, minColumnWidth: 150, gap: 20 }, cells()),
      200,
    )
    expect(frames(narrow).map((frame) => frame[2])).toEqual([200, 10, 200, 200])
  })

  it('overlaps layers, keeping sized layers at the top left unless they say otherwise', () => {
    const layer = root(
      box({ layout: 'layers', width: 88, height: 88, alignSelf: 'start', justifySelf: 'start' }, [
        box(),
        fixed(36, 36, { alignSelf: 'center', justifySelf: 'center' }),
        fixed(18, 18, { justifySelf: 'end', alignSelf: 'start' }),
        fixed(10, 10),
      ]),
    )
    expect(frames(layer)).toEqual([
      [0, 0, 88, 88],
      [26, 26, 36, 36],
      [70, 0, 18, 18],
      [0, 0, 10, 10],
    ])
  })

  it('scrolls content taller than the viewport and fills the viewport otherwise', () => {
    const tall = root(box({ scroll: 'y', gap: 10 }, [fixed(10, 200), fixed(10, 200)]))
    expect(tall.frame).toEqual({ x: 0, y: 0, width: 400, height: 300 })
    expect(tall.contentSize).toEqual({ width: 400, height: 410 })
    const short = root(box({ scroll: 'y' }, [fixed(10, 100), box({ grow: 1 })]))
    expect(short.contentSize).toEqual({ width: 400, height: 300 })
    expect(frames(short)[1]).toEqual([0, 100, 400, 200])
    const wide = root(box({ scroll: 'x', direction: 'row' }, [fixed(300, 10), fixed(300, 10)]))
    expect(wide.contentSize).toEqual({ width: 600, height: 300 })
  })

  it('takes hidden and absolute children out of the flow', () => {
    const column = root(
      box({ paddingY: 10 }, [
        fixed(10, 50),
        fixed(10, 50, { hidden: true }),
        box({ absolute: true }, [fixed(10, 10)]),
        fixed(10, 50),
      ]),
    )
    expect(frames(column)).toEqual([
      [0, 10, 10, 50],
      [0, 0, 0, 0],
      [0, 0, 400, 300],
      [0, 60, 10, 50],
    ])
  })

  it('gives a node with a ratio the height its width implies', () => {
    const picture = box({ aspectRatio: 2 })
    const leaf = text(10, { aspectRatio: 4 })
    const pinned = box({ aspectRatio: 2, height: 30 })
    const column = root(box({ direction: 'column', align: 'stretch' }, [picture, leaf, pinned]))
    expect(frames(column)).toEqual([
      [0, 0, 400, 200],
      [0, 200, 400, 100],
      [0, 300, 400, 30],
    ])
    const row = root(
      box({ direction: 'row', align: 'start' }, [box({ width: 120, aspectRatio: 1.5 })]),
    )
    expect(frames(row)).toEqual([[0, 0, 120, 80]])
  })

  it('moves a node by its offset from where its parent placed it', () => {
    const popover = fixed(100, 40, { justifySelf: 'start', alignSelf: 'start' })
    popover.props.offsetX = 30
    popover.props.offsetY = 12
    const layer = root(box({ layout: 'layers' }, [popover]))
    expect(frames(layer)).toEqual([[30, 12, 100, 40]])
  })

  it('centres content inside a minimum height', () => {
    const button = box(
      { direction: 'row', justify: 'center', align: 'center', minHeight: 44, paddingX: 16 },
      [text(4)],
    )
    root(box({ align: 'start' }, [button]))
    expect(button.frame).toEqual({ x: 0, y: 0, width: 64, height: 44 })
    expect(frames(button)).toEqual([[16, 12, 32, 20]])
  })

  it('lays a stretched column out again with the height its row gives it', () => {
    const short = box({ justify: 'end', width: 100 }, [fixed(10, 10)])
    root(box({}, [box({ direction: 'row', align: 'stretch' }, [short, fixed(100, 120)])]))
    expect(short.frame!.height).toBe(120)
    expect(frames(short)).toEqual([[0, 110, 10, 10]])
  })

  it('measures each leaf a bounded number of times however deep the tree is', () => {
    let tree = text(40)
    for (let depth = 0; depth < 10; depth++)
      tree = box(
        depth % 2
          ? { direction: 'row', align: 'stretch', gap: 4 }
          : { paddingX: 4, paddingY: 4, gap: 4 },
        [tree, depth % 2 ? box({ grow: 1 }, [text(20)]) : text(20)],
      )
    measures = 0
    root(tree, 600, 400)
    expect(measures).toBeLessThan(200)
  })
})
