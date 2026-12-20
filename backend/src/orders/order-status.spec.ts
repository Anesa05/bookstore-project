import { Fulfillment, OrderChannel, OrderStatus } from './order.entity.js';
import { nextStatuses } from './order-status.js';

const {
  PENDING,
  SHIPPED,
  DELIVERED,
  READY_FOR_PICKUP,
  PICKED_UP,
  COMPLETED,
  CANCELLED,
} = OrderStatus;
const online = (fulfillment: Fulfillment, status: OrderStatus) =>
  nextStatuses({ channel: OrderChannel.ONLINE, fulfillment, status });

describe('nextStatuses', () => {
  it('follows the delivery flow: pending → shipped → delivered', () => {
    expect(online(Fulfillment.DELIVERY, PENDING)).toEqual([SHIPPED, CANCELLED]);
    expect(online(Fulfillment.DELIVERY, SHIPPED)).toEqual([DELIVERED]);
    expect(online(Fulfillment.DELIVERY, DELIVERED)).toEqual([]);
  });

  it('follows the pickup flow: pending → ready → picked up', () => {
    expect(online(Fulfillment.PICKUP, PENDING)).toEqual([
      READY_FOR_PICKUP,
      CANCELLED,
    ]);
    expect(online(Fulfillment.PICKUP, READY_FOR_PICKUP)).toEqual([
      PICKED_UP,
      CANCELLED,
    ]);
    expect(online(Fulfillment.PICKUP, PICKED_UP)).toEqual([]);
  });

  it('never mixes the two flows', () => {
    expect(online(Fulfillment.DELIVERY, PENDING)).not.toContain(
      READY_FOR_PICKUP,
    );
    expect(online(Fulfillment.PICKUP, PENDING)).not.toContain(SHIPPED);
  });

  it('ends at cancelled, and lets walk-in sales never change', () => {
    expect(online(Fulfillment.DELIVERY, CANCELLED)).toEqual([]);
    expect(
      nextStatuses({
        channel: OrderChannel.IN_STORE,
        fulfillment: Fulfillment.PICKUP,
        status: COMPLETED,
      }),
    ).toEqual([]);
  });
});
