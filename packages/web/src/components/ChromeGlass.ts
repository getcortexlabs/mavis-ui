import { defineComponent, h, onMounted, ref, watchEffect } from 'vue'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import type { ChromeMaterial } from '@getcortexlabs/mavis-core'
import { shallowRef } from 'vue'
import { useMotionContext } from '../motion-context.js'

export function useChromeGlass(material: () => ChromeMaterial | undefined) {
  const { theme } = useMavisTheme()
  const transparent = ref(false)
  const mounted = ref(false)
  onMounted(() => {
    mounted.value = true
  })
  watchEffect(
    (cleanup) => {
      if (
        !mounted.value ||
        (material() ?? theme.value.chromeMaterial) !== 'glass' ||
        typeof window === 'undefined' ||
        !window.matchMedia
      )
        return
      const query = window.matchMedia(
        '(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)',
      )
      const sync = () => {
        transparent.value = !query.matches
      }
      query.addEventListener('change', sync)
      sync()
      cleanup(() => {
        query.removeEventListener('change', sync)
        transparent.value = false
      })
    },
    { flush: 'sync' },
  )
  return () => transparent.value && (material() ?? theme.value.chromeMaterial) === 'glass'
}

export const ChromeGlass = defineComponent({
  name: 'MWebChromeGlass',
  props: { capsule: Boolean },
  setup(props, { slots }) {
    const { theme } = useMavisTheme()
    const context = useMotionContext()
    const element = ref<HTMLElement>()
    const driver = shallowRef<typeof import('@rafaelaugusto/jolt/web/glass').glass>()
    onMounted(() => {
      void import('@rafaelaugusto/jolt/web/glass').then(
        ({ glass }) => {
          driver.value = glass
        },
        () => {}, // The chrome still paints its opaque fallback.
      )
    })
    watchEffect(
      (cleanup) => {
        const target = element.value
        const webGlass = driver.value
        if (!target || !webGlass) return
        const surface = theme.value.colors.surface
        // Resolve the theme colour over an opaque base, including translucent palettes.
        const canvas = target.ownerDocument.createElement('canvas')
        canvas.width = canvas.height = 1
        const paint = canvas.getContext('2d')!
        paint.fillStyle = theme.value.appearance === 'dark' ? '#211c2b' : '#ffffff'
        paint.fillRect(0, 0, 1, 1)
        paint.fillStyle = surface
        paint.fillRect(0, 0, 1, 1)
        const [red, green, blue] = paint.getImageData(0, 0, 1, 1).data
        const lease = context.acquire(target.ownerDocument)
        const glass = webGlass(lease.runtime, target, {
          amount: 0.85,
          radius: 18,
          tint: `rgba(${red}, ${green}, ${blue}, 0.86)`,
          fallbackColor: `rgb(${red}, ${green}, ${blue})`,
        })
        cleanup(() => {
          glass.dispose()
          lease.release()
        })
      },
      { flush: 'post' },
    )
    return () =>
      h(
        'div',
        {
          ref: element,
          class: 'm-chrome-glass',
          style: props.capsule ? { borderRadius: '999px' } : undefined,
        },
        slots.default?.(),
      )
  },
})
