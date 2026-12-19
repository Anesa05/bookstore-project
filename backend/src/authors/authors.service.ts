import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthorDto } from './author.dto.js';
import { Author } from './author.entity.js';

@Injectable()
export class AuthorsService {
  constructor(
    @InjectRepository(Author) private readonly authors: Repository<Author>,
  ) {}

  findAll(): Promise<Author[]> {
    return this.authors.find({ order: { name: 'ASC' } });
  }

  async findOne(id: number): Promise<Author> {
    const author = await this.authors.findOneBy({ id });
    if (!author) throw new NotFoundException('Author not found');
    return author;
  }

  create(dto: AuthorDto): Promise<Author> {
    return this.authors.save(
      this.authors.create({ name: dto.name.trim(), bio: dto.bio ?? null }),
    );
  }

  async update(id: number, dto: AuthorDto): Promise<Author> {
    const author = await this.findOne(id);
    author.name = dto.name.trim();
    author.bio = dto.bio ?? null;
    return this.authors.save(author);
  }

  async remove(id: number): Promise<void> {
    const author = await this.findOne(id);
    await this.authors.remove(author);
  }
}
