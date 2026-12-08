import { JwtService } from '@nestjs/jwt';
import type { AccessTokenClaims } from '../auth/auth.types';

export const TEST_JWT_SECRET = 'authz-test-secret-authz-test-secret-0001';

/** Signs access tokens exactly like TokenService / StaffAuthService do, for guard tests. */
export function testJwt(): JwtService {
  return new JwtService({
    secret: TEST_JWT_SECRET,
    signOptions: { algorithm: 'HS256', issuer: 'kestelim-api' },
    verifyOptions: { algorithms: ['HS256'], issuer: 'kestelim-api' },
  });
}

export function signTestToken(jwt: JwtService, claims: AccessTokenClaims, expiresIn = 900): string {
  return jwt.sign(claims, { expiresIn });
}
