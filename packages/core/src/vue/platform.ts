import {
  defineComponent,
  inject,
  type InjectionKey,
  type PropType,
  type SlotsType,
} from '@vue/runtime-core'

const platforms = ['web', 'ios', 'android', 'macos', 'windows'] as const
const targets = [...platforms, 'native', 'desktop'] as const

/**
 * Every renderer supplies its own platform explicitly.
 */
export type MavisPlatform = (typeof platforms)[number]
/** `native` is the mobile renderer, on iOS and Android; `desktop` is the Mac and Windows hosts. */
export type MavisPlatformTarget = (typeof targets)[number]
export type MavisPlatformContext = Readonly<{
  platform: MavisPlatform
  isWeb: boolean
  /** The NativeScript renderer: iOS and Android. */
  isNative: boolean
  isIOS: boolean
  isAndroid: boolean
  /** The desktop hosts: the Mac and Windows. */
  isDesktop: boolean
  isMacOS: boolean
  isWindows: boolean
}>

/** @internal Supplied by the renderer, including services-only installation. */
export const platformKey: InjectionKey<MavisPlatformContext> = Symbol('mavis-platform')

/** @internal No browser globals, viewport detection or mutable process-wide state. */
export function createPlatformContext(platform: MavisPlatform): MavisPlatformContext {
  if (!platforms.includes(platform)) throw new RangeError('Unknown Mavis platform.')
  return Object.freeze({
    platform,
    isWeb: platform === 'web',
    isNative: platform === 'ios' || platform === 'android',
    isIOS: platform === 'ios',
    isAndroid: platform === 'android',
    isDesktop: platform === 'macos' || platform === 'windows',
    isMacOS: platform === 'macos',
    isWindows: platform === 'windows',
  })
}

export function useMavisPlatform(): MavisPlatformContext {
  const platform = inject(platformKey, undefined)
  if (!platform)
    throw new Error(
      'Install createMavis() or createMavisServices() in this app before using Mavis platform APIs.',
    )
  return platform
}

export const platformProps = {
  only: {
    type: [String, Array] as PropType<MavisPlatformTarget | readonly MavisPlatformTarget[]>,
    required: true as const,
  },
}

/** Only the selected slot is evaluated; excluded children never run setup or mount. */
export const MPlatform = defineComponent({
  name: 'MPlatform',
  inheritAttrs: false,
  props: platformProps,
  slots: Object as SlotsType<{ default: () => unknown; fallback: () => unknown }>,
  setup(props, { slots }) {
    const platform = useMavisPlatform()
    return () => {
      const only: readonly MavisPlatformTarget[] = Array.isArray(props.only)
        ? props.only
        : [props.only]
      if (!only.length || only.some((target) => !targets.includes(target)))
        throw new RangeError(
          'MPlatform.only requires web, native, ios, android, desktop, macos, windows, or a non-empty array of these targets.',
        )
      const matches = only.some(
        (target) =>
          target === platform.platform ||
          (target === 'native' && platform.isNative) ||
          (target === 'desktop' && platform.isDesktop),
      )
      return matches ? slots.default?.() : slots.fallback?.()
    }
  },
})
