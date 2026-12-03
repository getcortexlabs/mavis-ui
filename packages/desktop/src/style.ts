import {
  fontFamily,
  gridSpan,
  nonNegative,
  resolveDimension,
  resolveRadius,
  resolveSpace,
  validateWeight,
  type FontFamily,
  type FontWeight,
  type MavisTheme,
  type Shadow,
  type TextVariant,
} from '@getcortexlabs/mavis-core'
import type { BoxProps } from '@getcortexlabs/mavis-core/vue'
import type { Length } from './layout.js'

const dimension = (value: BoxProps['width']): Length | undefined => {
  const resolved = resolveDimension(value)
  return resolved === 'auto' ? undefined : resolved
}

/** The box properties of the contract, resolved against the theme into host values. */
export function boxProps(theme: MavisTheme, props: Partial<BoxProps>, defaultShrink = 0) {
  const padding = props.padding === undefined ? undefined : resolveSpace(theme, props.padding)
  return {
    grow: nonNegative(props.grow ?? 0, 'grow'),
    shrink: nonNegative(props.shrink ?? defaultShrink, 'shrink'),
    paddingX: props.paddingX === undefined ? padding : resolveSpace(theme, props.paddingX),
    paddingY: props.paddingY === undefined ? padding : resolveSpace(theme, props.paddingY),
    radius: props.radius === undefined ? undefined : resolveRadius(theme, props.radius),
    width: dimension(props.width),
    height: dimension(props.height),
    backgroundColor: props.backgroundColor,
  }
}

export function shadowValue(shadow: Shadow | undefined) {
  if (!shadow || (!shadow.blur && !shadow.x && !shadow.y && !shadow.spread)) return undefined
  return `${shadow.x} ${shadow.y} ${shadow.blur} ${shadow.spread} ${shadow.color}`
}

export type DesktopTarget = 'macos' | 'windows'

/** The family a control names for itself, or the one of the body text. */
export function familyOf(theme: MavisTheme, target: DesktopTarget, own?: FontFamily) {
  return fontFamily(own ?? theme.typography.body.fontFamily, target)
}

export function typography(
  theme: MavisTheme,
  target: DesktopTarget,
  variant: TextVariant,
  weight?: FontWeight,
) {
  const type = theme.typography[variant]
  return {
    fontSize: type.fontSize,
    fontWeight: weight ? validateWeight(weight) : type.fontWeight,
    fontFamily: fontFamily(type.fontFamily, target),
    lineHeight: type.lineHeight,
    letterSpacing: type.letterSpacing,
  }
}

const ignored = /^(class|data-|aria-(?!label$))/
const roles = new Set([
  'button',
  'link',
  'heading',
  'img',
  'list',
  'listitem',
  'group',
  'status',
  'alert',
  'checkbox',
  'radio',
  'switch',
  'tab',
  'tablist',
  'dialog',
  'none',
  'presentation',
])

/**
 * What a component forwards to its host node from the attributes it did not declare.
 * `class` and `data-*` are Web concerns and have no effect here; anything else unknown is an error,
 * so a screen never renders differently in silence.
 */
export function hostAttrs(
  component: string,
  props: { id?: string; accessibilityLabel?: string; accessibilityHidden?: boolean },
  attrs: Record<string, unknown>,
  listeners: readonly string[] = [],
) {
  const host: Record<string, unknown> = {
    identifier: props.id,
    label: props.accessibilityLabel,
    accessibilityHidden: props.accessibilityHidden || undefined,
  }
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || ignored.test(key) || listeners.includes(key)) continue
    if (key === 'testId') host.identifier = String(value)
    else if (key === 'aria-label') host.label ??= String(value)
    else if (key === 'role') {
      if (!roles.has(String(value)))
        throw new RangeError(`${component} does not know the role "${String(value)}" on desktop.`)
      host.role = value
    } else if (key === 'columnSpan') host.span = gridSpan(value, Number.MAX_SAFE_INTEGER)
    else if (key === 'native') Object.assign(host, value)
    else throw new Error(`${component} does not take ${key} on desktop.`)
  }
  // Spread after a component's own name or identifier, an unset key must not erase it.
  for (const key of Object.keys(host)) if (host[key] === undefined) delete host[key]
  return host
}
