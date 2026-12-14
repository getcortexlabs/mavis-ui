import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { versions } from '../packages/create-mavis/src/capabilities.mjs'
import {
  channelOf,
  checkRelease,
  compareVersions,
  describeAction,
  planPublish,
  publishPackages,
  registryValue,
  readPackages,
  shouldMoveLatest,
  uploadOrConfirm,
  waitForRegistry,
} from '../scripts/publish-release.mjs'

const names = [
  '@getcortexlabs/mavis-core',
  '@getcortexlabs/mavis',
  '@getcortexlabs/mavis-web',
  '@getcortexlabs/create-mavis',
]

function packages(version, overrides = {}) {
  const tag = channelOf(version)
  return names.map((name, index) => ({
    name,
    version,
    license: 'MIT',
    publishConfig: { access: 'public', tag },
    ...(index === 1 || index === 2 ? { dependencies: { [names[0]]: version } } : {}),
    ...overrides[name],
  }))
}

const entries = (version) =>
  names.map((name) => ({
    name,
    version,
    filename: `${name.slice(1).replace('/', '-')}-${version}.tgz`,
    integrity: `sha512-${name}`,
  }))

test('a duplicate upload waits for delayed registry visibility and requires matching bytes', async () => {
  const uploadError = new Error('E403: You cannot publish over the previously published version')
  let reads = 0
  let sleeps = 0
  await uploadOrConfirm(
    'example',
    '1.0.0',
    'sha512-tested',
    () => {
      throw uploadError
    },
    {
      readState: () => (++reads < 3 ? {} : { integrity: 'sha512-tested' }),
      sleep: async () => {
        sleeps++
      },
      attempts: 3,
    },
  )
  assert.equal(reads, 3)
  assert.equal(sleeps, 2)
})

test('a failed upload never succeeds when the registry stays absent or exposes other bytes', async () => {
  for (const state of [{}, { integrity: 'sha512-other' }]) {
    const uploadError = new Error('upload rejected')
    let reads = 0
    await assert.rejects(
      uploadOrConfirm(
        'example',
        '1.0.0',
        'sha512-tested',
        () => {
          throw uploadError
        },
        {
          readState: () => {
            reads++
            return state
          },
          sleep: async () => {},
          attempts: 2,
        },
      ),
      (error) => {
        assert(error instanceof AggregateError)
        assert.equal(error.errors[0], uploadError)
        assert.match(
          error.errors[1].message,
          state.integrity ? /unexpected contents/ : /did not reach npm/,
        )
        return true
      },
    )
    assert.equal(reads, state.integrity ? 1 : 2)
  }
})

test('a successful upload moves on without reading the registry', async () => {
  let uploads = 0
  await uploadOrConfirm(
    'example',
    '1.0.0',
    'sha512-tested',
    () => {
      uploads++
    },
    {
      readState: () => assert.fail('the registry is read later, for every package together'),
      sleep: async () => assert.fail('nothing waits between uploads'),
    },
  )
  assert.equal(uploads, 1)
})

// A registry whose versions and tags appear once `rounds[name]` reads of that package have passed.
function registry(version, rounds) {
  const reads = []
  const tags = {}
  const integrity = {}
  return {
    reads,
    tag: (name, tag) => {
      tags[name] = { ...tags[name], [tag]: version }
    },
    upload: (name, value) => {
      integrity[name] = value
    },
    readState: (name) => {
      reads.push(name)
      const count = reads.filter((read) => read === name).length
      return count < (rounds[name] ?? 1) ? {} : { integrity: integrity[name], tags: tags[name] }
    },
  }
}

const releaseActions = (version) =>
  planPublish(entries(version), {
    [names[0]]: { tags: { latest: '0.1.0-rc.12.2', rc: '0.1.0-rc.12.2' } },
  })

test('uploads and tags go out in dependency order before the registry is read', async () => {
  const version = '0.1.0-rc.13'
  const events = []
  const npm = registry(version, {})
  const states = await publishPackages(version, releaseActions(version), {
    upload: ({ name, integrity, tags }) => {
      events.push(`publish ${name} --tag ${tags[0]}`)
      npm.upload(name, integrity)
      npm.tag(name, tags[0])
    },
    addTag: ({ name }, tag) => {
      events.push(`dist-tag ${name} ${tag}`)
      npm.tag(name, tag)
    },
    log: (line) => events.push(line),
    readState: (name, readVersion) => {
      assert.equal(readVersion, version)
      events.push(`read ${name}`)
      return npm.readState(name)
    },
    sleep: async () => assert.fail('every package is already visible'),
  })
  assert.deepEqual(events, [
    ...names.flatMap((name) => [
      `Publish ${name}@${version}; tag rc, latest`,
      `publish ${name} --tag rc`,
      `dist-tag ${name} latest`,
    ]),
    ...names.map((name) => `read ${name}`),
  ])
  assert.deepEqual(
    states,
    names.map((name) => ({
      integrity: `sha512-${name}`,
      tags: { rc: version, latest: version },
    })),
  )
})

test('one confirmation polls every pending package together and reports in dependency order', async () => {
  const version = '0.1.0-rc.13'
  const actions = releaseActions(version)
  const npm = registry(version, { [names[0]]: 3, [names[1]]: 1, [names[2]]: 2, [names[3]]: 3 })
  for (const { name, integrity } of actions) {
    npm.upload(name, integrity)
    npm.tag(name, 'rc')
    npm.tag(name, 'latest')
  }
  const sleeps = []
  const states = await waitForRegistry(version, actions, {
    readState: npm.readState,
    sleep: async (milliseconds) => {
      sleeps.push(milliseconds)
    },
    attempts: 3,
  })
  assert.deepEqual(npm.reads, [...names, names[0], names[2], names[3], names[0], names[3]])
  assert.deepEqual(sleeps, [10_000, 10_000])
  assert.deepEqual(
    states.map(({ integrity }) => integrity),
    names.map((name) => `sha512-${name}`),
  )
})

test('a confirmation needs the tags as well as the bytes and names every package still missing', async () => {
  const version = '0.1.0-rc.13'
  const actions = releaseActions(version)
  const npm = registry(version, {})
  for (const { name, integrity } of actions) {
    npm.upload(name, integrity)
    npm.tag(name, 'rc')
    if (name !== names[1]) npm.tag(name, 'latest')
  }
  let sleeps = 0
  await assert.rejects(
    waitForRegistry(version, [...actions, { name: 'missing', integrity: 'sha512-x', tags: [] }], {
      readState: npm.readState,
      sleep: async () => {
        sleeps++
      },
      attempts: 4,
    }),
    (error) => {
      const lines = error.message.split('\n')
      assert.equal(lines.length, 2)
      assert.match(
        lines[0],
        new RegExp(
          `^${names[1]}@${version} did not reach npm with tags rc, latest after 4 registry checks`,
        ),
      )
      assert.match(lines[1], /^missing@0\.1\.0-rc\.13 did not reach npm with tags {2}after 4/)
      return true
    },
  )
  assert.equal(sleeps, 4)
  assert.equal(npm.reads.length, names.length + 1 + 3 * 2)
})

test('a successful upload still needs matching registry contents', async () => {
  const version = '0.1.0-rc.13'
  let uploads = 0
  await assert.rejects(
    publishPackages(version, releaseActions(version), {
      upload: () => {
        uploads++
      },
      addTag: () => {},
      log: () => {},
      readState: (name) =>
        name === names[2] ? { integrity: 'sha512-other' } : { integrity: `sha512-${name}` },
      sleep: async () => {},
    }),
    new RegExp(`${names[2]}@${version} is on npm with unexpected contents`),
  )
  assert.equal(uploads, names.length)
})

test('a failed upload is confirmed before its dependents go out', async () => {
  const version = '0.1.0-rc.13'
  const uploadError = new Error('E403: You cannot publish over the previously published version')
  const events = []
  const npm = registry(version, { [names[1]]: 3 })
  await publishPackages(version, releaseActions(version), {
    upload: ({ name, integrity }) => {
      events.push(`publish ${name}`)
      npm.upload(name, integrity)
      npm.tag(name, 'rc')
      if (name === names[1]) throw uploadError
    },
    addTag: ({ name }, tag) => {
      events.push(`dist-tag ${name}`)
      npm.tag(name, tag)
    },
    log: () => {},
    readState: (name) => {
      events.push(`read ${name}`)
      return npm.readState(name)
    },
    sleep: async () => {
      events.push('sleep')
    },
  })
  assert.deepEqual(events.slice(0, 10), [
    `publish ${names[0]}`,
    `dist-tag ${names[0]}`,
    `publish ${names[1]}`,
    `read ${names[1]}`,
    'sleep',
    `read ${names[1]}`,
    'sleep',
    `read ${names[1]}`,
    `dist-tag ${names[1]}`,
    `publish ${names[2]}`,
  ])
})

test('an unconfirmed failed upload stops the release before its dependents', async () => {
  const version = '0.1.0-rc.13'
  const uploadError = new Error('upload rejected')
  const uploaded = []
  await assert.rejects(
    publishPackages(version, releaseActions(version), {
      upload: ({ name }) => {
        uploaded.push(name)
        if (name === names[1]) throw uploadError
      },
      addTag: () => {},
      log: () => {},
      readState: () => ({}),
      sleep: async () => {},
      attempts: 2,
    }),
    (error) => {
      assert(error instanceof AggregateError)
      assert.equal(error.errors[0], uploadError)
      assert.match(
        error.message,
        new RegExp(`Cannot confirm publication of ${names[1]}@${version}`),
      )
      return true
    },
  )
  assert.deepEqual(uploaded, names.slice(0, 2))
})

test('a re-run only tags and confirms what is already on npm', async () => {
  const version = '0.1.0-rc.13'
  const [core, native] = entries(version)
  const actions = planPublish([core, native], {
    [core.name]: { integrity: core.integrity, tags: { latest: version, rc: version } },
    [native.name]: { integrity: native.integrity, tags: { latest: '0.1.0-rc.12.2', rc: version } },
  })
  const events = []
  const npm = registry(version, {})
  for (const { name, integrity } of [core, native]) {
    npm.upload(name, integrity)
    npm.tag(name, 'rc')
  }
  npm.tag(core.name, 'latest')
  await publishPackages(version, actions, {
    upload: () => assert.fail('nothing is uploaded again'),
    addTag: ({ name }, tag) => {
      events.push(`dist-tag ${name} ${tag}`)
      npm.tag(name, tag)
    },
    log: (line) => events.push(line),
    readState: npm.readState,
    sleep: async () => {},
  })
  assert.deepEqual(events, [
    `Already published ${core.name}@${version}`,
    `Already published ${native.name}@${version}; tag latest`,
    `dist-tag ${native.name} latest`,
  ])
})

test('a dry run describes each package without touching npm', () => {
  const version = '0.1.0-rc.13'
  const [publish] = releaseActions(version)
  assert.equal(
    describeAction(publish, version, true),
    `[dry run] Publish ${names[0]}@${version}; tag rc, latest`,
  )
  assert.equal(
    describeAction({ ...publish, publish: false, tags: [] }, version, true),
    `[dry run] Already published ${names[0]}@${version}`,
  )
})

test('versions follow semantic version precedence, including dotted prereleases', () => {
  const ordered = [
    '0.1.0-alpha.11',
    '0.1.0-rc.9',
    '0.1.0-rc.11',
    '0.1.0-rc.11.1',
    '0.1.0-rc.12',
    '0.1.0-rc.12.1',
    '0.1.0-rc.12.2',
    '0.1.0',
    '0.1.1-rc.1',
    '1.0.0',
  ]
  for (let index = 1; index < ordered.length; index++) {
    assert(compareVersions(ordered[index - 1], ordered[index]) < 0, ordered[index])
    assert(compareVersions(ordered[index], ordered[index - 1]) > 0, ordered[index])
  }
  assert.equal(compareVersions('0.1.0-rc.12.2', '0.1.0-rc.12.2'), 0)
  assert.throws(() => compareVersions('v0.1.0', '0.1.0'))
})

test('prereleases publish to their channel; stable releases to latest', () => {
  assert.equal(channelOf('0.1.0-rc.12.2'), 'rc')
  assert.equal(channelOf('0.1.0-alpha.11'), 'alpha')
  assert.equal(channelOf('1.0.0'), 'latest')
  assert.throws(() => channelOf('0.1.0-12'))
})

test('latest follows the newest prerelease until a stable release, and never moves back', () => {
  assert.equal(shouldMoveLatest('0.1.0-rc.13', undefined), true)
  assert.equal(shouldMoveLatest('0.1.0-rc.13', '0.1.0-rc.12.2'), true)
  assert.equal(shouldMoveLatest('0.1.0-rc.12.1', '0.1.0-rc.12.2'), false)
  assert.equal(shouldMoveLatest('0.1.0-rc.12.2', '0.1.0-rc.12.2'), false)
  assert.equal(shouldMoveLatest('0.1.0', '0.1.0-rc.13'), true)
  assert.equal(shouldMoveLatest('0.2.0-rc.1', '0.1.0'), false)
  assert.equal(shouldMoveLatest('0.1.1', '0.1.0'), true)
})

test('the creator, all renderers and the native catalogs share the same Jolt release', () => {
  const name = '@rafaelaugusto/jolt'
  const manifest = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))
  const expected = manifest('../package.json').devDependencies[name]
  assert.match(expected, /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/)
  assert.equal(versions.jolt, expected)
  assert.equal(versions.webJolt, expected)
  for (const example of ['catalog', 'native-adapters']) {
    const directory = `../examples/${example}`
    assert.equal(manifest(`${directory}/package.json`).dependencies[name], expected, example)
    const lock = manifest(`${directory}/package-lock.json`)
    assert.equal(lock.packages[`node_modules/${name}`].version, expected, example)
  }
  for (const renderer of ['web', 'nativescript', 'desktop']) {
    const pkg = manifest(`../packages/${renderer}/package.json`)
    assert.equal(pkg.peerDependencies[name], `^${expected}`, renderer)
  }
})

test('the checked-out packages describe one coherent release', () => {
  const current = readPackages()
  const { version } = current[0]
  assert.deepEqual(checkRelease(`v${version}`, current), {
    version,
    channel: channelOf(version),
    prerelease: channelOf(version) !== 'latest',
  })
})

test('a release tag must match every package, channel and internal pin', () => {
  assert.deepEqual(checkRelease('v0.1.0-rc.13', packages('0.1.0-rc.13')), {
    version: '0.1.0-rc.13',
    channel: 'rc',
    prerelease: true,
  })
  assert.equal(checkRelease('v1.0.0', packages('1.0.0')).channel, 'latest')
  assert.throws(() => checkRelease('v0.1.0-rc.12', packages('0.1.0-rc.13')), /does not match/)
  assert.throws(
    () =>
      checkRelease(
        'v0.1.0-rc.13',
        packages('0.1.0-rc.13', { [names[3]]: { version: '0.1.0-rc.12' } }),
      ),
    /create-mavis/,
  )
  assert.throws(
    () =>
      checkRelease(
        'v0.1.0-rc.13',
        packages('0.1.0-rc.13', { [names[2]]: { dependencies: { [names[0]]: '^0.1.0-rc.13' } } }),
      ),
    /exactly/,
  )
  assert.throws(
    () =>
      checkRelease(
        'v1.0.0',
        packages('1.0.0', { [names[0]]: { publishConfig: { access: 'public', tag: 'rc' } } }),
      ),
    /latest/,
  )
})

test('a first publication uploads every package and moves the prerelease to latest', () => {
  const actions = planPublish(entries('0.1.0-rc.13'), {
    [names[0]]: { tags: { latest: '0.1.0-rc.12.2', rc: '0.1.0-rc.12.2', alpha: '0.1.0-alpha.11' } },
  })
  assert.deepEqual(
    actions.map(({ name, publish, tags }) => [name, publish, tags]),
    names.map((name) => [name, true, ['rc', 'latest']]),
  )
})

test('a re-run publishes only what is missing and finishes the tags', () => {
  const version = '0.1.0-rc.13'
  const [core, native, web, cli] = entries(version)
  const actions = planPublish([core, native, web, cli], {
    [core.name]: { integrity: core.integrity, tags: { latest: version, rc: version } },
    [native.name]: { integrity: native.integrity, tags: { latest: '0.1.0-rc.12.2', rc: version } },
    [web.name]: { tags: { latest: '0.1.0-rc.12.2', rc: '0.1.0-rc.12.2' } },
  })
  assert.deepEqual(
    actions.map(({ publish, tags }) => [publish, tags]),
    [
      [false, []],
      [false, ['latest']],
      [true, ['rc', 'latest']],
      [true, ['rc', 'latest']],
    ],
  )
})

test('an older hotfix keeps the newer latest and a stable release does not touch rc', () => {
  const hotfix = planPublish(entries('0.1.0-rc.12.3'), {
    [names[0]]: { tags: { latest: '0.1.0-rc.13', rc: '0.1.0-rc.13' } },
  })
  assert.deepEqual(hotfix[0].tags, ['rc'])
  const stable = planPublish(entries('0.1.0'), {
    [names[0]]: { tags: { latest: '0.1.0-rc.13', rc: '0.1.0-rc.13' } },
  })
  assert.deepEqual(stable[0].tags, ['latest'])
})

test('a version already on npm with other bytes is never replaced', () => {
  assert.throws(
    () =>
      planPublish(entries('0.1.0-rc.13'), {
        [names[1]]: { integrity: 'sha512-other', tags: {} },
      }),
    /different contents/,
  )
})

test('registry answers read the same from npm 10 and npm 12', () => {
  const integrity = 'sha512-abc'
  const tags = { rc: '0.1.0-rc.13', latest: '0.1.0-rc.12.2' }
  // npm 12 wraps a single match in a list; npm 10 prints the value.
  assert.equal(registryValue([integrity]), integrity)
  assert.equal(registryValue(integrity), integrity)
  assert.deepEqual(registryValue([tags]), tags)
  assert.deepEqual(registryValue(tags), tags)
  assert.equal(registryValue(undefined), undefined)
  // Several matches are not one value and must not be mistaken for it.
  assert.deepEqual(registryValue([integrity, 'sha512-def']), [integrity, 'sha512-def'])
  const [core] = entries('0.1.0-rc.13')
  const wrapped = { integrity: registryValue([core.integrity]), tags: registryValue([tags]) }
  const [action] = planPublish([core], { [core.name]: wrapped })
  assert.equal(action.publish, false)
  assert.deepEqual(action.tags, ['latest'])
})

test('publishes the desktop creator with the active renderers', () => {
  const packages = readPackages()
  assert(packages.some((pkg) => pkg.name === '@getcortexlabs/create-mavis'))
  assert(!packages.some((pkg) => pkg.name === '@getcortexlabs/mavis-compiler'))
  checkRelease(`v${packages[0].version}`, packages)
})
