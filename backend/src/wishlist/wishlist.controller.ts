import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { JwtPayload } from '../auth/jwt-payload.js';
import { WishlistView } from './wishlist.dto.js';
import { WishlistService } from './wishlist.service.js';

/**
 * The logged-in user's wishlist. PUT and DELETE take the book id and are
 * idempotent, so the shop's heart button can simply say "saved" or "not saved".
 */
@Controller('wishlist')
@UseGuards(JwtAuthGuard)
export class WishlistController {
  constructor(private readonly wishlist: WishlistService) {}

  @Get()
  get(@CurrentUser() user: JwtPayload): Promise<WishlistView> {
    return this.wishlist.get(user.sub);
  }

  @Put(':bookId')
  @HttpCode(204)
  add(
    @CurrentUser() user: JwtPayload,
    @Param('bookId', ParseIntPipe) bookId: number,
  ): Promise<void> {
    return this.wishlist.add(user.sub, bookId);
  }

  @Delete(':bookId')
  @HttpCode(204)
  remove(
    @CurrentUser() user: JwtPayload,
    @Param('bookId', ParseIntPipe) bookId: number,
  ): Promise<void> {
    return this.wishlist.remove(user.sub, bookId);
  }
}
