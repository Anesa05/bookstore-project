import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { AdminOnly } from '../auth/admin-only.decorator.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { JwtPayload } from '../auth/jwt-payload.js';
import { Page } from '../books/book-query.dto.js';
import { AdminOrderQueryDto, UpdateOrderStatusDto } from './admin-order.dto.js';
import { AdminOrdersService } from './admin-orders.service.js';
import { OrderView } from './order.dto.js';

@Controller('admin/orders')
@AdminOnly()
export class AdminOrdersController {
  constructor(private readonly adminOrders: AdminOrdersService) {}

  @Get()
  findAll(@Query() query: AdminOrderQueryDto): Promise<Page<OrderView>> {
    return this.adminOrders.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<OrderView> {
    return this.adminOrders.findOne(id);
  }

  @Patch(':id')
  setStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOrderStatusDto,
    @CurrentUser() admin: JwtPayload,
  ): Promise<OrderView> {
    return this.adminOrders.setStatus(id, dto.status, admin.sub);
  }
}
