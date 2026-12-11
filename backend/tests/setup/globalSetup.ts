import { execSync } from 'child_process';
import path from 'path';
import dotenv from 'dotenv';

export default async function globalSetup(): Promise<void> {
  const backendRoot = path.resolve(__dirname, '../..');
  dotenv.config({ path: path.join(backendRoot, '.env.test'), override: true });

  const databaseUrl = process.env.DATABASE_URL || '';
  if (!databaseUrl.includes('_test')) {
    throw new Error(
      `Refusing to run test globalSetup: DATABASE_URL must point to a *_test database. Got: "${databaseUrl}"`,
    );
  }

  execSync('npx prisma migrate reset --force --skip-seed', {
    cwd: backendRoot,
    env: process.env,
    stdio: 'inherit',
  });
}
