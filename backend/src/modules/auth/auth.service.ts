import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { prisma } from '../../db/prisma';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { RegisterInput } from './auth.schemas';

export interface AuthUserDto {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponseDto {
  user: AuthUserDto;
  token: string;
}

/**
 * Registers a new user with role USER, hashes their password with bcrypt (cost 10),
 * and issues a signed JWT.
 */
export async function register(input: RegisterInput): Promise<AuthResponseDto> {
  const email = input.email.trim().toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { email },
  });

  if (existing) {
    throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  const user = await prisma.user.create({
    data: {
      name: input.name.trim(),
      email,
      passwordHash,
      role: Role.USER,
    },
  });

  const token = jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    token,
  };
}
