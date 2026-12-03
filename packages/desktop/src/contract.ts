/**
 * What the desktop hosts accept, component by component. Adoption diagnostics, the capability
 * report and the components themselves read this one description; it imports data only.
 */
import { chartsContracts } from './contracts/charts.js'
import { choicesContracts } from './contracts/choices.js'
import { datesContracts } from './contracts/dates.js'
import { feedbackContracts } from './contracts/feedback.js'
import { fieldsContracts } from './contracts/fields.js'
import { listsContracts } from './contracts/lists.js'
import { mediaContracts } from './contracts/media.js'
import { motionContracts } from './contracts/motion.js'
import { navigationContracts } from './contracts/navigation.js'
import { overlaysContracts } from './contracts/overlays.js'
import { structureContracts } from './contracts/structure.js'

export interface DesktopComponent {
  /** Every attribute and listener accepted on both hosts. */
  readonly props: readonly string[]
  /** Accepted on the Mac only. */
  readonly macos?: readonly string[]
  /** Accepted on Windows only. */
  readonly windows?: readonly string[]
  /** Accepted so a shared screen stays one file, with no effect on desktop; the note says why. */
  readonly inert?: Readonly<Record<string, string>>
  /** Part of the published contract and refused here, with the reason. */
  readonly refused?: Readonly<Record<string, string>>
  /** Where one host differs from the other for a property both accept. */
  readonly differs?: Readonly<Record<string, string>>
  readonly slots?: readonly string[]
  readonly handle?: readonly string[]
}

/** Read on every component: identity, accessibility and the Web attributes that have no effect. */
export const commonAttributes = Object.freeze([
  'id',
  'testId',
  'role',
  'accessibilityLabel',
  'accessibilityHidden',
  'class',
] as const)

const view = ['id', 'accessibilityLabel', 'accessibilityHidden'] as const
const flex = ['grow', 'shrink'] as const
const box = [
  ...view,
  ...flex,
  'padding',
  'paddingX',
  'paddingY',
  'radius',
  'width',
  'height',
  'backgroundColor',
] as const
const stack = [...box, 'gap', 'justify', 'align', 'wrap', 'motionRegion'] as const
const navigation = ['href', 'navigate', 'target', 'rel'] as const
const noRegion = 'Region motion has no desktop driver yet (#472); the layout is still applied.'
const noForm = 'HTML form participation has no meaning outside the browser.'
const elevation = 'Windows draws the border without the shadow.'

export const desktopComponents: Readonly<Record<string, DesktopComponent>> = Object.freeze({
  MScreen: {
    props: [...view, 'scroll', 'scrollAxis', 'dismissKeyboard', 'motionRegion', 'motionScroll'],
    inert: {
      dismissKeyboard: 'A desktop has no software keyboard to put away.',
      motionRegion: noRegion,
      motionScroll: 'Scroll-linked motion has no desktop driver yet (#472).',
    },
    slots: ['default', 'overlay'],
  },
  MColumn: { props: stack, inert: { motionRegion: noRegion }, slots: ['default'] },
  MRow: { props: stack, inert: { motionRegion: noRegion }, slots: ['default'] },
  MBox: {
    props: [
      ...box,
      'borderWidth',
      'borderColor',
      'motionSurface',
      'motionRegion',
      'perspective',
      'sharedTag',
    ],
    inert: {
      motionRegion: noRegion,
      perspective: 'The desktop drivers animate in the plane only.',
      sharedTag: 'Shared navigation flights have no desktop driver yet (#472).',
    },
    slots: ['default'],
  },
  MGrid: {
    props: [...box, 'gap', 'columns', 'minColumnWidth', 'motionRegion'],
    inert: { motionRegion: noRegion },
    slots: ['default'],
  },
  MText: {
    props: [
      ...view,
      ...flex,
      'text',
      'as',
      'variant',
      'tone',
      'weight',
      'align',
      'wrap',
      'motionSurface',
      'maxLines',
      'selectable',
    ],
    slots: ['default'],
  },
  MSpan: { props: ['text', 'weight', 'tone', 'emphasis'], slots: ['default'] },
  MIcon: {
    props: ['id', 'name', 'size', 'tone', 'label', 'motionSurface', 'systemName', 'replace'],
    inert: {
      systemName: 'SF Symbols are an iOS artwork source; the portable name is drawn.',
      replace: 'Symbol replacement is an iOS effect; the glyph changes at once.',
    },
  },
  MInput: {
    props: [
      'id',
      'accessibilityHidden',
      ...flex,
      'width',
      'modelValue',
      'label',
      'floatingLabel',
      'placeholder',
      'helperText',
      'error',
      'type',
      'name',
      'autocomplete',
      'required',
      'inputmode',
      'form',
      'disabled',
      'readonly',
      'multiline',
      'rows',
      'maxLength',
      'autocapitalize',
      'autocorrect',
      'returnKey',
      'trailingAction',
      'icon',
      'trailingIcon',
      'onUpdate:modelValue',
      'onSubmit',
      'onFocus',
      'onBlur',
      'onAction',
      'onEscape',
    ],
    inert: {
      floatingLabel: 'The label stays above the field.',
      name: noForm,
      form: noForm,
      inputmode: 'A hardware keyboard has one layout.',
      autocapitalize: 'A hardware keyboard does not capitalize for the user.',
      returnKey: 'The Return key has one caption.',
    },
    differs: {
      autocomplete: 'The Mac maps it to a content type; Windows keeps its own suggestions.',
      autocorrect: 'The Mac turns spelling correction on or off; Windows turns spell checking.',
    },
    handle: ['focus', 'blur'],
  },
  MReveal: {
    props: [...box, 'gap', 'justify', 'align', 'wrap', 'show'],
    slots: ['default'],
  },
  MButton: {
    props: [
      ...view,
      ...flex,
      ...navigation,
      'text',
      'variant',
      'size',
      'icon',
      'trailingIcon',
      'disabled',
      'loading',
      'loadingText',
      'loadingIndicator',
      'motionSurface',
      'type',
      'name',
      'value',
      'form',
      'reorderHandle',
      'shortcut',
      'onClick',
      'onError',
    ],
    inert: {
      type: noForm,
      name: noForm,
      value: noForm,
      form: noForm,
      target: 'A destination outside the app always opens in the system browser.',
      rel: 'Link relations belong to the browser.',
    },
    refused: { reorderHandle: 'Retained reorder has no desktop driver yet (#470).' },
    differs: {
      loadingIndicator: 'Every indicator other than none is the system progress ring.',
      shortcut: 'mod is Command on the Mac and Control on Windows.',
    },
    slots: ['default', 'leading', 'trailing'],
  },
  MLink: {
    props: [...view, ...flex, ...navigation, 'text', 'disabled', 'inline', 'onClick', 'onError'],
    inert: {
      target: 'A destination outside the app always opens in the system browser.',
      rel: 'Link relations belong to the browser.',
    },
    slots: ['default'],
  },
  MCard: {
    props: [
      ...box,
      ...navigation,
      'gap',
      'elevation',
      'interactive',
      'disabled',
      'motionSurface',
      'sharedTag',
      'onClick',
      'onError',
    ],
    inert: {
      target: 'A destination outside the app always opens in the system browser.',
      rel: 'Link relations belong to the browser.',
      sharedTag: 'Shared navigation flights have no desktop driver yet (#472).',
    },
    differs: { elevation },
    slots: ['default'],
  },
  MAlert: {
    props: [
      'id',
      'accessibilityHidden',
      ...flex,
      'width',
      'title',
      'description',
      'tone',
      'dismissible',
      'closeLabel',
      'announce',
      'open',
      'onClose',
      'onUpdate:open',
    ],
    slots: ['actions'],
  },
  MEmptyState: {
    props: [
      'id',
      'accessibilityHidden',
      ...flex,
      'width',
      'title',
      'description',
      'icon',
      'tone',
      'compact',
      'titleAs',
      'animated',
    ],
    inert: { animated: 'The artwork is still on desktop (#455).' },
    slots: ['illustration', 'actions'],
  },
  MThemeProvider: {
    props: [
      'theme',
      'themePair',
      'darkTheme',
      'appearance',
      'onUpdate:theme',
      'onUpdate:themePair',
      'onUpdate:appearance',
    ],
    slots: ['default'],
  },
  ...structureContracts,
  ...mediaContracts,
  ...feedbackContracts,
  ...overlaysContracts,
  ...choicesContracts,
  ...fieldsContracts,
  ...navigationContracts,
  ...listsContracts,
  ...datesContracts,
  ...chartsContracts,
  ...motionContracts,
})

/** Attributes a child of MGrid may carry. */
export const gridItemAttributes = Object.freeze(['columnSpan'] as const)

export type DesktopTarget = 'macos' | 'windows'

/** Every attribute a component accepts on one host. */
export function acceptedProps(name: string, target: DesktopTarget): readonly string[] {
  const component = desktopComponents[name]
  if (!component) return []
  return [
    ...commonAttributes,
    ...gridItemAttributes,
    ...component.props,
    ...(component[target] ?? []),
  ]
}

/** Throws for a property the published contract has and the desktop hosts refuse. */
export function checkRefused(name: string, props: Record<string, unknown>) {
  const refused = desktopComponents[name]?.refused
  if (!refused) return
  for (const [key, reason] of Object.entries(refused))
    if (props[key] !== undefined && props[key] !== false)
      throw new Error(`${name}.${key} is not available on desktop. ${reason}`)
}
