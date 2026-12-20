import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CartModule } from '../cart/cart.module.js';
import { PaymentsModule } from '../payments/payments.module.js';
import { StockModule } from '../stock/stock.module.js';
import { Order } from './order.entity.js';
import { OrderItem } from './order-item.entity.js';
import { AdminOrdersController } from './admin-orders.controller.js';
import { AdminOrdersService } from './admin-orders.service.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';
import { SalesController } from './sales.controller.js';
import { SalesService } from './sales.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, OrderItem]),
    CartModule,
    StockModule,
    PaymentsModule,
  ],
  controllers: [OrdersController, AdminOrdersController, SalesController],
  providers: [OrdersService, AdminOrdersService, SalesService],
  exports: [OrdersService],
})
export class OrdersModule {}
