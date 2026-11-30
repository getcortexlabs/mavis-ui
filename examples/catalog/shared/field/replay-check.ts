import type { MotionSurface } from '@getcortexlabs/mavis-core/experimental'

/** Run the same deterministic replay on two mounted component surfaces on each renderer. */
export async function checkReplayOwnership(primary: MotionSurface, sibling: MotionSurface) {
  const input = primary.sensor('acceleration', { coordinates: 'device', reducedMotion: 'continue' })
  const other = sibling.sensor('acceleration', { coordinates: 'device', reducedMotion: 'continue' })
  const samples = [0, 100, 200].map((time) => ({ time, values: [time / 10, 0, 0] }))
  const checks: string[] = []
  function verify(name: string, valid: boolean) {
    if (!valid) throw new Error(name)
    checks.push(name)
  }
  function rejectsAdvance(advance: () => void) {
    try {
      advance()
      return false
    } catch {
      return true
    }
  }
  try {
    const witness = sibling.bind({ x: other.x })
    const independent = other.replay(samples, { manual: true })
    independent.advanceTo(0)
    const manual = input.replay(samples, { manual: true })
    verify('no demand', manual.paused && rejectsAdvance(() => manual.advanceTo(100)))
    const binding = primary.bind({ x: input.x })
    manual.advanceTo(100)
    verify('manual delivery', manual.time === 100 && input.snapshot().values[0] === 10)
    manual.pause()
    verify('handle pause', rejectsAdvance(() => manual.advanceTo(200)) && manual.time === 100)
    manual.play()
    input.pause()
    verify('source pause', manual.paused && rejectsAdvance(() => manual.advanceTo(200)))
    input.resume()
    const replacement = input.replay(samples, { manual: true })
    verify('replacement cancels', (await manual.finished) === false)
    manual.stop()
    replacement.advanceTo(200)
    verify('replacement completes', await replacement.finished)
    // Read immediately. A later real device sample can legitimately take over.
    const last = input.snapshot()
    verify('retained provenance', last.sampleSource === 'replay' && last.values[0] === 20)
    independent.advanceTo(100)
    verify('independent consumer', !other.paused && other.snapshot().values[0] === 10)
    const automatic = input.replay(samples)
    automatic.pause()
    const held = automatic.time
    await new Promise((resolve) => setTimeout(resolve, 30))
    verify('automatic clock held', automatic.paused && automatic.time === held)
    automatic.play()
    verify('automatic completion', (await automatic.finished) && automatic.time === 200)
    const pending = input.replay(samples, { manual: true })
    binding.dispose()
    verify('demand removed', pending.paused)
    input.dispose()
    verify('source disposal cancels', (await pending.finished) === false)
    independent.advanceTo(200)
    verify('sibling completes', await independent.finished)
    witness.dispose()
    return checks
  } finally {
    input.dispose()
    other.dispose()
  }
}
