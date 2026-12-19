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
} from '@nestjs/common';
import { AdminOnly } from '../auth/admin-only.decorator.js';
import { AuthorDto } from './author.dto.js';
import { Author } from './author.entity.js';
import { AuthorsService } from './authors.service.js';

@Controller('authors')
export class AuthorsController {
  constructor(private readonly authorsService: AuthorsService) {}

  @Get()
  findAll(): Promise<Author[]> {
    return this.authorsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<Author> {
    return this.authorsService.findOne(id);
  }

  @Post()
  @AdminOnly()
  create(@Body() dto: AuthorDto): Promise<Author> {
    return this.authorsService.create(dto);
  }

  @Put(':id')
  @AdminOnly()
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AuthorDto,
  ): Promise<Author> {
    return this.authorsService.update(id, dto);
  }

  @Delete(':id')
  @AdminOnly()
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.authorsService.remove(id);
  }
}
