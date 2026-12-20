import {
  ArgumentsHost,
  Catch,
  ConflictException,
  ExceptionFilter,
  HttpException,
  BadRequestException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { QueryFailedError } from 'typeorm';

/** MySQL/MariaDB error codes worth a clear answer instead of a 500. */
const KNOWN: Record<string, () => HttpException> = {
  // A unique index said no (e.g. the same ISBN twice)
  ER_DUP_ENTRY: () => new ConflictException('This already exists'),
  // Deleting a row that other rows still point to
  ER_ROW_IS_REFERENCED_2: () =>
    new ConflictException('This is still in use and cannot be deleted'),
  // Pointing at a row that doesn't exist (e.g. a deleted author)
  ER_NO_REFERENCED_ROW_2: () =>
    new BadRequestException('A linked record does not exist'),
};

/**
 * A safety net. Services check these cases themselves and give precise
 * messages; if one slips through (or two requests race), the client still
 * gets a sensible 4xx instead of "Internal server error".
 */
@Catch(QueryFailedError)
export class DatabaseErrorFilter
  extends BaseExceptionFilter
  implements ExceptionFilter
{
  catch(error: QueryFailedError, host: ArgumentsHost) {
    const code = (error.driverError as { code?: string } | undefined)?.code;
    const known = code ? KNOWN[code] : undefined;
    super.catch(known ? known() : error, host);
  }
}

export const databaseErrorFor = (code: string) => KNOWN[code]?.();
