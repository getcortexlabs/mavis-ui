import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const groups = [
  { probes: ['jolt15', 'pointer'], packed: false },
  { probes: ['touch', 'screen-components'], packed: false },
  { probes: ['visuals'], packed: true },
  { probes: ['dashboard', 'preference'], packed: true },
  { probes: ['performance'], packed: false },
]
const all = groups.flatMap(({ probes }) => probes)
const browserSpecs = new Set([
  'layout-motion',
  'preference-race',
  'reduced-motion',
  'kanban-drop',
  'component-motion',
])

export function nativeJoltPlan(files, full = false) {
  let browser = false
  const selected = new Set()
  const every = () => all.forEach((name) => selected.add(name))
  if (full || !files.length) {
    every()
    browser = true
  }
  for (const file of files) {
    if (/\.md$/i.test(file)) continue
    if (
      /^(?:examples\/catalog\/shared\/checks\/performance\/|test\/performance\/report\.ts$)/.test(
        file,
      )
    ) {
      selected.add('performance')
      continue
    }
    const spec = /^test\/browser\/(.+)\.browser\.ts$/.exec(file)
    if (spec) {
      if (browserSpecs.has(spec[1])) browser = true
      continue
    }
    const probe =
      /^(?:scripts\/check-native-|examples\/catalog\/src\/)([a-z0-9-]+?)(?:-check\.ts|\.mjs)$/.exec(
        file,
      )?.[1]
    if (all.includes(probe)) {
      selected.add(probe)
      continue
    }
    if (file === 'scripts/check-native-recorded-catalog.mjs') {
      selected.add('visuals')
      selected.add('dashboard')
      continue
    }
    if (['scripts/native-input-project.rb', 'test/native-input/TouchTests.swift'].includes(file)) {
      selected.add('touch')
      continue
    }
    // Other changed files accompany the PR diff even when only one path triggered this workflow.
    if (
      !/^(?:packages\/(?:core|nativescript)\/|examples\/catalog\/|test\/native-input\/|scripts\/(?:check-native-jolt|check-native-simulator|native-recording|native-jolt-plan|install-acceptance-tarballs)|test\/native-jolt-plan|package(?:-lock)?\.json$|\.github\/workflows\/native-jolt\.yml$)/.test(
        file,
      )
    )
      continue
    every()
    if (
      !/^(?:packages\/nativescript\/|examples\/catalog\/src\/|test\/native-input\/|scripts\/check-native-(?:jolt|simulator))/.test(
        file,
      )
    )
      browser = true
  }
  const matrix = groups
    .map(({ probes, packed }) => ({ probes: probes.filter((p) => selected.has(p)), packed }))
    .filter((g) => g.probes.length)
  return { native: !!matrix.length, browser, matrix }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { CI_BASE, CI_HEAD, CI_HEAD_BRANCH = '', GITHUB_OUTPUT } = process.env
  let files = []
  if (CI_BASE && CI_HEAD) {
    // Include both old and new paths for renames. A missing base selects every check.
    try {
      files = execFileSync(
        'git',
        ['diff', '--name-only', '--no-renames', '-z', CI_BASE + '...' + CI_HEAD],
        { encoding: 'utf8' },
      )
        .split('\0')
        .filter(Boolean)
    } catch {
      console.warn('Diff unavailable; selecting the full native matrix.')
    }
  }
  const plan = nativeJoltPlan(
    files,
    process.env.CI_FULL === 'true' || CI_HEAD_BRANCH.startsWith('release/'),
  )
  console.log(JSON.stringify(plan))
  if (GITHUB_OUTPUT)
    for (const [k, v] of Object.entries(plan))
      appendFileSync(GITHUB_OUTPUT, k + '=' + JSON.stringify(v) + '\n')
}
