import { Request, Response, NextFunction } from 'express';
import { UnauthorizedError } from '../shared/errors/UnauthorizedError';
import { ForbiddenError } from '../shared/errors/ForbiddenError';
import { Role } from '../shared/constants/roles';

export function requireRole(role: Role) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    if (req.user.role !== role) {
      return next(new ForbiddenError(`Required role: ${role}`));
    }

    next();
  };
}
