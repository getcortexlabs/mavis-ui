import { runRecordedCatalog } from './check-native-recorded-catalog.mjs'

await runRecordedCatalog({
  name: 'effects',
  directory: 'effects',
  video: 'effects.mp4',
  fixedRateEmulator: true,
})
