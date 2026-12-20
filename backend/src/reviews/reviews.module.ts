import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Book } from '../books/book.entity.js';
import { OrderItem } from '../orders/order-item.entity.js';
import { Review } from './review.entity.js';
import { ReviewsController } from './reviews.controller.js';
import { ReviewsService } from './reviews.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Review, Book, OrderItem])],
  controllers: [ReviewsController],
  providers: [ReviewsService],
})
export class ReviewsModule {}
