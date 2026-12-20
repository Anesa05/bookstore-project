import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { JwtPayload } from '../auth/jwt-payload.js';
import { CheckoutDto, OrderView } from './order.dto.js';
import { OrdersService } from './orders.service.js';

/** The logged-in customer's own orders. */
@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  /** Checkout: pay and turn the cart into an order. */
  @Post()
  checkout(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CheckoutDto,
  ): Promise<OrderView> {
    return this.ordersService.checkout(user.sub, dto);
  }

  @Get()
  findMine(@CurrentUser() user: JwtPayload): Promise<OrderView[]> {
    return this.ordersService.findMine(user.sub);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<OrderView> {
    return this.ordersService.findOne(id, user.sub);
  }
}
