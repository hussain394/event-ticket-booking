import bcrypt from 'bcryptjs';
import { Role, User } from '@prisma/client';
import { prisma } from '../../db/prisma';
import { AppError } from '../../utils/AppError';
import { signAccessToken } from '../../utils/jwt';
import { LoginInput, RegisterInput } from './auth.schemas';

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

/** Removes password data from the public user response. */
function toAuthUserDto(user: User): AuthUserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

/** Builds the shared user and JWT response for successful authentication. */
function buildAuthResponse(user: User): AuthResponseDto {
  return {
    user: toAuthUserDto(user),
    token: signAccessToken(user.id, user.role),
  };
}

/**
 * Registers a new user with role USER, hashes their password with bcrypt (cost 10),
 * and issues a signed JWT. Rejects duplicate emails with 409 EMAIL_TAKEN.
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

  return buildAuthResponse(user);
}

/**
 * Authenticates an existing user by email and password and issues a signed JWT.
 * Returns the same 401 INVALID_CREDENTIALS error whether the email or password is wrong.
 */
export async function login(input: LoginInput): Promise<AuthResponseDto> {
  const email = input.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email },
  });

  const isPasswordValid = user ? await bcrypt.compare(input.password, user.passwordHash) : false;

  if (!user || !isPasswordValid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  return buildAuthResponse(user);
}
