import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { Book } from '../books/book.entity.js';
import { GenreDto } from './genre.dto.js';
import { Genre } from './genre.entity.js';

@Injectable()
export class GenresService {
  constructor(
    @InjectRepository(Genre) private readonly genres: Repository<Genre>,
    @InjectRepository(Book) private readonly books: Repository<Book>,
  ) {}

  findAll(): Promise<Genre[]> {
    return this.genres.find({ order: { name: 'ASC' } });
  }

  async findOne(id: number): Promise<Genre> {
    const genre = await this.genres.findOneBy({ id });
    if (!genre) throw new NotFoundException('Genre not found');
    return genre;
  }

  async create(dto: GenreDto): Promise<Genre> {
    const name = dto.name.trim();
    await this.assertNameFree(name);
    return this.genres.save(this.genres.create({ name }));
  }

  async update(id: number, dto: GenreDto): Promise<Genre> {
    const genre = await this.findOne(id);
    const name = dto.name.trim();
    await this.assertNameFree(name, id);
    genre.name = name;
    return this.genres.save(genre);
  }

  async remove(id: number): Promise<void> {
    const genre = await this.findOne(id);
    const bookCount = await this.books.countBy({ genreId: id });
    if (bookCount > 0) {
      throw new ConflictException(
        `Cannot delete: genre still has ${bookCount} book(s)`,
      );
    }
    await this.genres.remove(genre);
  }

  /** Genre names are unique: answer 409 with a clear message, not a DB error. */
  private async assertNameFree(name: string, exceptId?: number): Promise<void> {
    const taken = await this.genres.exists({
      where: { name, ...(exceptId ? { id: Not(exceptId) } : {}) },
    });
    if (taken) throw new ConflictException(`Genre "${name}" already exists`);
  }
}
