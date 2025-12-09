import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SetMetadata } from '@nestjs/common';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Get the 'roles' set on the endpoint (e.g., @Roles('seller'))
    const requiredRoles = this.reflector.get<string[]>(
      'roles',
      context.getHandler(),
    );
    if (!requiredRoles) {
      return true; // No roles required, allow access
    }

    // Get the user object from the request (attached by JwtAuthGuard)
    const { user } = context.switchToHttp().getRequest();

    // Check if the user's role is in the required roles list
    return requiredRoles.some((role) => user.role === role);
  }
}

// @Roles() decorator to set the metadata
export const Roles = (...roles: string[]) => SetMetadata('roles', roles);
