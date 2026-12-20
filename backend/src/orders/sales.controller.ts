import { Body, Controller, Post } from '@nestjs/common';
import { AdminOnly } from '../auth/admin-only.decorator.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { JwtPayload } from '../auth/jwt-payload.js';
import { OrderView } from './order.dto.js';
import { CreateSaleDto } from './sale.dto.js';
import { SalesService } from './sales.service.js';

/** The shop's till: staff ring up walk-in sales. */
@Controller('admin/sales')
@AdminOnly()
export class SalesController {
  constructor(private readonly sales: SalesService) {}

  @Post()
  create(
    @Body() dto: CreateSaleDto,
    @CurrentUser() staff: JwtPayload,
  ): Promise<OrderView> {
    return this.sales.create(dto, staff.sub);
  }
}
