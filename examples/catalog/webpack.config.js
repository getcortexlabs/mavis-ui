const { resolve } = require('node:path')
const { createHash } = require('node:crypto')
const { readFileSync, readdirSync } = require('node:fs')
const webpack = require('@nativescript/webpack')
const { JoltWebpackPlugin } = require('@rafaelaugusto/jolt/webpack')

function performanceEnvironment(env) {
  const version = (name) =>
    require(resolve(__dirname, 'node_modules', name, 'package.json')).version
  const dir = resolve(__dirname, 'shared/checks/performance')
  const hash = createHash('sha256')
  for (const file of readdirSync(dir).sort())
    hash.update(file).update(readFileSync(resolve(dir, file)))
  hash.update(readFileSync(resolve(__dirname, 'src/performance-check.ts')))
  return {
    fixture: hash.digest('hex'),
    build: env.production ? 'production' : 'debug',
    core: version('@nativescript/core'),
    runtime: version(env.android ? '@nativescript/android' : '@nativescript/ios'),
    mavis: version('@getcortexlabs/mavis'),
    mavisCore: version('@getcortexlabs/mavis-core'),
    jolt: version('@rafaelaugusto/jolt'),
    vue: version('nativescript-vue'),
  }
}

module.exports = (env) => {
  webpack.init(env)
  // The icon font ships with the package; NativeScript loads fonts from the app's fonts folder.
  webpack.Utils.addCopyRule({
    from: 'lucide.ttf',
    to: 'fonts',
    context: resolve(__dirname, 'node_modules/@getcortexlabs/mavis/fonts'),
  })
  webpack.chainWebpack((config) => {
    config.plugin('jolt').use(JoltWebpackPlugin, [
      {
        platform: 'nativescript',
        include: ['src', 'shared', '../../packages/nativescript/src'].map((folder) =>
          resolve(__dirname, folder),
        ),
      },
    ])
    config.plugin('DefinePlugin').tap((args) => {
      args[0].__CHART_BARS_CHECK__ = JSON.stringify(Boolean(env.chartBarsCheck))
      args[0].__CATALOG_INTERACTION_CHECK__ = JSON.stringify(Boolean(env.catalogInteractionCheck))
      args[0].__PREFERENCE_CHECK__ = JSON.stringify(Boolean(env.preferenceCheck))
      args[0].__TOUCH_CHECK__ = JSON.stringify(Boolean(env.touchCheck))
      args[0].__CREATIVE_CHECK__ = JSON.stringify(Boolean(env.creativeCheck))
      args[0].__ADVANCED_CHECK__ = JSON.stringify(Boolean(env.advancedCheck))
      args[0].__LIST_DETAIL_CHECK__ = JSON.stringify(Boolean(env.listDetailCheck))
      args[0].__DASHBOARD_CHECK__ = JSON.stringify(Boolean(env.dashboardCheck))
      args[0].__SCREEN_COMPONENTS_CHECK__ = JSON.stringify(Boolean(env.screenComponentsCheck))
      args[0].__INTERACTIVE_CHECK__ = JSON.stringify(Boolean(env.interactiveCheck))
      args[0].__WAYFINDING_CHECK__ = JSON.stringify(Boolean(env.wayfindingCheck))
      args[0].__DISCOVERY_CHECK__ = JSON.stringify(Boolean(env.discoveryCheck))
      args[0].__ORDERS_CHECK__ = JSON.stringify(Boolean(env.ordersCheck))
      args[0].__COLLECTION_CHECK__ = JSON.stringify(Boolean(env.collectionCheck))
      args[0].__GRID_CHECK__ = JSON.stringify(Boolean(env.gridCheck))
      args[0].__PLATFORM_CHECK__ = JSON.stringify(Boolean(env.platformCheck))
      args[0].__JOLT15_CHECK__ = JSON.stringify(Boolean(env.jolt15Check))
      args[0].__REPLACEMENT_CHECK__ = JSON.stringify(Boolean(env.replacementCheck))
      args[0].__CHROME_CHECK__ = JSON.stringify(Boolean(env.chromeCheck))
      args[0].__VIRTUAL_FEED_READER__ = JSON.stringify(env.virtualFeedCheck === 'reader')
      args[0].__VIRTUAL_FEED_CHECK__ = JSON.stringify(Boolean(env.virtualFeedCheck))
      args[0].__EFFECTS_CHECK__ = JSON.stringify(Boolean(env.effectsCheck))
      args[0].__VISUAL_CHECK__ = JSON.stringify(Boolean(env.visualCheck))
      args[0].__ORCHESTRATION_ONLY__ = JSON.stringify(env.compositionCheck === 'orchestration')
      args[0].__CONFIGURATOR_CHECK__ = JSON.stringify(Boolean(env.configuratorCheck))
      args[0].__COMPOSITION_CHECK__ = JSON.stringify(Boolean(env.compositionCheck))
      args[0].__MOTION_CHECK__ = JSON.stringify(String(env.motionCheck || ''))
      args[0].__PRESS_CHECK__ = JSON.stringify(Boolean(env.pressCheck))
      args[0].__POINTER_CHECK__ = JSON.stringify(Boolean(env.pointerCheck))
      args[0].__DEPTH_CHECK__ = JSON.stringify(Boolean(env.depthCheck))
      args[0].__LAYOUT_CHECK__ = JSON.stringify(Boolean(env.layoutCheck))
      args[0].__LAYOUT_ROTATE__ = JSON.stringify(env.layoutCheck === 'rotate')
      args[0].__LAYOUT_NATIVE__ = JSON.stringify(/^native/.test(String(env.layoutCheck)))
      args[0].__LAYOUT_SCROLL__ = JSON.stringify(env.layoutCheck === 'native-scroll')
      args[0].__LAYOUT_ENGLISH__ = JSON.stringify(
        env.layoutCheck === 'native-scroll' && env.layoutLanguage === 'en',
      )
      args[0].__SCREEN_CHECK__ = JSON.stringify(Boolean(env.screenCheck))
      // `keyboard` opens the Screen fixture for manual keyboard checks, without the stage probe.
      args[0].__SCREEN_PROBE__ = JSON.stringify(
        Boolean(env.screenCheck) && env.screenCheck !== 'keyboard',
      )
      args[0].__PERFORMANCE_CHECK__ = JSON.stringify(Boolean(env.performanceCheck))
      if (env.performanceCheck)
        args[0].__PERFORMANCE_ENV__ = JSON.stringify(performanceEnvironment(env))
      args[0].__PERFORMANCE_SUITE__ = JSON.stringify(
        env.performanceCheck === 'catalog' ? 'catalog' : 'standard',
      )
      args[0].__TYPOGRAPHY_CHECK__ = JSON.stringify(Boolean(env.typographyCheck))
      args[0].__INPUT_CHECK__ = JSON.stringify(env.inputCheck || '')
      args[0].__IDENTITY_CHECK__ = JSON.stringify(env.identityCheck || '')
      args[0].__SKELETON_CHECK__ = JSON.stringify(Boolean(env.skeletonCheck))
      args[0].__TABS_CHECK__ = JSON.stringify(Boolean(env.tabsCheck))
      args[0].__DIALOG_CHECK__ = JSON.stringify(Boolean(env.dialogCheck))
      args[0].__TOAST_CHECK__ = JSON.stringify(Boolean(env.toastCheck))
      args[0].__SELECT_CHECK__ = JSON.stringify(Boolean(env.selectCheck))
      args[0].__ACCESSIBILITY_CHECK__ = JSON.stringify(Boolean(env.accessibilityCheck))
      return args
    })
    // The local package and the app must use the same renderer and native runtime.
    for (const name of [
      'nativescript-vue',
      '@nativescript/core',
      '@vue/runtime-core',
      '@vue/reactivity',
      '@vue/shared',
    ]) {
      config.resolve.alias.set(name, resolve(__dirname, 'node_modules', name))
    }
    for (const name of [
      '@rafaelaugusto/jolt',
      '@rafaelaugusto/jolt/compiled',
      '@rafaelaugusto/jolt/interaction',
      '@rafaelaugusto/jolt/vue',
      '@rafaelaugusto/jolt/bottom-sheet',
      '@rafaelaugusto/jolt/reorder',
      '@rafaelaugusto/jolt/shared-navigation',
    ]) {
      config.resolve.alias.set(`${name}$`, require.resolve(name))
    }
  })
  return webpack.resolveConfig()
}
