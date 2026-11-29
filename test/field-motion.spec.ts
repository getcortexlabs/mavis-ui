import { describe, expect, it } from 'vitest'
import { h, createSSRApp } from 'vue'
import { renderToString } from '@vue/server-renderer'
import { MInput, MPinInput, MNumberInput, createMavis } from '../packages/web/src/index.js'
import {
  floatingLabelOffset,
  floatingLabelPose,
  focusRingPose,
} from '../packages/core/src/input-motion.js'
import { mavis } from '../packages/core/src/index.js'

const geometry = {
  fieldHeight: 52,
  fontSize: 16,
  raisedFontSize: 12,
  lineHeight: 1.5,
  inset: 30,
  multiline: false,
  paddingY: 14,
  border: 1,
}
const ssr = (render: () => ReturnType<typeof h>) =>
  renderToString(createSSRApp({ render }).use(createMavis()))

describe('field motion', () => {
  it('raises a floating label onto the border at the caption size and rests it over the text', () => {
    const rest = floatingLabelPose({ ...geometry, raised: false })
    const raised = floatingLabelPose({ ...geometry, raised: true })
    expect(rest).toEqual({ inset: 30, center: 26, fontSize: 16 })
    expect(raised).toEqual({ inset: 0, center: 0.5, fontSize: 12 })
    expect(floatingLabelOffset(rest, raised)).toEqual({ x: -30, y: -25.5, scale: 0.75 })
    expect(floatingLabelOffset(rest, raised, true).x).toBe(30)
    expect(floatingLabelOffset(raised, rest).scale).toBeCloseTo(4 / 3)
    expect(floatingLabelOffset(rest, rest)).toEqual({ x: 0, y: 0, scale: 1 })
    const multiline = floatingLabelPose({ ...geometry, multiline: true, raised: false })
    expect(multiline.center).toBe(1 + 14 + 12)
    expect(focusRingPose(true)).toEqual({ opacity: 1, scale: 1 })
    expect(focusRingPose(false).opacity).toBe(0)
  })

  it('renders a floating label in place on the server, without a transform to wait for', async () => {
    const empty = await ssr(() =>
      h(MInput, { label: 'City', floatingLabel: true, placeholder: 'Where?', modelValue: '' }),
    )
    expect(empty).toMatch(/<label for="[^"]+" class="m-input-float"[^>]*>City<\/label>/)
    expect(empty).not.toContain('placeholder=')
    expect(empty).not.toMatch(/class="m-input-float"[^>]*transform/)
    expect(empty).toContain('font-size:16px')
    const filled = await ssr(() =>
      h(MInput, {
        label: 'City',
        floatingLabel: true,
        placeholder: 'Where?',
        modelValue: 'Recife',
      }),
    )
    expect(filled).toContain('data-raised')
    expect(filled).toContain('placeholder="Where?"')
    expect(filled).toMatch(
      new RegExp(`class="m-input-float"[^>]*font-size:${mavis.typography.caption.fontSize}px`),
    )
    const plain = await ssr(() => h(MInput, { label: 'City', placeholder: 'Where?' }))
    expect(plain).not.toContain('m-input-float')
    expect(plain).toContain('placeholder="Where?"')
    expect(plain).toContain('class="m-input-ring" aria-hidden="true"')
  })

  it('keeps pin digits in decorative cells and step buttons in their own boxes', async () => {
    const pin = await ssr(() => h(MPinInput, { label: 'Code', length: 4, modelValue: '0412' }))
    const digits = [...pin.matchAll(/class="m-box m-pin-cell"[^>]*><p[^>]*>(\d)<\/p>/g)]
    expect(digits.map((match) => match[1])).toEqual(['0', '4', '1', '2'])
    expect(pin).toContain('class="m-pin-cells" aria-hidden="true"')
    const number = await ssr(() =>
      h(MNumberInput, { label: 'Quantity', modelValue: 2, min: 0, max: 4 }),
    )
    expect([...number.matchAll(/<div class="m-box"[^>]*><button/g)]).toHaveLength(2)
  })
})
