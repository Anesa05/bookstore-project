import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { JwtPayload } from '../auth/jwt-payload.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Role } from '../users/user.entity.js';
import { CreateReviewDto, ReviewSummary, ReviewView } from './review.dto.js';
import { ReviewsService } from './reviews.service.js';

@Controller('books/:bookId/reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  /** Public: anyone can read reviews. */
  @Get()
  forBook(
    @Param('bookId', ParseIntPipe) bookId: number,
  ): Promise<ReviewSummary> {
    return this.reviewsService.forBook(bookId);
  }

  /** Customers only: staff shouldn't rate the shop's own books. */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER)
  create(
    @Param('bookId', ParseIntPipe) bookId: number,
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateReviewDto,
  ): Promise<ReviewView> {
    return this.reviewsService.create(bookId, user.sub, dto);
  }

  @Delete(':reviewId')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  remove(
    @Param('bookId', ParseIntPipe) bookId: number,
    @Param('reviewId', ParseIntPipe) reviewId: number,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    return this.reviewsService.remove(bookId, reviewId, user);
  }
}
