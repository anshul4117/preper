import { NextFunction, Request, Response } from 'express';
import { UserRole } from '@prep-scrapbook/shared';
import { verifyAccessToken } from '../utils/crypto.js';
import { AppError } from '../utils/errors.js';

export interface AuthenticatedUser {
  userId: string;
  role: UserRole;
  email: string;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthenticatedUser;
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      userId: payload.sub,
      role: payload.role,
      email: payload.email,
    };
    next();
  } catch {
    next(new AppError(401, 'TOKEN_INVALID', 'Access token is invalid or expired'));
  }
}

export function requireRole(role: UserRole) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }
    if (req.user.role !== role) {
      next(new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action'));
      return;
    }
    next();
  };
}

/**
 * Custom header CSRF defence for cookie-authenticated endpoints such as /api/auth/refresh.
 * Simple cross-site form submissions cannot attach custom headers without CORS preflight.
 */
export function requireCsrfHeader(req: Request, _res: Response, next: NextFunction): void {
  const customHeader = req.get('X-Requested-With') || req.get('X-CSRF-Token');
  if (!customHeader) {
    next(new AppError(403, 'CSRF_HEADER_REQUIRED', 'Missing required security header'));
    return;
  }
  next();
}
