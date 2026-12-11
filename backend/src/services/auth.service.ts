import { User } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma } from '../config/db';
import { AppError } from '../middlewares/error.middleware';
import { signToken } from '../utils/jwt';
import { LoginInput, RegisterInput } from '../validators/auth.validator';

export type SafeUser = Omit<User, 'passwordHash'>;

export interface AuthResponse {
  token: string;
  user: SafeUser;
}

const BCRYPT_ROUNDS = 10;

function sanitizeUser(user: User): SafeUser {
  const { passwordHash: _passwordHash, ...safeUser } = user;
  return safeUser;
}

function buildAuthResponse(user: User): AuthResponse {
  return {
    token: signToken({ userId: user.id, role: user.role }),
    user: sanitizeUser(user),
  };
}

/**
 * Registers a new user, hashes their password, and returns a JWT and safe user profile.
 */
export async function registerUser(input: RegisterInput): Promise<AuthResponse> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (existing) {
    throw new AppError(409, 'Email already in use');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
    },
  });

  return buildAuthResponse(user);
}

/**
 * Authenticates a user by email and password and returns a JWT and safe user profile.
 */
export async function loginUser(input: LoginInput): Promise<AuthResponse> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!user) {
    throw new AppError(401, 'Invalid email or password');
  }

  const isValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!isValid) {
    throw new AppError(401, 'Invalid email or password');
  }

  return buildAuthResponse(user);
}

/**
 * Fetches a user profile by ID without exposing passwordHash.
 */
export async function getUserById(userId: string): Promise<SafeUser> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError(401, 'Unauthorized');
  }

  return sanitizeUser(user);
}
