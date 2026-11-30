<script setup lang="ts">
import { inspectMavisMotion } from '@getcortexlabs/mavis/inspector'
import { Utils } from '@nativescript/core'
import { replayInteraction } from '@rafaelaugusto/jolt/testing'
import InspectorCheck from '../../shared/pages/InspectorCheck.vue'
import type { InspectTools } from '../../shared/field/inspection'
const tools: InspectTools = {
  replay: replayInteraction,
  copyCode: (code) => Utils.copyToClipboard(code),
  inspect: (region, setup) =>
    inspectMavisMotion(region, { development: true, capacity: 32 }, (session) =>
      setup({
        ...session,
        observe() {
          session.select('tile', 'x')
          const state = session.read()
          return state.status + ' · ' + String(state.overhead.reads)
        },
      }),
    ),
}
</script>
<template><InspectorCheck :tools="tools" /></template>
