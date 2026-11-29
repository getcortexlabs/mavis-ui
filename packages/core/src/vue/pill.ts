import { h, type Component } from '@vue/runtime-core'
import type { MotionSurface } from '../experimental.js'
import type { MavisTheme } from '../theme/types.js'

/**
 * A small count or status pill that hugs its text. A native Box without a width fills its row,
 * so NativeScript draws the pill on the label itself, as MBadge does.
 */
export function pill(
  ui: { Box: Component; Text: Component },
  native: boolean,
  theme: Readonly<MavisTheme>,
  options: { text: string; surface?: MotionSurface; weight?: '600' | '700'; class?: string },
) {
  const { colors, space } = theme
  if (native)
    return h(ui.Text, {
      text: options.text,
      variant: 'caption',
      tone: 'primary',
      motionSurface: options.surface,
      style: {
        backgroundColor: colors.primarySoft,
        fontWeight: options.weight ?? '600',
        padding: `${space.xs} ${space.sm}`,
        borderRadius: 999,
        alignSelf: 'flex-start',
        textAlignment: 'center',
      },
    })
  return h(
    ui.Box,
    {
      motionSurface: options.surface,
      paddingX: 'sm',
      paddingY: 'xs',
      radius: 'full',
      backgroundColor: colors.primarySoft,
      ...(options.class ? { class: options.class } : {}),
    },
    () =>
      h(ui.Text, {
        text: options.text,
        variant: 'caption',
        weight: options.weight ?? '600',
        tone: 'primary',
      }),
  )
}
