import {
  Fulfillment,
  Order,
  OrderChannel,
  OrderStatus,
} from './order.entity.js';
import { OrderItem } from './order-item.entity.js';
import { toView } from './orders.service.js';

const item = (id: number, unitPrice: number, quantity: number) =>
  ({ id, bookId: id, title: `Book ${id}`, unitPrice, quantity }) as OrderItem;

const order = (items: OrderItem[]) =>
  ({
    id: 1,
    channel: OrderChannel.ONLINE,
    fulfillment: Fulfillment.PICKUP,
    status: OrderStatus.PENDING,
    total: 0,
    shippingAddress: null,
    paymentBrand: 'VISA',
    paymentLast4: '4242',
    createdAt: new Date(),
    items,
  }) as unknown as Order;

describe('toView', () => {
  it('works out line totals in cents, so there are no float errors', () => {
    const view = toView(
      order([item(1, 0.1, 3), item(2, 19.99, 3), item(3, 1.15, 7)]),
    );
    // In plain floats: 0.1 * 3 = 0.30000000000000004 and 1.15 * 7 = 8.049999999999999
    expect(view.items.map((i) => i.lineTotal)).toEqual([0.3, 59.97, 8.05]);
  });

  it('lists items in the order they were added, and has no cover when the book is gone', () => {
    const view = toView(order([item(5, 1, 1), item(2, 1, 1)]));
    expect(view.items.map((i) => i.id)).toEqual([2, 5]);
    expect(view.items[0].coverUrl).toBeNull();
  });
});
