import { IsString, MaxLength, MinLength } from 'class-validator';

/** Body for creating a genre, and for renaming one with PUT. */
export class GenreDto {
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  name: string;
}
