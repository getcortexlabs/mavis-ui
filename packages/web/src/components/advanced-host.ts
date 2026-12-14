import { defineComponent, h, mergeProps, ref } from 'vue'

export const Host = defineComponent({
  inheritAttrs: false,
  props: { label: String },
  setup(props, { attrs, slots, expose }) {
    const root = ref<HTMLElement>()
    expose({
      focus(id?: string) {
        const el = id ? root.value?.ownerDocument.getElementById(id) : root.value
        if (el && root.value?.contains(el)) el.focus({ preventScroll: true })
      },
    })
    return () =>
      h(
        'section',
        mergeProps(attrs, {
          ref: root,
          'aria-label': props.label,
          tabindex: -1,
          style: { minWidth: 0 },
        }),
        slots.default?.(),
      )
  },
})
