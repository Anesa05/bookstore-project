import { Role } from '../users/user.entity.js';

/** What we put inside the token. `sub` (subject) is the user id. */
export interface JwtPayload {
  sub: number;
  email: string;
  role: Role;
}
