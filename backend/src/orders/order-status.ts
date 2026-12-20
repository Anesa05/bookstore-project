import { Fulfillment, OrderChannel, OrderStatus } from './order.entity.js';

const { PENDING, SHIPPED, DELIVERED, READY_FOR_PICKUP, PICKED_UP, CANCELLED } =
  OrderStatus;

/**
 * The allowed status changes for online orders. Anything else is refused.
 * - Delivery: pending → shipped → delivered
 * - Pickup:   pending → ready for pickup → picked up
 * - Cancel while the books are still in the shop: pending, or (pickup) ready.
 * Walk-in sales are COMPLETED at once and never change.
 */
const FLOWS: Record<
  Fulfillment,
  Partial<Record<OrderStatus, OrderStatus[]>>
> = {
  [Fulfillment.DELIVERY]: {
    [PENDING]: [SHIPPED, CANCELLED],
    [SHIPPED]: [DELIVERED],
  },
  [Fulfillment.PICKUP]: {
    [PENDING]: [READY_FOR_PICKUP, CANCELLED],
    [READY_FOR_PICKUP]: [PICKED_UP, CANCELLED],
  },
};

export function nextStatuses(order: {
  channel: OrderChannel;
  fulfillment: Fulfillment;
  status: OrderStatus;
}): OrderStatus[] {
  if (order.channel === OrderChannel.IN_STORE) return [];
  return FLOWS[order.fulfillment][order.status] ?? [];
}
