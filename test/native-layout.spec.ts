import { expect, it } from 'vitest'
import { checkEffectLayout, type Bounds } from './layout-contract.js'

const frame = (y: number, height: number): Bounds => ({ x: 16, width: 370, y, height })

it('catches a stretched effect host even when the gradient keeps its declared height (#505)', () => {
  const form = (y: number) => ({
    'effect-form': frame(y, 481),
    particles: frame(y, 160),
    confetti: frame(y + 184, 121),
    'confetti-content': frame(y + 184, 121),
    'effect-after': frame(y + 329, 152),
  })
  const stack = frame(146, 805)
  const reported = {
    'effect-stack': stack,
    'effect-hero': frame(146, 805),
    gradient: frame(398, 300),
    ...form(975),
  }
  expect(checkEffectLayout(reported, false)).toEqual(
    expect.arrayContaining([
      'gradient column height: expected 300, got 805',
      'gradient starts at the top: expected 146, got 398',
      'form extends outside its parent',
    ]),
  )
  const corrected = {
    'effect-stack': stack,
    'effect-hero': frame(146, 300),
    gradient: frame(146, 300),
    ...form(470),
  }
  expect(checkEffectLayout(corrected, false)).toEqual([])
})
