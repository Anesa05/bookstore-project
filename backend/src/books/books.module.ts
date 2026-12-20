import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Author } from '../authors/author.entity.js';
import { Genre } from '../genres/genre.entity.js';
import { OrderItem } from '../orders/order-item.entity.js';
import { StockModule } from '../stock/stock.module.js';
import { Book } from './book.entity.js';
import { BooksController } from './books.controller.js';
import { BooksService } from './books.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Book, Author, Genre, OrderItem]),
    StockModule,
  ],
  controllers: [BooksController],
  providers: [BooksService],
  exports: [BooksService],
})
export class BooksModule {}
