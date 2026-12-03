<script setup lang="ts">
import { computed, inject, ref, shallowRef, watch } from 'vue'
import type {
  ChoiceValue,
  DataCellChange,
  DataCellResult,
  DataColumn,
  DataSort,
} from '@getcortexlabs/mavis-core'
import { useCatalogLocale } from '../locale'
import { useCatalog } from '../context'
import ThemeSwitch from '../ThemeSwitch.vue'
import {
  createOrdersFixture,
  ordersServiceKey,
  type Order,
  type OrderField,
  type OrderStatus,
} from '../orders'

const { locale } = useCatalogLocale()
const pt = computed(() => locale.value === 'pt')
const t = (en: string, br: string) => (pt.value ? br : en)
const { navigation } = useCatalog()
const service = inject(ordersServiceKey, null) ?? createOrdersFixture(() => pt.value)
const orders = shallowRef<Order[]>(service.list())
const sort = ref<DataSort | null>(null)
const selected = ref<ChoiceValue[]>([])
const query = ref('')
const slow = ref(service.options.delay > 0)
const failNext = ref(service.options.failNext)
const outcome = ref('')
watch(slow, (value) => (service.options.delay = value ? 1500 : 0))
watch(failNext, (value) => (service.options.failNext = value))

const statusLabels = computed<Record<OrderStatus, string>>(() => ({
  pending: t('Pending', 'Pendente'),
  paid: t('Paid', 'Pago'),
  shipped: t('Shipped', 'Enviado'),
  delivered: t('Delivered', 'Entregue'),
  cancelled: t('Cancelled', 'Cancelado'),
}))
const money = (value: number) =>
  pt.value ? `R$ ${value.toFixed(2).replace('.', ',')}` : `$${value.toFixed(2)}`
// #region columns
const columns = computed<DataColumn<Order>[]>(() => [
  { key: 'id', label: t('Order', 'Pedido'), width: 104, sortable: true },
  {
    key: 'customer',
    label: t('Customer', 'Cliente'),
    width: 200,
    sortable: true,
    editor: {
      type: 'text',
      maxLength: 60,
      validate: (value) =>
        String(value ?? '').trim() ? undefined : t('Enter a customer name.', 'Informe o cliente.'),
    },
  },
  {
    key: 'total',
    label: 'Total',
    width: 160,
    align: 'end',
    sortable: true,
    value: (order) => money(order.total),
    editor: {
      type: 'number',
      min: 0,
      step: 0.01,
      locale: pt.value ? 'pt-BR' : 'en-US',
      validate: (value) => (value === null ? t('Enter a total.', 'Informe o total.') : undefined),
    },
  },
  {
    key: 'status',
    label: 'Status',
    width: 180,
    value: (order) => statusLabels.value[order.status],
    editor: {
      type: 'choice',
      options: (Object.keys(statusLabels.value) as OrderStatus[]).map((value) => ({
        value,
        label: statusLabels.value[value],
      })),
      // Delivered and cancelled orders are settled: their status is read-only.
      readonly: (order) => order.status === 'delivered' || order.status === 'cancelled',
    },
  },
  {
    key: 'note',
    label: t('Note', 'Observação'),
    width: 220,
    editor: { type: 'text', multiline: true, maxLength: 140 },
  },
])
// #endregion columns
const visible = computed(() => {
  const needle = query.value.trim().toLowerCase()
  const rows = orders.value.filter((order) => order.customer.toLowerCase().includes(needle))
  const current = sort.value
  if (!current) return rows
  const direction = current.direction === 'ascending' ? 1 : -1
  return [...rows].sort((a, b) => {
    const key = current.key as 'id' | 'customer' | 'total'
    return (key === 'total' ? a.total - b.total : a[key].localeCompare(b[key])) * direction
  })
})

// #region commit
async function commitCell(change: DataCellChange<Order>): Promise<DataCellResult> {
  const result = await service.save(
    String(change.itemKey),
    change.column.key as OrderField,
    change.value,
    change.signal,
  )
  failNext.value = service.options.failNext
  if (result.status === 'saved') orders.value = service.list()
  outcome.value = `${change.itemKey} · ${change.column.label} · ${result.status}`
  return result
}
// #endregion commit
function receive() {
  orders.value = service.receive()
}
function archive() {
  orders.value = service.archive('delivered')
}
</script>

<template>
  <m-screen scroll class="showcase-page">
    <m-column padding="lg" gap="lg" class="showcase-container">
      <m-row justify="between" gap="sm">
        <m-button size="sm" variant="ghost" @click="navigation.back('/showcase')">{{
          t('← Showcase', '← Showcase')
        }}</m-button>
        <ThemeSwitch />
      </m-row>
      <m-column gap="sm">
        <m-text variant="overline" tone="primary">LEDGER / ORDERS</m-text>
        <m-text as="h1" variant="title">{{
          t('Fix an order where you see it.', 'Corrija o pedido onde ele está.')
        }}</m-text>
        <m-text tone="muted">{{
          t(
            'Edit a customer, a total, a status or a note in the table. The orders live in a local service: saves can be slowed down or dropped to try retries.',
            'Edite cliente, total, status ou observação direto na tabela. Os pedidos ficam num serviço local: dá para deixar o salvamento lento ou derrubá-lo para testar a nova tentativa.',
          )
        }}</m-text>
      </m-column>
      <m-row wrap gap="lg">
        <m-switch id="orders-slow" v-model="slow" :label="t('Slow saves', 'Salvar devagar')" />
        <m-switch
          id="orders-fail"
          v-model="failNext"
          :label="t('Drop the next save', 'Derrubar o próximo salvamento')"
        />
      </m-row>
      <m-row wrap gap="sm">
        <m-button id="orders-receive" variant="secondary" icon="refresh-cw" @click="receive">{{
          t('Update from the warehouse', 'Atualizar do depósito')
        }}</m-button>
        <m-button id="orders-archive" variant="ghost" icon="archive" @click="archive">{{
          t('Archive delivered', 'Arquivar entregues')
        }}</m-button>
      </m-row>
      <m-input
        id="orders-filter"
        v-model="query"
        :label="t('Filter by customer', 'Filtrar por cliente')"
      />
      <m-data-table
        id="orders"
        :label="t('Orders', 'Pedidos')"
        :items="visible"
        :columns="columns"
        v-model:sort="sort"
        v-model:selected="selected"
        selectable
        :rowLabel="(order) => `${t('Order', 'Pedido')} ${order.id}`"
        :selectionLabel="(count) => `${count} ${t('selected', 'selecionados')}`"
        :commitCell="commitCell"
        :editLabel="t('Edit', 'Editar')"
        :saveLabel="t('Save', 'Salvar')"
        :cancelLabel="t('Cancel', 'Cancelar')"
        :retryLabel="t('Retry', 'Tentar de novo')"
        :savingLabel="t('Saving', 'Salvando')"
        :savedLabel="t('Saved', 'Salvo')"
        :failedLabel="t('Could not save', 'Não foi possível salvar')"
        :changedLabel="t('Changed elsewhere', 'Mudou em outro lugar')"
        :emptyLabel="t('No orders', 'Nenhum pedido')"
      />
      <m-text id="orders-outcome" :text="outcome || '—'" tone="muted" variant="caption" />
      <m-text
        id="orders-selection"
        :text="selected.join(', ') || '—'"
        tone="muted"
        variant="caption"
      />
    </m-column>
  </m-screen>
</template>
