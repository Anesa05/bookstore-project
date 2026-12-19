import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Book } from '../books/book.entity.js';
import { AuthorDto } from './author.dto.js';
import { Author } from './author.entity.js';

@Injectable()
export class AuthorsService {
  constructor(
    @InjectRepository(Author) private readonly authors: Repository<Author>,
    @InjectRepository(Book) private readonly books: Repository<Book>,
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
    const bookCount = await this.books.countBy({ authorId: id });
    if (bookCount > 0) {
      throw new ConflictException(
        `Cannot delete: author still has ${bookCount} book(s)`,
      );
    }
    await this.authors.remove(author);
  }
}
