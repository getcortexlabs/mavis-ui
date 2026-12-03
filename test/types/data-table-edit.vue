<script setup lang="ts">
import { ref } from 'vue'
import { MDataTable } from '@getcortexlabs/mavis-web'
import { MDataTable as NativeDataTable } from '@getcortexlabs/mavis/vue'
import type {
  DataCellChange,
  DataCellEditor,
  DataCellResult,
  DataColumn,
} from '@getcortexlabs/mavis-core'

interface Order {
  id: string
  customer: string
  total: number
}
const orders = ref<Order[]>([{ id: 'a', customer: 'Ada', total: 12 }])
const columns: DataColumn<Order>[] = [
  {
    key: 'customer',
    label: 'Customer',
    editor: {
      type: 'text',
      validate: (value, order) => (order.customer && value ? undefined : 'Enter a name.'),
    },
  },
  {
    key: 'total',
    label: 'Total',
    editor: { type: 'number', min: 0, readonly: (order) => order.total > 100 },
  },
]
async function save(change: DataCellChange<Order>): Promise<DataCellResult> {
  const customer: string = change.item.customer
  change.signal.addEventListener('abort', () => {})
  return customer ? { status: 'saved' } : { status: 'rejected', message: 'No customer.' }
}
// @ts-expect-error: a result names its status
const unclear: DataCellResult = { ok: true }
// @ts-expect-error: a rejection explains itself
const silent: DataCellResult = { status: 'rejected' }
// @ts-expect-error: editors are text, number or choice
const date: DataCellEditor = { type: 'date' }
// @ts-expect-error: a choice editor lists its options
const empty: DataCellEditor = { type: 'choice' }
const wrongRows: DataColumn<Order> = {
  key: 'total',
  label: 'Total',
  // @ts-expect-error: the editor reads the rows of its own table
  editor: { type: 'number', readonly: (order: { missing: boolean }) => order.missing },
}
void [unclear, silent, date, empty, wrongRows]
</script>

<template>
  <MDataTable :items="orders" :columns="columns" :commitCell="save" label="Orders" />
  <NativeDataTable :items="orders" :columns="columns" :commitCell="save" label="Orders" />
  <MDataTable
    :items="orders"
    :columns="columns"
    :commitCell="(change) => (change.item.total > 0 ? { status: 'saved' } : { status: 'failed' })"
    label="Orders"
    saveLabel="Salvar"
    cancelLabel="Cancelar"
    retryLabel="Tentar de novo"
    savingLabel="Salvando"
    savedLabel="Salvo"
    failedLabel="Não salvou"
    changedLabel="Mudou"
    editLabel="Editar"
  />
  <!-- @vue-expect-error: a commit answers with a result, not a boolean -->
  <MDataTable :items="orders" :columns="columns" :commitCell="() => true" label="Orders" />
</template>
