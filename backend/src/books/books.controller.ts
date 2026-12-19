import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { AdminOnly } from '../auth/admin-only.decorator.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { JwtPayload } from '../auth/jwt-payload.js';
import { BookQueryDto, Page } from './book-query.dto.js';
import { BookDto, CreateBookDto } from './book.dto.js';
import { Book } from './book.entity.js';
import { BooksService } from './books.service.js';

@Controller('books')
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  /** GET /api/books?search=&genre=&minPrice=&maxPrice=&sort=&page=&pageSize= */
  @Get()
  findAll(@Query() query: BookQueryDto): Promise<Page<Book>> {
    return this.booksService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<Book> {
    return this.booksService.findOne(id);
  }

  @Post()
  @AdminOnly()
  create(
    @Body() dto: CreateBookDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<Book> {
    return this.booksService.create(dto, user.sub);
  }

  @Put(':id')
  @AdminOnly()
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: BookDto,
  ): Promise<Book> {
    return this.booksService.update(id, dto);
  }

  @Delete(':id')
  @AdminOnly()
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.booksService.remove(id);
  }
}
