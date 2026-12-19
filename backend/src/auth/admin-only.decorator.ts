import { applyDecorators, UseGuards } from '@nestjs/common';
import { Role } from '../users/user.entity.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { Roles } from './roles.decorator.js';
import { RolesGuard } from './roles.guard.js';

/** Allows a route only for logged-in admins: 401 without a token, 403 for others. */
export const AdminOnly = () =>
  applyDecorators(UseGuards(JwtAuthGuard, RolesGuard), Roles(Role.ADMIN));
