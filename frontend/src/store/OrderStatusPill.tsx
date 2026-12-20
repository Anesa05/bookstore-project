import { statusLabel, type OrderStatus } from '../api'

export function OrderStatusPill({ status }: { status: OrderStatus }) {
  return <span className={`status-pill status-${status.toLowerCase().replace(/_/g, '-')}`}>{statusLabel[status]}</span>
}
