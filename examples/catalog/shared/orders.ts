import type { InjectionKey } from 'vue'
import type { DataCellResult, DataCellSignal, DataCellValue } from '@getcortexlabs/mavis-core'

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled'
export interface Order {
  id: string
  customer: string
  total: number
  status: OrderStatus
  note: string
}
export type OrderField = 'customer' | 'total' | 'status' | 'note'

/** What the orders screen needs from a backend. The catalog injects a local fixture. */
export interface OrdersService {
  list(): Order[]
  save(
    id: string,
    field: OrderField,
    value: DataCellValue,
    signal: DataCellSignal,
  ): Promise<DataCellResult>
  /** Someone else changes the orders: the warehouse ships one, support raises a total. */
  receive(): Order[]
  /** Archived orders leave the list. */
  archive(status: OrderStatus): Order[]
  options: { delay: number; failNext: boolean }
}
export const ordersServiceKey: InjectionKey<OrdersService> = Symbol('mavis.orders')

const seed: readonly Order[] = [
  { id: '1041', customer: 'Ana Lima', total: 128.5, status: 'pending', note: '' },
  { id: '1042', customer: 'Bruno Costa', total: 74, status: 'paid', note: 'Gift wrap' },
  { id: '1043', customer: 'Carla Dias', total: 342.9, status: 'shipped', note: '' },
  { id: '1044', customer: 'Diego Rocha', total: 56.25, status: 'delivered', note: '' },
  { id: '1045', customer: 'Elisa Prado', total: 1890, status: 'pending', note: 'Call first' },
]

/**
 * A backend without a network. Totals above 5,000 need approval, a shipped order cannot be
 * cancelled, and `failNext` drops the next save. A save that is aborted before it lands stores
 * nothing; one that has landed stays stored.
 */
export function createOrdersFixture(portuguese: () => boolean = () => false): OrdersService {
  let orders = seed.map((order) => ({ ...order }))
  const t = (en: string, pt: string) => (portuguese() ? pt : en)
  const options = { delay: 0, failNext: false }
  const wait = (milliseconds: number, signal: DataCellSignal) =>
    new Promise<void>((resolve) => {
      if (!milliseconds || signal.aborted) return resolve()
      const timer = setTimeout(done, milliseconds)
      function done() {
        clearTimeout(timer)
        signal.removeEventListener('abort', done)
        resolve()
      }
      signal.addEventListener('abort', done, { once: true })
    })
  return {
    options,
    list: () => orders.map((order) => ({ ...order })),
    async save(id, field, value, signal) {
      await wait(options.delay, signal)
      if (signal.aborted) return { status: 'failed', message: t('Cancelled.', 'Cancelado.') }
      if (options.failNext) {
        options.failNext = false
        return {
          status: 'failed',
          message: t('The connection dropped. Try again.', 'A conexão caiu. Tente de novo.'),
        }
      }
      const order = orders.find((entry) => entry.id === id)
      if (!order)
        return { status: 'failed', message: t('This order is gone.', 'Este pedido sumiu.') }
      if (field === 'total' && typeof value === 'number' && value > 5000)
        return {
          status: 'rejected',
          message: t(
            'Totals above 5,000 need approval.',
            'Totais acima de 5.000 precisam de aprovação.',
          ),
        }
      if (field === 'status' && value === 'cancelled' && order.status === 'shipped')
        return {
          status: 'rejected',
          message: t(
            'A shipped order cannot be cancelled.',
            'Um pedido enviado não pode ser cancelado.',
          ),
        }
      orders = orders.map((entry) => (entry.id === id ? { ...entry, [field]: value } : entry))
      return { status: 'saved' }
    },
    receive() {
      orders = orders.map((order) =>
        order.id === '1041'
          ? { ...order, total: Math.round((order.total + 10) * 100) / 100 }
          : order.id === '1043'
            ? { ...order, status: 'delivered' }
            : order,
      )
      return orders.map((order) => ({ ...order }))
    },
    archive(status) {
      orders = orders.filter((order) => order.status !== status)
      return orders.map((order) => ({ ...order }))
    },
  }
}
