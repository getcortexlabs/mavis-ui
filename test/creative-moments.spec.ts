import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from '@vue/server-renderer'
import {
  colorContrast,
  colorLuminance,
  parseColor,
  readableInk,
} from '../packages/core/src/creative-controls.js'
import { dayPart } from '../packages/core/src/time.js'
import {
  createMavis,
  MAnimatedText,
  MColorPicker,
  MMarquee,
  MNumberFlow,
} from '../packages/web/src/index.js'

const render = (component: Parameters<typeof h>[0], props: Record<string, unknown>) => {
  const app = createSSRApp({ render: () => h(component as never, props) })
  app.use(createMavis())
  return renderToString(app)
}
const color = (value: string) => parseColor(value)!

describe('creative moments', () => {
  it('measures WCAG luminance and contrast', () => {
    expect(colorLuminance(color('#FFFFFF'))).toBeCloseTo(1)
    expect(colorLuminance(color('#000000'))).toBe(0)
    expect(colorContrast(color('#000000'), color('#FFFFFF'))).toBeCloseTo(21)
    expect(colorContrast(color('#FFFFFF'), color('#000000'))).toBeCloseTo(21)
    expect(colorContrast(color('#777777'), color('#777777'))).toBe(1)
  })
  it('picks the ink that stays legible across every background', () => {
    expect(readableInk(color('#E6C88E'))).toBe('#111111')
    expect(readableInk(color('#213A32'))).toBe('#FFFFFF')
    const [light, deep] = [color('#FFE08A'), color('#5A4A1F')]
    const ink = readableInk(light, deep)
    const worst = (value: string) =>
      Math.min(colorContrast(color(value), light), colorContrast(color(value), deep))
    expect(worst(ink)).toBeGreaterThanOrEqual(worst(ink === '#111111' ? '#FFFFFF' : '#111111'))
  })
  it('names the part of the day at each boundary', () => {
    expect(['00:00', '04:59', '20:00', '23:59'].map(dayPart)).toEqual([
      'night',
      'night',
      'night',
      'night',
    ])
    expect(['05:00', '07:59'].map(dayPart)).toEqual(['dawn', 'dawn'])
    expect(['08:00', '16:59'].map(dayPart)).toEqual(['day', 'day'])
    expect(['17:00', '19:59'].map(dayPart)).toEqual(['dusk', 'dusk'])
    expect(() => dayPart('24:00')).toThrow(RangeError)
  })
  it('writes the preview ink and current colour on the server', async () => {
    const dark = await render(MColorPicker, { label: 'Brand', modelValue: '#213A32' })
    expect(dark).toContain('Aa')
    expect(dark).toContain('#213A32')
    expect(dark).toMatch(/color:\s*#FFFFFF/i)
    const light = await render(MColorPicker, { label: 'Brand', modelValue: '#E6C88E' })
    expect(light).toMatch(/color:\s*#111111/i)
  })
  it('rejects an unknown roll direction or a bounce outside 0 to 1', async () => {
    await expect(render(MNumberFlow, { value: 1, direction: 'sideways' })).rejects.toThrow(
      /direction/,
    )
    await expect(render(MNumberFlow, { value: 1, bounce: 2 })).rejects.toThrow(/bounce/)
    await expect(
      render(MNumberFlow, { value: 1, bounce: 0.4, direction: 'up' }),
    ).resolves.toContain('1')
  })
  it('keeps the trend mark out of the initial render and the accessible name', async () => {
    const html = await render(MNumberFlow, { value: 1200, label: 'Revenue', trend: true })
    expect(html).toContain('m-number-flow-trend')
    expect(html).not.toContain('m-icon')
    expect(html).toContain('aria-label="Revenue: 1,200"')
  })
  it('rejects a negative text delay and wraps the line only when it settles', async () => {
    await expect(render(MAnimatedText, { text: 'Hello', delay: -1 })).rejects.toThrow(/delay/)
    const plain = await render(MAnimatedText, { text: 'Hello', id: 'plain' })
    const settled = await render(MAnimatedText, { text: 'Hello', id: 'settled', settle: true })
    expect(plain.startsWith('<p')).toBe(true)
    expect(settled.startsWith('<div')).toBe(true)
    expect(settled).toContain('id="settled"')
  })
  it('fades the marquee edges only while it moves', async () => {
    const html = await render(MMarquee, {
      label: 'Partners',
      items: [{ id: 'a', label: 'Alpha' }],
    })
    expect(html).not.toContain('mask-image')
  })
})
