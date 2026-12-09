import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  AuthUser,
  REQUIRE_ACTIVE_KEY,
  ROLES_KEY,
} from '../common/decorators';
import { AccountStatus, ParticipantRole } from '../common/enums';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<ParticipantRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    const requireActive = this.reflector.getAllAndOverride<boolean>(
      REQUIRE_ACTIVE_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest<{ user?: AuthUser }>();
    const user = request.user;
    if (!user) return true; // public routes / jwt guard handles missing

    if (requireActive && user.accountStatus !== AccountStatus.ACTIVE) {
      throw new ForbiddenException(
        'Only ACTIVE participants may perform this operation',
      );
    }

    if (roles?.length) {
      if (!roles.includes(user.role)) {
        throw new ForbiddenException('Insufficient role');
      }
    }
    return true;
  }
}
