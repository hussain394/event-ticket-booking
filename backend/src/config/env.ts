import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().min(1).default('1d'),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
  ADMIN_EMAIL: z.string().email().default('admin@tickets.dev'),
  ADMIN_PASSWORD: z.string().min(8).default('Admin@123'),
}).superRefine((config, context) => {
  if (config.NODE_ENV !== 'production') return;

  try {
    const databaseHost = new URL(config.DATABASE_URL).hostname.toLowerCase();
    if (['localhost', '127.0.0.1', '::1'].includes(databaseHost)) {
      context.addIssue({
        code: 'custom',
        path: ['DATABASE_URL'],
        message: 'Production DATABASE_URL must point to a remote database, not localhost.',
      });
    }
  } catch {
    context.addIssue({
      code: 'custom',
      path: ['DATABASE_URL'],
      message: 'DATABASE_URL must be a valid PostgreSQL connection URL.',
    });
  }
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
