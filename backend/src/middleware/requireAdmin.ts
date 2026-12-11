import { NextFunction, Request, Response } from 'express';
import { Role } from '@prisma/client';
import { AppError } from '../utils/AppError';

/**
 * Ensures the authenticated user has the ADMIN role; otherwise throws 403 FORBIDDEN.
 */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required.'));
    return;
  }

  if (req.user.role !== Role.ADMIN) {
    next(new AppError(403, 'FORBIDDEN', 'Admin privileges are required.'));
    return;
  }

  next();
}
