import { Request, Response, NextFunction } from 'express';
import { UnauthorizedError } from '../shared/errors/UnauthorizedError';
import { ForbiddenError } from '../shared/errors/ForbiddenError';
import { Permission } from '../shared/constants/permissions';
import { RolePermissions } from '../shared/constants/roles';

export function requirePermission(permission: Permission) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const userRole = req.user.role;
    const permissionsForRole = RolePermissions[userRole] || [];

    if (!permissionsForRole.includes(permission)) {
      return next(new ForbiddenError(`Required permission: ${permission}`));
    }

    next();
  };
}
