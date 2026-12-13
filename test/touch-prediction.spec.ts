import { describe, expect, it } from 'vitest'
import { createSSRApp, defineComponent, h } from 'vue'
import { renderToString } from '@vue/server-renderer'
import { useTouchPrediction } from '../packages/core/src/vue/index.js'
import { createMavis, createMavisServices } from '../packages/web/src/index.js'

const Probe = defineComponent({
  setup: () => () => h('span', String(useTouchPrediction())),
})

const render = (plugin: { install(app: never): void }) => {
  const app = createSSRApp(Probe)
  app.use(plugin as never)
  return renderToString(app)
}

describe('touch prediction setting', () => {
  it('is off unless the application turns it on', async () => {
    expect(await render(createMavis())).toBe('<span>false</span>')
    expect(await render(createMavis({ touchPrediction: true }))).toBe('<span>true</span>')
    expect(await render(createMavisServices({ touchPrediction: true }))).toBe('<span>true</span>')
    expect(await renderToString(createSSRApp(Probe))).toBe('<span>false</span>')
  })

  it('rejects a value that is not a boolean', () => {
    expect(() => createSSRApp(Probe).use(createMavis({ touchPrediction: 'yes' as never }))).toThrow(
      TypeError,
    )
  })
})
