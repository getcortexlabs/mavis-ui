<script setup>
import {
  commonAttributes,
  desktopComponents,
  gridItemAttributes,
} from '@getcortexlabs/mavis-desktop/contract'

const props = defineProps({ locale: { type: String, default: 'en' } })
const pt = props.locale === 'pt'
const targets = ['macos', 'windows']
const labels = {
  supported: pt ? 'Sim' : 'Yes',
  inert: pt ? 'Aceita, sem efeito' : 'Accepted, no effect',
  refused: pt ? 'Recusada' : 'Refused',
  unsupported: '—',
}
// A listener reads the way it is written in a template.
const written = (name) =>
  /^on[A-Z]/.test(name) ? `@${name[2].toLowerCase()}${name.slice(3)}` : name
function rows(component) {
  const names = [...component.props, ...targets.flatMap((target) => component[target] ?? [])]
  return [...new Set(names)].map((name) => {
    const support = (target) =>
      component.refused?.[name]
        ? 'refused'
        : !component.props.includes(name) && !component[target]?.includes(name)
          ? 'unsupported'
          : component.inert?.[name]
            ? 'inert'
            : 'supported'
    return {
      name: written(name),
      macos: support('macos'),
      windows: support('windows'),
      note: component.refused?.[name] ?? component.inert?.[name] ?? component.differs?.[name] ?? '',
    }
  })
}
const components = Object.entries(desktopComponents).map(([name, component]) => ({
  name,
  id: name.toLowerCase(),
  slots: component.slots ?? [],
  handle: component.handle ?? [],
  rows: rows(component),
}))
</script>

<template>
  <p>
    {{ pt ? 'Em todos os componentes:' : 'On every component:' }}
    <template v-for="(name, index) in commonAttributes" :key="name"
      ><code>{{ name }}</code
      >{{ index < commonAttributes.length - 1 ? ', ' : '. ' }}</template
    >
    {{ pt ? 'Em um filho de MGrid:' : 'On a child of MGrid:' }}
    <template v-for="(name, index) in gridItemAttributes" :key="name"
      ><code>{{ name }}</code
      >{{ index < gridItemAttributes.length - 1 ? ', ' : '.' }}</template
    >
  </p>
  <section v-for="component in components" :key="component.name" class="desktop-contract">
    <h3 :id="component.id" tabindex="-1">
      {{ component.name }}
      <a class="header-anchor" :href="`#${component.id}`" :aria-label="component.name">&#8203;</a>
    </h3>
    <p v-if="component.slots.length || component.handle.length" class="desktop-contract-meta">
      <template v-if="component.slots.length"
        >Slots:
        <template v-for="(slot, index) in component.slots" :key="slot"
          ><code>{{ slot }}</code
          >{{ index < component.slots.length - 1 ? ', ' : '' }}</template
        ></template
      >
      <template v-if="component.handle.length"
        >{{ component.slots.length ? ' · ' : '' }}{{ pt ? 'Métodos' : 'Methods' }}:
        <template v-for="(method, index) in component.handle" :key="method"
          ><code>{{ method }}()</code
          >{{ index < component.handle.length - 1 ? ', ' : '' }}</template
        ></template
      >
    </p>
    <table>
      <thead>
        <tr>
          <th>{{ pt ? 'Propriedade' : 'Property' }}</th>
          <th>Mac</th>
          <th>Windows</th>
          <th>{{ pt ? 'Observação' : 'Note' }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in component.rows" :key="row.name">
          <td>
            <code>{{ row.name }}</code>
          </td>
          <td>{{ labels[row.macos] }}</td>
          <td>{{ labels[row.windows] }}</td>
          <td>{{ row.note }}</td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<style scoped>
.desktop-contract-meta {
  color: var(--vp-c-text-2);
  font-size: 14px;
}
.desktop-contract table {
  display: table;
  width: 100%;
}
.desktop-contract td:nth-child(2),
.desktop-contract td:nth-child(3) {
  white-space: nowrap;
}
</style>
