import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { PublicUser, User } from '../users/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { JwtPayload } from './jwt-payload.js';
import { RegisterDto } from './register.dto.js';

/** Compared against when the user doesn't exist. Nobody's password. */
const DUMMY_HASH = bcrypt.hashSync('no-such-user', 10);

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async login(
    emailOrUsername: string,
    password: string,
  ): Promise<{ accessToken: string; user: PublicUser }> {
    const user = await this.usersService.findForLogin(emailOrUsername);
    // Same error for "no such user" and "wrong password", so attackers
    // cannot find out which accounts exist. A missing user is compared with a
    // dummy hash, so the answer takes equally long too.
    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) {
      throw new UnauthorizedException('Invalid login or password');
    }

    return this.issueToken(user);
  }

  /** Creates a customer account and logs them in straight away. */
  async register(
    dto: RegisterDto,
  ): Promise<{ accessToken: string; user: PublicUser }> {
    const user = await this.usersService.createCustomer(dto);
    return this.issueToken(user);
  }

  private async issueToken(
    user: User,
  ): Promise<{ accessToken: string; user: PublicUser }> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: this.usersService.toPublic(user),
    };
  }
}
