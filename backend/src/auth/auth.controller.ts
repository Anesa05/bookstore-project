import {
  Body,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { PublicUser } from '../users/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { JwtPayload } from './jwt-payload.js';
import { LoginDto } from './login.dto.js';
import { RegisterDto } from './register.dto.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @Post('login')
  @UseGuards(ThrottlerGuard) // slows down password guessing
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto.login, dto.password);
  }

  /** Sign up as a customer. Answers like login: a token and the user. */
  @Post('register')
  @UseGuards(ThrottlerGuard)
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  /** Returns the logged-in user. The frontend calls this on page load. */
  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@Req() req: { user: JwtPayload }): Promise<PublicUser> {
    const user = await this.usersService.findById(req.user.sub);
    if (!user) throw new NotFoundException();
    return this.usersService.toPublic(user);
  }
}
