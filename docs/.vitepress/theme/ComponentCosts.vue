<script setup>
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import report from '../../../test/performance/components.json'
const { lang } = useData()
const pt = computed(() => lang.value.startsWith('pt'))
const query = ref('')
const sort = ref('name')
const rows = computed(() =>
  Object.entries(report.rows)
    .filter(
      ([name]) =>
        /^M[A-Z]/.test(name) && name.toLowerCase().includes(query.value.trim().toLowerCase()),
    )
    .sort(([a, x], [b, y]) =>
      sort.value === 'name' ? a.localeCompare(b) : y[sort.value].gzip - x[sort.value].gzip,
    ),
)
const bytes = (value) => value.toLocaleString(pt.value ? 'pt-BR' : 'en-US')
const imports = (stage) =>
  [...stage.controls, ...stage.features.map((entry) => 'jolt/web/' + entry)].join(', ') || '—'
</script>
<template>
  <section class="component-costs">
    <div class="cost-inputs">
      <label
        >{{ pt ? 'Componente' : 'Component' }}
        <input type="search" v-model="query" placeholder="MSheet"
      /></label>
      <label
        >{{ pt ? 'Ordenar por' : 'Sort by' }}
        <select v-model="sort">
          <option value="name">{{ pt ? 'Nome' : 'Name' }}</option>
          <option value="initial">{{ pt ? 'Inicial' : 'Initial' }} · gzip ↓</option>
          <option value="deferred">{{ pt ? 'Sob demanda' : 'Deferred' }} · gzip ↓</option>
        </select></label
      >
    </div>
    <p aria-live="polite">
      {{ rows.length }} {{ pt ? 'componentes' : 'components' }} · Vite {{ report.vite }} · Jolt
      {{ report.jolt }}
    </p>
    <table>
      <thead>
        <tr>
          <th scope="col">{{ pt ? 'Componente' : 'Component' }}</th>
          <th scope="col">{{ pt ? 'Inicial' : 'Initial' }}<br />gzip / Brotli</th>
          <th scope="col">{{ pt ? 'Sob demanda' : 'Deferred' }}<br />gzip / Brotli</th>
          <th scope="col">{{ pt ? 'Motor completo' : 'Full engine' }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="[name, row] in rows" :key="name">
          <th scope="row">
            <details>
              <summary>{{ name }}</summary>
              <small
                >{{ pt ? 'Inicial' : 'Initial' }} · {{ imports(row.initial) }}<br />{{
                  pt ? 'Sob demanda' : 'Deferred'
                }}
                · {{ imports(row.deferred) }}</small
              >
            </details>
          </th>
          <td v-for="stage in ['initial', 'deferred']" :key="stage">
            {{ bytes(row[stage].gzip) }} / {{ bytes(row[stage].brotli) }}
          </td>
          <td>
            {{
              row.initial.engine
                ? pt
                  ? 'Inicial'
                  : 'Initial'
                : row.deferred.engine
                  ? pt
                    ? 'Sob demanda'
                    : 'Deferred'
                  : '—'
            }}
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>
<style scoped>
.cost-inputs {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  align-items: end;
}
.cost-inputs label {
  display: grid;
  gap: 0.25rem;
  font-weight: 600;
}
.cost-inputs input,
.cost-inputs select {
  border: 1px solid var(--vp-c-divider);
  border-radius: 0.45rem;
  background: var(--vp-c-bg);
  padding: 0.4rem 0.65rem;
  color: inherit;
  appearance: auto;
}
.cost-inputs :focus-visible,
summary:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}
td {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  text-align: right;
}
summary {
  cursor: pointer;
  color: var(--vp-c-brand-1);
}
small {
  display: block;
  max-width: 18rem;
  overflow-wrap: anywhere;
  font-weight: 400;
}
</style>
