import { INestApplication, ValidationPipe } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { DatabaseErrorFilter } from './common/database-error.filter.js';
import { validationExceptionFactory } from './common/validation.js';

/** Shared by main.ts and the e2e tests, so both run the app the same way. */
export function configureApp(app: INestApplication) {
  app.setGlobalPrefix('api');
  // Checks every request against its DTO class and drops unknown fields.
  // The factory reports one clear message per field (see common/validation.ts).
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      exceptionFactory: validationExceptionFactory,
    }),
  );
  app.useGlobalFilters(
    new DatabaseErrorFilter(app.get(HttpAdapterHost).httpAdapter),
  );
}
