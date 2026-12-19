import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/** Body for creating an author, and for replacing one with PUT. */
export class AuthorDto {
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  bio?: string | null;
}
