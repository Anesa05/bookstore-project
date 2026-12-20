import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../users/user.entity.js';
import { JwtPayload } from './jwt-payload.js';
import { ROLES_KEY } from './roles.decorator.js';

/** Runs after JwtAuthGuard. Allows the request only if the user has a required role. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Role[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required?.length) return true;

    const user = context
      .switchToHttp()
      .getRequest<{ user?: JwtPayload }>().user;
    return !!user && required.includes(user.role);
  }
}
