import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { AdminOnly } from '../auth/admin-only.decorator.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { JwtPayload } from '../auth/jwt-payload.js';
import { Book } from '../books/book.entity.js';
import { StockChangeDto, StockMovementView } from './stock.dto.js';
import { StockService } from './stock.service.js';

@Controller('admin/books')
@AdminOnly()
export class StockController {
  constructor(private readonly stockService: StockService) {}

  /** Books below their low-stock level. */
  @Get('low-stock')
  lowStock(): Promise<Book[]> {
    return this.stockService.lowStock();
  }

  /** Log a delivery, a correction or a return. */
  @Post(':id/stock')
  async adjust(
    @Param('id', ParseIntPipe) bookId: number,
    @Body() dto: StockChangeDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<{ stock: number; movement: StockMovementView }> {
    const movement = await this.stockService.adjust({
      bookId,
      change: dto.change,
      reason: dto.reason,
      note: dto.note,
      userId: user.sub,
    });
    return {
      stock: movement.stockAfter,
      movement: await this.stockService.view(movement.id),
    };
  }

  @Get(':id/stock-movements')
  history(
    @Param('id', ParseIntPipe) bookId: number,
  ): Promise<StockMovementView[]> {
    return this.stockService.history(bookId);
  }
}
