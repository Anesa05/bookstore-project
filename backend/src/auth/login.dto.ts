import { IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  /** An email address or a username. */
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  login: string;

  @IsString()
  @MinLength(1)
  password: string;
}
