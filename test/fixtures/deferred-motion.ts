import { createSSRApp, h, KeepAlive, ref } from 'vue'
import { MButton, MSwipeDeck } from '@getcortexlabs/mavis-web'
import { createMavisServices } from '@getcortexlabs/mavis-web/services'
import { deckDiagnostics } from '@getcortexlabs/mavis-core/vue'

export function fixture() {
  const label = ref('')
  const mounted = ref(true)
  const visible = ref(true)
  const graphs: { readonly disposed: boolean; readonly events: number }[] = []
  const items = [
    { id: 'first', title: 'Forest' },
    { id: 'second', title: 'Coast' },
  ]
  const app = createSSRApp({
    render: () =>
      h('section', [
        mounted.value
          ? h(MButton, {
              id: 'load',
              text: 'Go',
              loadingIndicator: 'none',
              loading: !!label.value,
              loadingText: label.value,
            })
          : null,
        mounted.value
          ? h(KeepAlive, null, {
              default: () =>
                visible.value
                  ? h(MSwipeDeck, {
                      id: 'stack',
                      label: 'Choose',
                      items,
                      modelValue: 'first',
                      height: 180,
                      threshold: 90,
                    })
                  : null,
            })
          : null,
      ]),
  })
  app.use(createMavisServices())
  app.provide(deckDiagnostics, { attach: (graph) => graphs.push(graph), move: () => {} })
  return {
    app,
    change: (text: string) => {
      label.value = text
    },
    detach: () => {
      mounted.value = false
    },
    toggle: () => {
      visible.value = !visible.value
    },
    counts: () => [
      graphs.length,
      graphs.filter((g) => !g.disposed).length,
      graphs.reduce((sum, g) => sum + g.events, 0),
    ],
  }
}
