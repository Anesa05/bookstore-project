import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CartItem } from '../cart/cart-item.entity.js';
import { CartService } from '../cart/cart.service.js';
import { PaymentsService } from '../payments/payments.service.js';
import { StockReason } from '../stock/stock-movement.entity.js';
import { StockService } from '../stock/stock.service.js';
import { CheckoutDto, OrderView, ShippingAddressDto } from './order.dto.js';
import {
  Fulfillment,
  Order,
  OrderChannel,
  OrderStatus,
  type ShippingAddress,
} from './order.entity.js';
import { OrderItem } from './order-item.entity.js';

@Injectable()
export class OrdersService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    private readonly cartService: CartService,
    private readonly stockService: StockService,
    private readonly payments: PaymentsService,
  ) {}

  /**
   * Turns the user's cart into an order.
   * Everything happens in ONE transaction, so it all succeeds or none of it does:
   * 1. Lock the user's cart. A second checkout of the same cart (a double
   *    click, two tabs) waits here, then finds the cart empty: one order only.
   * 2. Check the cart (not empty, enough stock).
   * 3. Take the (demo) payment. A real provider would be called outside the
   *    transaction, with an idempotency key.
   * 4. Create the order and its items (prices copied), lower each book's stock
   *    atomically with a SALE movement, and empty the cart. If any book sold
   *    out in the meantime, everything is rolled back.
   */
  async checkout(userId: number, dto: CheckoutDto): Promise<OrderView> {
    const orderId = await this.dataSource.transaction(async (manager) => {
      const cart = await this.cartService.lockCart(userId, manager);
      if (cart.items.length === 0) {
        throw new BadRequestException('Your cart is empty');
      }
      const short = cart.items.find((i) => i.notEnoughStock);
      if (short) {
        throw new ConflictException(
          `Only ${short.book.stock} left of "${short.book.title}"`,
        );
      }

      const payment = this.payments.charge(dto.payment, cart.subtotal);

      const order = await manager.save(
        manager.create(Order, {
          userId,
          channel: OrderChannel.ONLINE,
          fulfillment: dto.fulfillment,
          status: OrderStatus.PENDING,
          total: cart.subtotal,
          shippingAddress:
            dto.fulfillment === Fulfillment.DELIVERY
              ? toAddress(dto.shippingAddress!)
              : null,
          paymentBrand: payment.brand,
          paymentLast4: payment.last4,
        }),
      );

      // Lock books in the same order (by id) in every checkout, and lower the
      // stock BEFORE inserting the order line. Inserting first would take a
      // shared lock on the book (foreign key) and two checkouts could deadlock.
      const lines = [...cart.items].sort((a, b) => a.book.id - b.book.id);
      for (const line of lines) {
        // Atomic "UPDATE … WHERE stock >= qty": throws 409 if it sold out
        await this.stockService.adjust(
          {
            bookId: line.book.id,
            change: -line.quantity,
            reason: StockReason.SALE,
            note: `Order #${order.id}`,
            userId,
          },
          manager,
        );
        await manager.save(
          manager.create(OrderItem, {
            orderId: order.id,
            bookId: line.book.id,
            title: line.book.title,
            quantity: line.quantity,
            unitPrice: line.book.price,
          }),
        );
      }

      await manager.delete(CartItem, { userId });
      return order.id;
    });

    return this.findOne(orderId, userId);
  }

  /** The user's own orders, newest first. */
  async findMine(userId: number): Promise<OrderView[]> {
    const orders = await this.orders.find({
      where: { userId },
      relations: { items: { book: true } },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    return orders.map((o) => toView(o));
  }

  /** One order. With a userId, only that user's order is found (else 404). */
  async findOne(id: number, userId?: number): Promise<OrderView> {
    const order = await this.orders.findOne({
      where: userId === undefined ? { id } : { id, userId },
      relations: { items: { book: true } },
    });
    if (!order) throw new NotFoundException('Order not found');
    return toView(order);
  }
}

/** A plain object for the JSON column (no class instance, no unknown fields). */
function toAddress(a: ShippingAddressDto): ShippingAddress {
  return {
    fullName: a.fullName,
    street: a.street,
    city: a.city,
    postalCode: a.postalCode,
    country: a.country,
    ...(a.phone ? { phone: a.phone } : {}),
  };
}

export function toView(order: Order): OrderView {
  return {
    id: order.id,
    channel: order.channel,
    fulfillment: order.fulfillment,
    status: order.status,
    total: order.total,
    shippingAddress: order.shippingAddress,
    paymentBrand: order.paymentBrand,
    paymentLast4: order.paymentLast4,
    createdAt: order.createdAt,
    items: [...order.items]
      .sort((a, b) => a.id - b.id)
      .map((item) => ({
        id: item.id,
        bookId: item.bookId,
        title: item.title,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        lineTotal: Math.round(item.unitPrice * 100 * item.quantity) / 100,
        coverUrl: item.book?.coverUrl ?? null,
      })),
  };
}
