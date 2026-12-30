import { IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../common/trim.js';

/** Body for creating a genre, and for renaming one with PUT. */
export class GenreDto {
  @Trim()
  @IsString()
  @MinLength(1, { message: 'Name is required' })
  @MaxLength(50)
  name: string;
}
