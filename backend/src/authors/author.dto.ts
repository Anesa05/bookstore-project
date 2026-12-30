import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../common/trim.js';

/** Body for creating an author, and for replacing one with PUT. */
export class AuthorDto {
  @Trim()
  @IsString()
  @MinLength(1, { message: 'Name is required' })
  @MaxLength(150)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  bio?: string | null;
}
