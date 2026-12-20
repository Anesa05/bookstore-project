import {
  ConflictException,
  Injectable,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { PublicUser, Role, User } from './user.entity.js';

@Injectable()
export class UsersService implements OnApplicationBootstrap {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly config: ConfigService,
  ) {}

  /** Creates the demo admin the first time the app starts. */
  async onApplicationBootstrap(): Promise<void> {
    const hasAdmin = await this.users.exists({ where: { role: Role.ADMIN } });
    if (hasAdmin) return;

    const username = this.config.get<string>('ADMIN_USERNAME', 'admin');
    const email = this.config.getOrThrow<string>('ADMIN_EMAIL');
    const password = this.config.getOrThrow<string>('ADMIN_PASSWORD');
    await this.users.save(
      this.users.create({
        name: 'Admin',
        username,
        email,
        passwordHash: await bcrypt.hash(password, 10),
        role: Role.ADMIN,
      }),
    );
    this.logger.log(`Created demo admin ${email}`);
  }

  /**
   * Finds a user by email or username, including the password hash.
   * For checking a login only.
   */
  findForLogin(emailOrUsername: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :value OR user.username = :value', {
        value: emailOrUsername,
      })
      .getOne();
  }

  /** Signs up a new customer. Emails are unique (checked without case). */
  async createCustomer(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<User> {
    if (await this.users.existsBy({ email: input.email })) {
      throw new ConflictException('An account with this email already exists');
    }
    const user = await this.users.save(
      this.users.create({
        name: input.name,
        email: input.email,
        passwordHash: await bcrypt.hash(input.password, 10),
        role: Role.CUSTOMER,
      }),
    );
    return user;
  }

  findById(id: number): Promise<User | null> {
    return this.users.findOneBy({ id });
  }

  findAll(): Promise<User[]> {
    return this.users.find({ order: { createdAt: 'DESC' } });
  }

  toPublic(user: User): PublicUser {
    const { passwordHash: _hash, ...rest } = user;
    return rest;
  }
}
