import type { DesktopComponent } from '../contract.js'

const scrollMotion =
  'Scroll-linked motion has no desktop driver yet (#472); the bar stays expanded.'

/** The desktop contract of the navigation family. Data only: it imports no code. */
export const navigationContracts: Readonly<Record<string, DesktopComponent>> = Object.freeze({
  MAppBar: {
    props: [
      'id',
      'title',
      'subtitle',
      'back',
      'backLabel',
      'navigateBack',
      'condensed',
      'motionScroll',
      'condenseDistance',
      'onBack',
      'onError',
    ],
    inert: {
      motionScroll: scrollMotion,
      condenseDistance: 'Read only with motionScroll, which has no desktop driver yet (#472).',
    },
    slots: ['leading', 'actions'],
  },
  MTabBar: {
    props: [
      'id',
      'label',
      'modelValue',
      'items',
      'disabled',
      'currentLabel',
      'safeArea',
      'onError',
    ],
    inert: {
      safeArea: 'A window has no viewport inset of its own; MScreen keeps the host insets.',
    },
  },
  MTabs: {
    props: [
      'id',
      'accessibilityHidden',
      'grow',
      'shrink',
      'width',
      'keepAlive',
      'modelValue',
      'tabs',
      'label',
      'disabled',
      'onUpdate:modelValue',
    ],
    slots: ['default'],
  },
  MNavigationRail: {
    props: [
      'id',
      'label',
      'groups',
      'modelValue',
      'collapsed',
      'disabled',
      'collapsible',
      'collapseLabel',
      'expandLabel',
      'currentLabel',
      'onUpdate:collapsed',
      'onError',
    ],
    slots: ['header', 'footer'],
  },
  MBreadcrumb: { props: ['id', 'label', 'items', 'maxItems', 'expandLabel', 'onError'] },
  MPagination: {
    props: [
      'modelValue',
      'total',
      'pageSize',
      'siblingCount',
      'label',
      'previousLabel',
      'nextLabel',
      'pageLabel',
      'currentLabel',
      'statusText',
      'emptyLabel',
      'invalidPageLabel',
      'loading',
      'disabled',
      'onUpdate:modelValue',
    ],
  },
  MSteps: {
    props: [
      'steps',
      'modelValue',
      'label',
      'disabled',
      'loading',
      'currentLabel',
      'completeLabel',
      'errorLabel',
      'onUpdate:modelValue',
    ],
  },
})
