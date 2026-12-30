import { IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../common/trim.js';

// Rules run bottom-up, and only the first failure per field is reported,
// so the "is it there at all?" check goes last (it runs first).
export class LoginDto {
  /** An email address or a username. */
  @Trim()
  @MaxLength(255, { message: 'Username or email is too long' })
  @MinLength(1, { message: 'Enter your username or email' })
  @IsString({ message: 'Enter your username or email' })
  login: string;

  @MinLength(1, { message: 'Enter your password' })
  @IsString({ message: 'Enter your password' })
  password: string;
}
