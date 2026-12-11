import { Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export interface AuthPayload {
  userId: string;
  role: Role;
}

/**
 * Signs a JWT containing the user's ID and role using centralized env config.
 */
export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

/**
 * Verifies a JWT and returns the decoded auth payload, or throws if invalid/expired.
 */
export function verifyToken(token: string): AuthPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload & AuthPayload;
  if (!decoded.userId || !decoded.role) {
    throw new Error('Invalid token payload');
  }
  return { userId: decoded.userId, role: decoded.role };
}
