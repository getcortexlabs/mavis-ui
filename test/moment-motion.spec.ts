import { describe, expect, it } from 'vitest'
import { defineTheme, mavis, momentMotion, momentStagger } from '../packages/core/src/index.js'

describe('expressive moment recipes', () => {
  it('derives bounce and travel from the theme so a calm theme stays calm', () => {
    const calm = defineTheme({
      ...mavis,
      name: 'calm',
      motion: { ...mavis.motion, releaseBounce: 0 },
    })
    const pop = momentMotion(mavis, 'pop')
    expect(pop.keyframes).toEqual({ scale: [0.4, 1], opacity: [0, 1] })
    expect(pop.transition).toMatchObject({ type: 'spring', duration: mavis.motion.releaseDuration })
    expect(pop.transition.bounce).toBeGreaterThan(0)
    expect(pop.transition.bounce).toBeLessThanOrEqual(0.6)
    expect(momentMotion(calm, 'pop').transition.bounce).toBe(0)
    expect(momentMotion(calm, 'arrive').transition.bounce).toBe(0)
  })

  it('returns every moment to rest and keeps a refusal symmetric', () => {
    const bump = (momentMotion(mavis, 'bump').keyframes as { scale: number[] }).scale
    expect(bump[0]).toBe(1)
    expect(bump.at(-1)).toBe(1)
    expect(bump[1]).toBeGreaterThan(1)
    const shake = (momentMotion(mavis, 'shake').keyframes as { x: number[] }).x
    expect(shake[0]).toBe(0)
    expect(shake.at(-1)).toBe(0)
    expect(shake[1]).toBe(-shake[2]!)
    expect(momentMotion(mavis, 'arrive').keyframes).toMatchObject({ opacity: [0, 1] })
    expect(momentMotion(mavis, 'leave').transition.duration).toBe(mavis.motion.exitDuration)
  })

  it('rejects an invalid theme like every other recipe', () => {
    const broken = { ...mavis, motion: { ...mavis.motion, releaseBounce: 2 } }
    expect(() => momentMotion(broken, 'pop')).toThrow(RangeError)
  })

  it('bounds the stagger so a long list never waits for its tail', () => {
    const step = Math.round(mavis.motion.enterDuration / 4)
    expect(momentStagger(mavis, 0)).toBe(0)
    expect(momentStagger(mavis, 2)).toBe(step * 2)
    expect(momentStagger(mavis, 40)).toBe(step * 6)
    expect(momentStagger(mavis, 40, 3)).toBe(step * 3)
    expect(momentStagger(mavis, -1)).toBe(0)
    expect(momentStagger(mavis, Number.NaN)).toBe(0)
  })
})
