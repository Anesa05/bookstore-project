import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { Role, User } from '../src/users/user.entity.js';

/** Starts the real app, set up the same way as in main.ts. */
export async function createTestApp(): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.init();
  return app;
}

export async function loginToken(
  app: INestApplication<App>,
  login: string,
  password: string,
): Promise<string> {
  const res = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ login, password })
    .expect(200);
  return res.body.accessToken as string;
}

export function adminToken(app: INestApplication<App>): Promise<string> {
  return loginToken(app, 'admin', process.env.ADMIN_PASSWORD ?? 'admin123');
}

/**
 * Creates a throwaway customer straight in the database and logs in.
 * Call the returned cleanup function in afterAll.
 */
export async function createCustomer(
  app: INestApplication<App>,
): Promise<{ token: string; user: User; cleanup: () => Promise<void> }> {
  const users = app.get(DataSource).getRepository(User);
  const tag = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const password = 'test-password';
  const user = await users.save(
    users.create({
      name: 'Test Customer',
      email: `test-${tag}@bookstore.test`,
      passwordHash: await bcrypt.hash(password, 4),
      role: Role.CUSTOMER,
    }),
  );
  const token = await loginToken(app, user.email, password);
  return { token, user, cleanup: () => users.delete(user.id).then(() => {}) };
}

/** A unique suffix, so test data never clashes with real data. */
export const uniq = () => `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

/** A random ISBN-13 with a correct check digit (978 prefix). */
export function randomIsbn13(): string {
  const digits = `978${Math.floor(Math.random() * 1e9)
    .toString()
    .padStart(9, '0')}`;
  const sum = digits
    .split('')
    .reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return digits + ((10 - (sum % 10)) % 10);
}
