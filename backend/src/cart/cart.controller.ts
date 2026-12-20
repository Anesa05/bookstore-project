import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { JwtPayload } from '../auth/jwt-payload.js';
import { AddToCartDto, CartView, UpdateCartItemDto } from './cart.dto.js';
import { CartService } from './cart.service.js';

/** The logged-in user's own cart. Every change answers with the whole cart. */
@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  get(@CurrentUser() user: JwtPayload): Promise<CartView> {
    return this.cartService.getCart(user.sub);
  }

  @Post()
  add(
    @CurrentUser() user: JwtPayload,
    @Body() dto: AddToCartDto,
  ): Promise<CartView> {
    return this.cartService.add(user.sub, dto.bookId, dto.quantity);
  }

  @Patch(':itemId')
  update(
    @CurrentUser() user: JwtPayload,
    @Param('itemId', ParseIntPipe) itemId: number,
    @Body() dto: UpdateCartItemDto,
  ): Promise<CartView> {
    return this.cartService.setQuantity(user.sub, itemId, dto.quantity);
  }

  @Delete(':itemId')
  @HttpCode(204)
  remove(
    @CurrentUser() user: JwtPayload,
    @Param('itemId', ParseIntPipe) itemId: number,
  ): Promise<void> {
    return this.cartService.remove(user.sub, itemId);
  }
}
