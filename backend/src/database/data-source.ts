import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { databaseOptions } from './database-options.js';

/**
 * Used only by the TypeORM CLI (the migration:* npm scripts).
 * The CLI runs on the built files in dist/, so it finds the entities there.
 */
try {
  process.loadEnvFile();
} catch {
  // No .env file: use the real environment variables.
}

export default new DataSource({
  ...databaseOptions(),
  entities: [join(import.meta.dirname, '..', '**', '*.entity.js')],
});
