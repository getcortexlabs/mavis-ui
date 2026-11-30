import { runRecordedCatalog } from './check-native-recorded-catalog.mjs'

await runRecordedCatalog({
  name: 'platform',
  directory: 'platforms',
  video: 'platforms.mp4',
  fixedRateEmulator: true,
})
