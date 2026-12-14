// A person performs each gesture. This module never synthesizes touches.
import { Application } from '@nativescript/core'

const prompts = {
  zigzag: 'Left 60 pt and back three times. Hold and lift.',
  circle: 'One small circle, starting left. Hold and lift.',
  line: 'Slowly left 72 pt. Hold and lift.',
  flick: 'Flick left 42 pt and lift immediately.',
}

export async function manual({ cases, batch, sampleId, prompt, events, output, write, wait }) {
  if (NSBundle.mainBundle.bundleIdentifier !== 'com.getcortexlabs.mavis.measure515')
    throw Error('Unexpected test bundle')
  if (typeof JoltPredictionTrace === 'undefined') throw Error('Missing iOS trace observer')
  let observer
  let interrupted = false
  const suspend = () => {
    interrupted = true
    observer?.stop()
    observer = undefined
  }
  Application.on(Application.suspendEvent, suspend)
  try {
    write({ output })
    for (let index = 0; index < cases.length; index++) {
      batch.value = index
      const info = cases[index]
      for (const [path, instruction] of Object.entries(prompts)) {
        const step = output.length + 1
        const hint = step + '/96 · ' + instruction
        prompt.value = 'Wait · ' + hint
        sampleId.value++
        await wait(1200)
        const trace = globalThis.mavisTrace
        const view = trace?.view?.nativeViewProtected
        if (interrupted || !view?.window || trace.predict !== info.predict || trace.moves.length)
          throw Error('Missing fresh drag or early touch at step ' + step)
        events.length = 0
        prompt.value = 'Go · ' + hint
        observer = JoltPredictionTrace.startView(view)
        const deadline = Date.now() + 30000
        while (!trace.releases.length && !interrupted && Date.now() < deadline) await wait(50)
        if (interrupted || !trace.releases.length)
          throw Error('Interrupted or missing release at step ' + step)
        const data = JSON.parse(observer.stop())
        observer = undefined
        prompt.value = 'Wait · ' + hint
        await wait(600)
        const result = {
          ...info,
          path,
          ...data,
          moves: trace.moves.slice(),
          offsets: trace.offsets.slice(),
          releases: trace.releases.slice(),
          events: events.slice(),
          attached: Boolean(view.window),
        }
        output.push(result)
        write({ output })
        if (
          interrupted ||
          data.touches.filter((sample) => sample[3] === 0).length !== 1 ||
          data.touches.at(-1)?.[3] !== 2 ||
          !data.frames.length ||
          trace.releases.length !== 1 ||
          !trace.moves.length ||
          Boolean(trace.offsets.length) !== info.predict
        )
          throw Error('Invalid contact at step ' + step)
      }
    }
    write({ output, done: true })
    prompt.value = 'Complete · 96 gestures saved'
  } finally {
    observer?.stop()
    Application.off(Application.suspendEvent, suspend)
  }
}
