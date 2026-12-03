import type { DesktopComponent } from '../contract.js'

/** The desktop contract of the feedback family. Data only: it imports no code. */
export const feedbackContracts: Readonly<Record<string, DesktopComponent>> = Object.freeze({
  MBadge: {
    props: [
      'id',
      'accessibilityLabel',
      'accessibilityHidden',
      'text',
      'size',
      'tone',
      'visible',
      'appear',
      'pulse',
    ],
  },
  MChip: {
    props: [
      'id',
      'accessibilityHidden',
      'grow',
      'shrink',
      'width',
      'label',
      'icon',
      'tone',
      'selectable',
      'modelValue',
      'removable',
      'removeLabel',
      'disabled',
      'onUpdate:modelValue',
      'onRemove',
    ],
  },
  MProgress: {
    props: [
      'id',
      'accessibilityHidden',
      'grow',
      'shrink',
      'width',
      'value',
      'max',
      'indeterminate',
      'label',
      'indeterminateLabel',
      'size',
      'tone',
      'celebrate',
    ],
    inert: {
      celebrate: 'Confetti has no desktop driver; reaching max is shown by the full bar.',
    },
  },
  MSkeleton: {
    props: [
      'id',
      'grow',
      'shrink',
      'width',
      'height',
      'radius',
      'animated',
      'effect',
      'loading',
      'index',
    ],
    differs: {
      effect:
        'shimmer sweeps a highlight across the shape on the Mac; Windows, which does not clip a view to its corners yet (#478), pulses instead.',
    },
    slots: ['default'],
  },
  MToast: {
    props: ['controller', 'closeLabel', 'countdown', 'swipeable'],
    differs: {
      controller:
        'The Mac announces each notification as it arrives; Windows does not announce yet (#478).',
    },
  },
  MTooltip: {
    props: ['id', 'text', 'triggerLabel', 'icon', 'variant', 'disabled', 'delay', 'placement'],
  },
  MNotificationCenter: {
    props: [
      'id',
      'label',
      'modelValue',
      'disabled',
      'animated',
      'filter',
      'allLabel',
      'unreadLabel',
      'readLabel',
      'unreadActionLabel',
      'readAllLabel',
      'dismissLabel',
      'emptyLabel',
      'ungroupedLabel',
      'onUpdate:modelValue',
      'onUpdate:filter',
      'onAction',
    ],
    inert: {
      animated:
        'Notifications arrive, move and leave without motion: region motion has no desktop driver yet (#472).',
    },
  },
})
