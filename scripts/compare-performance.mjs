import { readFileSync } from 'node:fs'
import { compareReports, validateReport } from '../test/performance/report.ts'

const [file, baseline, option, ...extra] = process.argv.slice(2)
if (!file || extra.length || (option && option !== '--allow-version-changes'))
  throw new Error(
    'Usage: node scripts/compare-performance.mjs REPORT [BASELINE [--allow-version-changes]]',
  )
const report = JSON.parse(readFileSync(file, 'utf8'))
const summary = validateReport(report)
console.table(summary)
if (baseline) {
  const regressions = compareReports(report, JSON.parse(readFileSync(baseline, 'utf8')), {
    allowVersionChanges: option === '--allow-version-changes',
  })
  if (regressions.length) throw new Error(regressions.join('\n'))
}
