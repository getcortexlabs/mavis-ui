import type { DesktopComponent } from '../contract.js'

/** What a motion region does on desktop; the desktop components guide has the detail. */
export const regionNote =
  'Layout changes, entering and leaving children, viewport entrances, sequences, timelines and named states move on both hosts. Pointer input, physics, scroll headers, retained reorder, shared layout and seekable scenes rest at their final pose.'
const rows = ['itemKeys', 'sourceKey', 'id', 'height'] as const

/** The desktop contract of the structure family. Data only: it imports no code. */
export const structureContracts: Readonly<Record<string, DesktopComponent>> = Object.freeze({
  MStack: {
    props: [
      'id',
      'accessibilityLabel',
      'accessibilityHidden',
      'grow',
      'shrink',
      'padding',
      'paddingX',
      'paddingY',
      'radius',
      'width',
      'height',
      'backgroundColor',
      'gap',
      'justify',
      'align',
      'wrap',
      'motionRegion',
      'direction',
      'responsive',
    ],
    differs: { motionRegion: regionNote },
    slots: ['default'],
  },
  MSeparator: { props: ['id', 'orientation', 'length', 'spacing', 'inset'] },
  MPlatform: { props: ['only'], slots: ['default', 'fallback'] },
  MMasonry: {
    props: ['id', 'label', 'items', 'minColumnWidth', 'columns', 'gap', 'animated', 'emptyLabel'],
    slots: ['item'],
  },
  MResizablePanels: {
    props: [
      'id',
      'label',
      'modelValue',
      'min',
      'max',
      'step',
      'snap',
      'orientation',
      'direction',
      'height',
      'collapsible',
      'disabled',
      'primaryLabel',
      'secondaryLabel',
      'collapseLabel',
      'expandLabel',
      'onUpdate:modelValue',
      'onResize',
    ],
    differs: {
      orientation: 'The Mac shows a resize cursor over the divider; Windows keeps the arrow.',
    },
    slots: ['primary', 'secondary'],
  },
  MVirtualList: {
    props: [
      'id',
      'label',
      'items',
      'itemKey',
      'rowHeight',
      'height',
      'overscan',
      'initialIndex',
      'animated',
      'emptyLabel',
      'motionScroll',
    ],
    inert: {
      animated:
        'Rows that enter or move are placed at once: region motion has no desktop driver yet (#472).',
      motionScroll: 'Scroll-linked motion has no desktop driver yet (#472).',
    },
    slots: ['default', 'empty'],
    handle: ['scrollToIndex', 'realizeKey'],
  },
  MCollapsibleHeader: {
    props: [
      ...rows,
      'title',
      'subtitle',
      'image',
      'expandedHeight',
      'collapsedHeight',
      'sectionHeight',
      'parallax',
      'backLabel',
      'back',
      'topLabel',
      'onBack',
    ],
    slots: ['default', 'item', 'artwork', 'leading', 'actions', 'section'],
    handle: ['preserveAnchor', 'scrollToTop'],
  },
  MRefreshControl: {
    props: [
      ...rows,
      'label',
      'refresh',
      'disabled',
      'threshold',
      'refreshLabel',
      'refreshingLabel',
      'successLabel',
      'errorLabel',
      'retryLabel',
      'cancelLabel',
      'onStateChange',
      'onError',
    ],
    inert: {
      threshold: 'A desktop has no pull gesture: the content is refreshed from a button or a key.',
    },
    differs: {
      refresh:
        'The key is Command-R on the Mac and Control-R on Windows; Windows does not announce the state (#478).',
    },
    slots: ['default', 'item'],
    handle: ['preserveAnchor', 'refresh', 'cancel'],
  },
})
