import type { DataSourceOptions } from 'typeorm';
import { migrations } from './migrations/index.js';

/**
 * Database settings shared by the Nest app and the TypeORM CLI
 * (src/database/data-source.ts), so both always talk to the same database.
 * Values come from .env.
 */
export function databaseOptions(): DataSourceOptions {
  const env = process.env;
  return {
    // XAMPP ships MariaDB. Set DB_TYPE=mysql when using real MySQL.
    type: env.DB_TYPE === 'mysql' ? 'mysql' : 'mariadb',
    host: env.DB_HOST ?? '127.0.0.1',
    port: Number(env.DB_PORT ?? 3306),
    username: env.DB_USER ?? 'root',
    password: env.DB_PASSWORD ?? '',
    database: env.DB_NAME ?? 'bookstore',
    // The schema is only changed by migrations, never built from the entities.
    synchronize: false,
    // Listed by class, not by a file glob, so they load the same way
    // in the built app, in the CLI and in the Vitest tests.
    migrations,
  };
}
