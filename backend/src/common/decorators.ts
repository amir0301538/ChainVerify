import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import { ParticipantRole } from './enums';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const ROLES_KEY = 'roles';
export const Roles = (...roles: ParticipantRole[]) =>
  SetMetadata(ROLES_KEY, roles);

export const REQUIRE_ACTIVE_KEY = 'requireActive';
export const RequireActive = () => SetMetadata(REQUIRE_ACTIVE_KEY, true);

export interface AuthUser {
  userId: string;
  email: string;
  role: ParticipantRole;
  accountStatus: string;
  walletAddress?: string | null;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => {
    const request = ctx.switchToHttp().getRequest<{ user: AuthUser }>();
    return request.user;
  },
);
