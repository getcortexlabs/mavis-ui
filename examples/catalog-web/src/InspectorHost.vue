<script setup lang="ts">
import { inspectMavisMotion } from '@getcortexlabs/mavis-web/inspector'
import { replayInteraction } from '@rafaelaugusto/jolt/web/testing'
import InspectorCheck from '../../catalog/shared/pages/InspectorCheck.vue'
import type { InspectTools } from '../../catalog/shared/field/inspection'
const tools: InspectTools = {
  replay: replayInteraction,
  copyCode: (code) => navigator.clipboard.writeText(code),
  inspect: (region, setup) =>
    inspectMavisMotion(region, { development: true, capacity: 32 }, (session) =>
      setup({
        ...session,
        observe(expected, event) {
          const sample = session.sample('tile', 'x', expected, event)
          return sample.source + ' · ' + String(sample.observed?.toFixed(1) ?? '—')
        },
      }),
    ),
}
</script>
<template><InspectorCheck :tools="tools" /></template>
