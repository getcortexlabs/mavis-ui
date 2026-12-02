<script setup>
import { targetCapabilities } from '@getcortexlabs/mavis-core'
defineProps({ locale: { type: String, default: 'en' } })
const targets = targetCapabilities.targets
</script>

<template>
  <table>
    <thead>
      <tr>
        <th>{{ locale === 'pt' ? 'Integração' : 'Integration' }}</th>
        <th>Client</th>
        <th>HTML / hydration / SSG</th>
        <th>{{ locale === 'pt' ? 'Validação' : 'Validation' }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="target in targets" :key="target.id">
        <td>
          <code>{{ target.id }}</code>
        </td>
        <td>{{ target.rendering.client }}</td>
        <td>
          {{ target.rendering.serverHTML }} / {{ target.rendering.hydration }} /
          {{ target.rendering.ssg }}
        </td>
        <td v-if="target.ssr">
          Nuxt {{ target.ssr.hostVersion }}, Vue {{ target.ssr.vueVersion }}, Node
          {{ target.ssr.nodeVersion }} · {{ target.ssr.preset }} · {{ target.ssr.availability }}
        </td>
        <td v-else-if="target.entrypoint === '@getcortexlabs/mavis-desktop'">
          {{ target.platform }} · {{ target.components.length }}
          {{ locale === 'pt' ? 'componentes · experimental' : 'components · experimental' }}
          · {{ target.availability }}
        </td>
        <td v-else-if="target.authoring === 'direct'">
          iOS / Android · {{ target.components.length }}
          {{ locale === 'pt' ? 'componentes de fundação' : 'foundation components' }}
          · {{ target.availability }}
        </td>
        <td v-else>iOS / Android</td>
      </tr>
    </tbody>
  </table>
</template>
