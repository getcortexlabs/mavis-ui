import { describe, expect, it } from 'vitest'
import {
  compareInteractions,
  compareReports,
  summarize,
  validateReport,
} from './performance/report'

function report() {
  const samples: Record<string, number[]> = {}
  const checks: Record<string, unknown> = {
    detachedCards: { captured: 32, loaded: 0, touchObservers: 0, unrestoredScale: 0 },
    detachedDuringPress: { captured: 1, loaded: 0, touchObservers: 0, unrestoredScale: 0 },
  }
  const add = (name: string, count: number) => {
    samples[name] = Array(count).fill(33)
  }
  add('bootstrap-to-frame', 1)
  for (const name of ['theme-32', 'text-32', 'loading-32']) add(name, 20)
  add('slider', 30)
  for (const name of ['reveal-update', 'press-down', 'press-up']) add(name, 10)
  add('motion-frame-interval', 100)
  for (const [count, depth] of [
    [4, 0],
    [4, 2],
    [4, 4],
    [4, 6],
    [8, 0],
    [32, 0],
    [64, 0],
  ])
    add(`mount-${count}-depth-${depth}`, 6)
  for (const path of ['/components/input', '/showcase/profile', '/showcase/focus']) {
    add(`navigate${path}`, 6)
    add(`back${path}`, 6)
    for (let i = 0; i < 6; i++)
      checks[`popped${path}-${i}`] = {
        captured: 2,
        loaded: 0,
        touchObservers: 0,
        unrestoredScale: 0,
      }
  }
  for (const name of ['idleWithControls', 'idleAfterRemoval', 'idleAfterNavigation'])
    checks[name] = { duration: 750, views: 6, viewsAfter: 6, layoutEvents: 0 }
  return {
    version: 1,
    complete: true,
    environment: {
      renderer: 'ios',
      model: 'test-device',
      build: 'debug',
      target: 'simulator',
      suite: 'standard',
      os: '27',
      screen: [390, 844],
      motion: 'full',
      runtime: '9',
      core: '9',
      vue: '3',
      fixture: 'fixture',
      mavis: '26',
      mavisCore: '26',
      jolt: '29',
    },
    samples,
    checks,
  }
}

describe('performance reports', () => {
  it('separates the first observation from warm samples', () => {
    expect(summarize([900, 10, 20, 30, 40, 50], true)).toEqual({
      count: 6,
      first: 900,
      median: 30,
      p95: 50,
      max: 50,
    })
    expect(() => summarize([Number.NaN])).toThrow('Invalid')
  })

  it('rejects missing workloads and retained press observers', () => {
    const data = report()
    expect(() => validateReport(data)).not.toThrow()
    data.checks.detachedDuringPress = {
      captured: 1,
      loaded: 0,
      touchObservers: 1,
      unrestoredScale: 0,
    }
    expect(() => validateReport(data)).toThrow('touchObservers')
    data.checks.detachedDuringPress = {
      captured: 1,
      loaded: 0,
      touchObservers: 0,
      unrestoredScale: 0,
    }
    delete data.samples['slider']
    expect(() => validateReport(data)).toThrow('Missing slider')
  })

  it('rejects idle work and a growing view tree after navigation', () => {
    const data = report()
    data.checks.idleAfterNavigation = { duration: 750, views: 7, viewsAfter: 7, layoutEvents: 0 }
    expect(() => validateReport(data)).toThrow('original view count')
    data.checks.idleAfterNavigation = { duration: 750, views: 6, viewsAfter: 6, layoutEvents: 1 }
    expect(() => validateReport(data)).toThrow('layoutEvents')
  })

  it('compares equivalent environments with an absolute noise allowance', () => {
    const baseline = report()
    const current = report()
    current.samples.slider = Array(30).fill(80)
    expect(compareReports(current, baseline)).toEqual([])
    current.samples.slider = Array(30).fill(100)
    expect(compareReports(current, baseline)).toHaveLength(2)
    current.environment.model = 'different-device'
    expect(() => compareReports(current, baseline)).toThrow('different model')
  })
  it('requires complete native evidence even for a reviewed version change', () => {
    const next = report()
    next.environment.jolt = '30'
    expect(() => compareReports(next, report())).toThrow(/different jolt/)
    const options = { allowVersionChanges: true }
    expect(compareReports(next, report(), options)).toEqual([])
    for (const key of ['target', 'runtime', 'core', 'fixture', 'motion', 'vue'] as const) {
      const other = report()
      other.environment[key] = 'different'
      expect(() => compareReports(next, other, options)).toThrow('different ' + key)
    }
    next.environment.jolt = ''
    expect(() => compareReports(next, report(), options)).toThrow('Missing jolt')
  })
})

describe('matched production interactions', () => {
  function run() {
    return {
      environment: {
        renderer: 'web',
        build: 'production',
        browserVersion: '156',
        host: 'local',
        viewport: [390, 844],
        vue: '3',
        node: '22',
        suite: 'list',
        fixture: 'fixture',
        motion: 'reduce',
        core: '24',
        web: '24',
        jolt: '27',
      },
      errors: [] as string[],
      readyMs: 12,
      firstUpdateMs: 15,
      observations: Array.from({ length: 30 }, () => ({ nodes: 50 })),
      update: Array<number>(30).fill(2),
      layout: Array<number>(30).fill(0.25),
      nextFrame: Array<number>(30).fill(17),
      idle: { mutations: 0, animations: 0, extraNodes: 0, frames: 0, layouts: 0 },
    }
  }
  it('only relaxes the package identities for a version comparison', () => {
    const next = run()
    next.environment.jolt = '28'
    expect(() => compareInteractions(next, run())).toThrow(/mismatched jolt/)
    const options = { allowVersionChanges: true }
    expect(compareInteractions(next, run(), options).status).toBe('pass')
    next.environment.fixture = 'different'
    expect(() => compareInteractions(next, run(), options)).toThrow(/mismatched fixture/)
  })
  it('keeps warm samples, environment integrity and idle cleanup mandatory', () => {
    const missing = run()
    missing.layout.pop()
    expect(() => compareInteractions(missing, run())).toThrow(/missing samples/)
    expect(() => compareInteractions({ ...run(), firstUpdateMs: NaN }, run())).toThrow(
      /first update/,
    )
    expect(() => compareInteractions({ ...run(), observations: [] }, run())).toThrow(/resource/)
    for (const key of ['animations', 'extraNodes', 'frames', 'layouts', 'mutations'] as const) {
      const retained = run()
      retained.idle[key] = 1
      expect(() => compareInteractions(retained, run())).toThrow(/retained work/)
    }
  })
  it('distinguishes noise, sustained delays and tail-only regressions', () => {
    const noisy = run()
    noisy.update.fill(60, 15)
    expect(compareInteractions(run(), noisy).status).toBe('noisy')
    expect(compareInteractions(noisy, run())).toMatchObject({
      status: 'noisy',
      noisy: ['candidate.update'],
    })
    const slow = run()
    slow.update.fill(100, 28)
    expect(compareInteractions(slow, run()).regressions).toEqual(['update.p95'])
    slow.update.fill(100)
    expect(compareInteractions(slow, run()).regressions).toContain('update.median')
  })
})
