import { Role } from '@prisma/client';
import { signAccessToken, verifyAccessToken } from '../../src/utils/jwt';

describe('utils/jwt', () => {
  it('signs and verifies a token round-trip with sub and role', () => {
    const token = signAccessToken('user-123', Role.USER);
    const payload = verifyAccessToken(token);

    expect(payload).toEqual({
      sub: 'user-123',
      role: Role.USER,
    });
  });

  it('throws when verifying a tampered token', () => {
    const token = signAccessToken('user-123', Role.ADMIN);
    const parts = token.split('.');
    const tampered = `${parts[0]}.${parts[1]}.invalid_signature`;

    expect(() => verifyAccessToken(tampered)).toThrow();
  });
});
