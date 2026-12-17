#!/usr/bin/env node
import { parseArgs } from 'node:util'
import { join } from 'node:path'
import { confirm, isCancel } from '@clack/prompts'
import { readFile } from 'node:fs/promises'
import { scaffold, installProject } from './scaffold.mjs'
import { planTarget, applyTarget } from './add-target.mjs'
import { planDesktop, applyDesktop } from './add-desktop.mjs'
import { checkPortability } from './portability.mjs'
import { doctor } from './doctor.mjs'
import { OtaError, otaBaseline, otaInit, otaPublish, otaServe } from './ota.mjs'
import {
  atLeast,
  checkPackageManager,
  detectPackageManager,
  packageCommands,
  runInstall,
} from './package-manager.mjs'
import { resolvePreset } from './presets.mjs'
import {
  chosenTargets,
  describeCapabilities,
  formatCapabilities,
  recommendation,
  requirements,
} from './capabilities.mjs'
import { nextSteps, projectSummary, sharedEntry, terminalUI, wizard } from './ui.mjs'

const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
const help = `Create Mavis — Web, Native (iOS/Android), Mac and Windows

  npm create @getcortexlabs/mavis@latest
  create-mavis my-app --targets web,native,macos --package-manager pnpm --no-install
  create-mavis my-app --targets web,native --web nuxt

  --targets web,native,macos,windows
                               Default: web. Desktop uses shared Vue (experimental)
  --macos-runtime appkit          NativeScript AppKit is the macOS runtime
  --target mobile|web|both|macos
                               Earlier names: native, web, web+native, web+macos
  --add-native                 Add apps/mobile to an existing Vue/Vite or Nuxt app
  --add-web                    Add apps/web to an existing NativeScript-Vue app
  --add-macos                  Preview adding NativeScript AppKit; --write applies
  --add-windows                Preview adding NativeScript Windows; --write applies
  --shared-root path           Folder of the shared Vue sources for desktop adoption
  --entry path.vue             Shared Vue entry for --add-macos or --add-windows; it and
                               the files it imports are checked against the desktop subset
  --starter                    Write a starter entry inside the desktop subset, at --entry
                               or at a free default path, and use it for the new host
  --screen path.vue            Reuse an existing screen without moving it
  --screen-root screen|content Existing MScreen or content to wrap (auto-detected)
  --web vite|nuxt               Default: vite
  --rendering client|ssr|ssg     Default: client (Vite), ssr (Nuxt)
  --capabilities               Show what can be created, how each combination has been
                               validated and what is planned (add --json for tools)
  --familiar vue|react|angular|svelte|solid|other
                               What you already know. Changes the advice, not what runs
  --example welcome|directory    Starter or shared search/detail/edit reference
  --check-portability          Audit shared sources without SDK checks
  --path directory             Override the configured shared source directory
  --fix-imports                Preview safe renderer-import replacements
  --write                      Apply the previewed import migration or desktop target
  --json                       Machine-readable portability or desktop adoption result
  --theme mavis|midnight        Default: mavis
  --package-manager npm|pnpm|yarn
                               Default: the invoking manager, or npm
  --framework vue|plain|react|angular|svelte|solid
                               Direct frameworks: iOS/Android only; desktop/Web use Vue
  --authoring vue|native       Vue or direct native framework authoring
  --yes, -y                    Use defaults without prompts (skip installation)
  --install / --no-install     Install dependencies now or later
  --dry-run                    Show the complete file plan without writing
  --update                     Update this project to the creator's Mavis release
  --to <version>               Exact target in the same release line (with --update)
  --doctor                     Check a generated project's prerequisites
  --ota init|baseline|publish|serve
                               Signed over-the-air updates for the NativeScript app:
    init                       SDK, ota-ns, build hook, manifest key outside the repo,
                               keys in Orbit, ota.config.json and the startup check.
                               --orbit URL --workspace ID, or --local for ota-ns serve.
                               Optional --app-id, --key-id, --keys DIR
    baseline --platform P      After a store build: record its native fingerprint
    publish --platform P       Prepare, refuse native drift, pack, verify, upload.
                               --channel NAME [--rollout PERCENT] assigns it;
                               --dry-run stops before the upload. Needs ORBIT_TOKEN
    serve --platform P         Serve the newest packed release to a --local build
  --version, -v                Show the creator version
  --help, -h                   Show this help

Use arrow keys and Enter in the wizard. Choose Back to revisit an answer.
Ctrl-C or Escape cancels. Existing directories are never overwritten.
`

const cancellation = new AbortController()
const cancel = () => cancellation.abort()
const interactive = Boolean(
  process.stdin.isTTY && process.stdout.isTTY && process.env.TERM !== 'dumb' && !process.env.CI,
)
const ui = terminalUI(interactive)
let plan
process.once('SIGINT', cancel)
process.once('SIGTERM', cancel)
try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      target: { type: 'string' },
      targets: { type: 'string' },
      'add-native': { type: 'boolean' },
      'add-web': { type: 'boolean' },
      'add-macos': { type: 'boolean' },
      'add-windows': { type: 'boolean' },
      'macos-runtime': { type: 'string' },
      'shared-root': { type: 'string' },
      entry: { type: 'string' },
      starter: { type: 'boolean' },
      screen: { type: 'string' },
      'screen-root': { type: 'string' },
      web: { type: 'string' },
      rendering: { type: 'string' },
      theme: { type: 'string' },
      example: { type: 'string' },
      capabilities: { type: 'boolean' },
      familiar: { type: 'string' },
      'check-portability': { type: 'boolean' },
      path: { type: 'string' },
      'fix-imports': { type: 'boolean' },
      write: { type: 'boolean' },
      json: { type: 'boolean' },
      framework: { type: 'string' },
      authoring: { type: 'string' },
      'package-manager': { type: 'string' },
      yes: { type: 'boolean', short: 'y' },
      install: { type: 'boolean' },
      'no-install': { type: 'boolean' },
      'dry-run': { type: 'boolean' },
      doctor: { type: 'boolean' },
      update: { type: 'boolean' },
      to: { type: 'string' },
      ota: { type: 'string' },
      orbit: { type: 'string' },
      workspace: { type: 'string' },
      'app-id': { type: 'string' },
      'key-id': { type: 'string' },
      keys: { type: 'string' },
      local: { type: 'boolean' },
      platform: { type: 'string' },
      channel: { type: 'string' },
      rollout: { type: 'string' },
      'release-id': { type: 'string' },
      port: { type: 'string' },
      mode: { type: 'string' },
      version: { type: 'boolean', short: 'v' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (values.help) console.log(help)
  else if (values.update || values.to !== undefined) {
    if (
      !values.update ||
      positionals.length ||
      Object.keys(values).some((key) => !['update', 'to', 'json', 'dry-run', 'yes'].includes(key))
    )
      throw new Error('Use --update [--to VERSION] [--dry-run] [--json] from the project root.')
    const { planUpdate, applyUpdate } = await import('./update.mjs')
    const update = await planUpdate(process.cwd(), { to: values.to, signal: cancellation.signal })
    const info = update.summary
    if (values.json) console.log(JSON.stringify(info, null, 2))
    else {
      console.log(
        'Mavis ' +
          info.from +
          ' (' +
          info.channel +
          ') → ' +
          info.to +
          ' (' +
          info.destinationChannel +
          ') · ' +
          info.manager +
          ' · ' +
          info.targets.join(', '),
      )
      if (!info.files.length) console.log('Already up to date.')
      for (const dep of info.dependencies)
        console.log(dep.path + ' · ' + dep.name + ' ' + dep.from + ' → ' + dep.to)
      for (const path of info.files) console.log('  ' + path)
      if (info.rebuild) console.log('Rebuild native hosts after installation.')
    }
    if (!values['dry-run'] && info.files.length)
      await applyUpdate(update, { signal: cancellation.signal })
  } else if (values.capabilities)
    console.log(
      values.json ? JSON.stringify(describeCapabilities(), null, 2) : formatCapabilities(),
    )
  else if (values.version) console.log(version)
  else if (values['add-windows'] || values['add-macos']) {
    if (
      positionals.length ||
      values.targets ||
      values.target ||
      values['add-native'] ||
      values['add-web'] ||
      (values['add-macos'] && values['add-windows']) ||
      values['check-portability'] ||
      values['fix-imports'] ||
      values.doctor ||
      values.authoring ||
      values.framework ||
      values.example ||
      values.theme ||
      values.screen ||
      values['screen-root'] ||
      values.web ||
      values.rendering ||
      values.path
    )
      throw new Error(
        'Run --add-macos or --add-windows in the existing project, with --shared-root and --entry if needed. Add one target at a time.',
      )
    if (values['add-windows'] && values['macos-runtime'])
      throw new Error('--macos-runtime belongs to --add-macos.')
    if (values['macos-runtime'] && values['macos-runtime'] !== 'appkit')
      throw new Error('The macOS runtime is NativeScript AppKit.')
    if (values.install || values['no-install'])
      throw new Error(
        'Desktop adoption previews changes; use --write, then install in the new host directory.',
      )
    if (values.write && values['dry-run']) throw new Error('Choose --write or --dry-run, not both.')
    const target = values['add-windows'] ? 'windows' : 'macos'
    const request = {
      target,
      roots: values['shared-root']?.split(',').map((root) => root.trim()),
      entry: values.entry,
      packageManager: values['package-manager'],
      starter: Boolean(values.starter),
    }
    // A refusal is this command's result, so it goes where the preview would have gone,
    // whichever check refused.
    const refuse = (error) => {
      if (cancellation.signal.aborted) throw error
      console.log(
        values.json
          ? JSON.stringify(
              {
                ok: false,
                target,
                applied: false,
                error: { code: error.code ?? 'error', message: error.message, ...error.details },
              },
              null,
              2,
            )
          : error.message,
      )
      process.exitCode = 1
    }
    let preview
    try {
      preview = await planDesktop(request)
    } catch (error) {
      refuse(error)
      const suggested =
        interactive && !values.yes && !values.json && !request.starter && error.details?.starter
      const accepted =
        suggested &&
        (await confirm({
          message: `Write a starter screen at ${suggested} and use it as the entry?`,
          signal: cancellation.signal,
        }))
      if (accepted === true) {
        preview = await planDesktop({ ...request, entry: suggested, starter: true })
        process.exitCode = undefined
      }
    }
    if (preview && values.write)
      try {
        await applyDesktop(preview, { signal: cancellation.signal })
      } catch (error) {
        refuse(error)
        preview = undefined
      }
    if (preview) {
      const applied = Boolean(values.write && !preview.alreadyAdded)
      if (values.json)
        console.log(
          JSON.stringify(
            {
              ok: true,
              target,
              directory: preview.destination,
              sharedRoot: preview.sharedRoot ?? null,
              entry: preview.entry,
              checked: preview.checked,
              files: [...preview.files.keys()],
              starter: preview.starter,
              alreadyAdded: preview.alreadyAdded,
              applied,
              findings: preview.findings,
              notes: preview.notes ?? [],
              warnings: preview.warnings ?? [],
              diagnostics: preview.diagnostics,
              commands: preview.commands,
            },
            null,
            2,
          ),
        )
      else {
        ui.message(
          `${preview.alreadyAdded ? 'Already configured' : applied ? 'Added' : 'Preview'}: NativeScript ${target} in ${preview.destination}`,
        )
        for (const path of preview.files.keys())
          console.log(`  ${preview.original.get(path) === undefined ? '+' : '~'} ${path}`)
        if (!preview.alreadyAdded)
          console.log(
            `Checked ${preview.checked.length} ${preview.checked.length === 1 ? 'file' : 'files'} reached from ${preview.entry}.`,
          )
        for (const diagnostic of preview.diagnostics) console.log(diagnostic)
        if (preview.alreadyAdded) console.log('Existing files were preserved.')
        if (preview.alreadyAdded || applied)
          ui.note(
            [
              preview.commands.install,
              `${preview.commands.start}  # on ${target === 'macos' ? 'macOS' : 'Windows'}`,
              preview.commands.build,
              preview.commands.package,
            ].join('\n'),
            'Next steps',
          )
        else {
          const quoted = (value) => (/\s/.test(value) ? JSON.stringify(value) : value)
          console.log(
            `No files changed. Review, then apply with:\n  ${[
              packageCommands(preview.manager).creator,
              `--add-${target}`,
              '--shared-root',
              quoted(preview.sharedRoot),
              '--entry',
              quoted(preview.entry),
              ...(preview.starter ? ['--starter'] : []),
              '--write',
            ].join(' ')}`,
          )
        }
      }
    }
  } else if (values['add-native'] || values['add-web']) {
    if (!atLeast(process.versions.node, requirements.node))
      throw new Error(
        `Mavis needs Node.js ${requirements.node} or newer. You are using ${process.version}.`,
      )
    if (values['add-native'] && values['add-web']) throw new Error('Add one target at a time.')
    if (
      positionals.length ||
      values.target ||
      values.targets ||
      values['check-portability'] ||
      values['fix-imports'] ||
      values.write ||
      values.path ||
      values.doctor ||
      values.example ||
      values.theme ||
      values.framework ||
      values.authoring
    )
      throw new Error(
        'Run --add-native or --add-web inside the existing host package, without create/audit options.',
      )
    if (values['add-native'] && (values.web || values.rendering))
      throw new Error('--web and --rendering belong to --add-web.')
    if (values.install && values['no-install'])
      throw new Error('Choose either --install or --no-install.')
    if (values.entry || values['shared-root'] || values.starter)
      throw new Error('--entry, --shared-root and --starter require --add-macos or --add-windows.')
    if (values['screen-root'] && !values.screen) throw new Error('--screen-root requires --screen.')
    const target = await planTarget({
      target: values['add-native'] ? 'mobile' : 'web',
      web: values.web,
      rendering: values.rendering,
      screen: values.screen,
      screenRoot: values['screen-root'],
      packageManager: values['package-manager'],
    })
    const summary = {
      host: target.host,
      directory: target.destination,
      manager: target.manager,
      screen: target.screen,
      alreadyAdded: target.alreadyAdded,
      create: [...target.files.keys()].map((file) => `${target.destination}/${file}`),
      packageScripts: target.scripts,
      diagnostics: target.diagnostics,
    }
    if (values.json) console.log(JSON.stringify(summary, null, 2))
    else {
      ui.message(
        `${target.alreadyAdded ? 'Already configured' : 'Plan'}: ${target.host} in ${target.destination} (${target.manager})`,
      )
      for (const file of summary.create) console.log(`  + ${file}`)
      if (!target.alreadyAdded)
        console.log(`  package.json: add scripts ${Object.keys(target.scripts).join(', ')}`)
      for (const item of target.diagnostics)
        console.log(`${item.file}:${item.line}:${item.column} [${item.code}] ${item.message}`)
    }
    if (!values['dry-run'] && !target.alreadyAdded) {
      if (values.install) {
        const manager = checkPackageManager(target.manager)
        if (!manager.ok)
          throw new Error(`${manager.detail}\nUse --no-install to add the host and install later.`)
      }
      const accepted =
        interactive && !values.yes
          ? await confirm({
              message: 'Add this host and the listed package scripts?',
              signal: cancellation.signal,
            })
          : true
      if (isCancel(accepted) || !accepted) process.exitCode = 130
      else {
        await applyTarget(target, { signal: cancellation.signal })
        if (values.install)
          await runInstall(
            target.manager,
            join(target.root, target.destination),
            cancellation.signal,
          )
        if (!values.json) {
          const commands = packageCommands(target.manager)
          ui.success(`Added ${target.destination}. Existing sources and lockfiles were preserved.`)
          ui.note(
            [
              ...(values.install
                ? []
                : [commands.run(target.host === 'mobile' ? 'install:mobile' : 'install:web')]),
              commands.run(target.host === 'mobile' ? 'ios' : 'dev:web'),
              ...(target.host === 'mobile' ? [commands.run('android')] : []),
              `Read ${target.destination}/README.md${target.diagnostics.length ? ' and resolve the portability findings before using the selected screen.' : '.'}`,
            ].join('\n'),
            'Next steps',
          )
        }
      }
    }
  } else if (values['check-portability'] || values['fix-imports']) {
    if (values.write && !values['fix-imports']) throw new Error('--write requires --fix-imports.')
    const result = await checkPortability(process.cwd(), {
      path: values.path,
      fixImports: values['fix-imports'],
      write: values.write,
    })
    if (values.json) console.log(JSON.stringify(result, null, 2))
    else {
      for (const item of result.diagnostics)
        console.log(`${item.file}:${item.line}:${item.column} [${item.code}] ${item.message}`)
      for (const fix of result.fixes)
        console.log(
          `${result.written ? 'Updated' : 'Would update'} ${fix.file}: renderer import → #mavis`,
        )
      console.log(
        `${result.files.length} files checked; ${result.diagnostics.length} findings. ${values['fix-imports'] && !values.write ? 'Preview only. Use --write to apply safe import changes.' : ''}`,
      )
    }
    if (result.diagnostics.length) process.exitCode = 1
  } else if (values.ota) {
    const commands = { init: otaInit, baseline: otaBaseline, publish: otaPublish, serve: otaServe }
    const command = commands[values.ota]
    if (!command) throw new Error('--ota takes init, baseline, publish or serve.')
    const whole = (flag) => {
      const value = values[flag]
      if (value === undefined) return undefined
      if (!/^\d+$/.test(value)) throw new Error(`--${flag} takes a whole number.`)
      return Number(value)
    }
    try {
      const result = await command({
        orbit: values.orbit,
        workspace: values.workspace,
        token: process.env.ORBIT_TOKEN,
        appId: values['app-id'],
        keyId: values['key-id'],
        keys: values.keys,
        local: values.local,
        install: !values['no-install'],
        platform: values.platform,
        channel: values.channel,
        rollout: whole('rollout'),
        releaseId: values['release-id'],
        port: whole('port'),
        mode: values.mode,
        dryRun: values['dry-run'],
        inherit: !values.json,
      })
      if (values.json) console.log(JSON.stringify({ ok: true, ...result }, null, 2))
      else if (values.ota === 'init') {
        for (const file of result.files) console.log(`  ~ ${file}`)
        console.log(
          `Manifest key ${result.keyCreated ? 'created' : 'kept'} in ${result.keys}. Keep it out of the repository; CI reads it from a secret.`,
        )
        if (result.deliveryKeys.length)
          console.log(`The app trusts Orbit's delivery keys: ${result.deliveryKeys.join(', ')}.`)
        if (!result.entry)
          console.log(`Import ${result.module} from the app entry so updates start with the app.`)
        ui.note(
          [
            'ns build ios --release   (and android)',
            'npx @getcortexlabs/create-mavis --ota baseline --platform ios',
            'Rebuild once so the store binary embeds the recorded contract.',
          ].join('\n'),
          'Next',
        )
      } else if (values.ota === 'baseline')
        console.log(`Baseline ${result.baseline}\nRuntime contract ${result.runtimeContract}`)
      else if (values.ota === 'publish') {
        console.log(`Packed and verified ${result.releaseId}: ${result.zip}`)
        if (result.uploaded)
          console.log(
            result.channel
              ? `Uploaded and assigned to ${result.channel.channel} at ${result.channel.percentage}%.`
              : 'Uploaded to Orbit. Pass --channel to deliver it, or roll it out from Mobile updates.',
          )
        else
          console.log(
            result.local
              ? `Serve it to a --local build with --ota serve --platform ${result.platform}.`
              : 'Dry run: nothing was uploaded.',
          )
      } else if (values['dry-run']) console.log(`ota-ns ${result.args.join(' ')}`)
      if (result.code) process.exitCode = result.code
    } catch (error) {
      if (!(error instanceof OtaError) || !values.json) throw error
      console.log(JSON.stringify({ ok: false, error: error.message }, null, 2))
      process.exitCode = 1
    }
  } else if (values.doctor) {
    const results = await doctor()
    for (const item of results) console.log(`${item.ok ? '✓' : '—'} ${item.name}: ${item.detail}`)
    if (results.some((item) => !item.ok)) process.exitCode = 1
  } else {
    if (values.entry || values['shared-root'] || values.starter)
      throw new Error('--entry, --shared-root and --starter require --add-macos or --add-windows.')
    if (values.screen || values['screen-root'])
      throw new Error('--screen requires --add-native or --add-web.')
    if (values.write || values.path || values.json)
      throw new Error('--write, --path and --json require --check-portability or --fix-imports.')
    if (positionals.length > 1) throw new Error('Provide one project name.')
    if (values.install && values['no-install'])
      throw new Error('Choose either --install or --no-install.')
    if (!atLeast(process.versions.node, requirements.node))
      throw new Error(
        `Mavis needs Node.js ${requirements.node} or newer. You are using ${process.version}.`,
      )
    let options = {
      ...values,
      name: positionals[0],
      macosRuntime: values['macos-runtime'],
      packageManager: values['package-manager'],
      install: values['no-install'] ? false : values.install,
      dryRun: Boolean(values['dry-run']),
    }
    resolvePreset({ ...options, name: options.name ?? 'my-mavis-app' })
    ui.intro(version)
    // Advice for someone coming from another framework. It never changes what gets created.
    const advice = recommendation(values.familiar, chosenTargets(options))
    if (advice) ui.message(advice)
    const useWizard = interactive && !values.yes && !options.dryRun
    if (useWizard) options = await wizard(options, cancellation.signal)
    if (!options) {
      ui.cancel('Cancelled. No files written.')
      process.exitCode = 130
    } else {
      if (!options.name)
        throw new Error('Provide a project name in non-interactive mode. Use --help for examples.')
      options.packageManager ??= detectPackageManager()
      if (options.install && !options.dryRun && !useWizard) {
        const manager = checkPackageManager(options.packageManager)
        if (!manager.ok)
          throw new Error(
            `${manager.detail}\nUse --no-install to create the project and install later.`,
          )
      }
      plan = await scaffold({ ...options, signal: cancellation.signal })
      ui.message(`${options.dryRun ? 'Planned' : 'Created'} ${plan.destination}`)
      if (options.dryRun) {
        console.log(projectSummary(plan.preset, options.install))
        for (const file of plan.files.keys()) console.log(`  ${file}`)
      } else {
        if (options.install)
          await installProject(plan, {
            signal: cancellation.signal,
            onProgress: (directory) =>
              ui.message(
                `Installing with ${plan.preset.packageManager}${directory === '.' ? '' : ` in ${directory}`}…`,
              ),
          })
        ui.note(nextSteps(plan.preset, options.install), 'Next steps')
        ui.message(`Make it yours: ${sharedEntry(plan.preset)}`)
        if (plan.preset.target === 'desktop')
          ui.message(
            'Experimental NativeScript desktop subset: check the generated README and --doctor for platform requirements and supported components.',
          )
        else if (plan.preset.target !== 'web')
          ui.message(
            'Mobile needs the NativeScript CLI and platform SDKs. Check your setup with --doctor.',
          )
        ui.success('Your Mavis project is ready. Happy building!')
      }
    }
  }
} catch (error) {
  if (cancellation.signal.aborted) {
    ui.cancel(
      plan
        ? `Cancelled. Project files are preserved in ${plan.destination}.`
        : 'Cancelled. No files written.',
    )
    if (plan) ui.note(nextSteps(plan.preset), 'Resume when ready')
    process.exitCode = 130
  } else {
    ui.error(error.message)
    process.exitCode = 1
  }
} finally {
  process.off('SIGINT', cancel)
  process.off('SIGTERM', cancel)
}
