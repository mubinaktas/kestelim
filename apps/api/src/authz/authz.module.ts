import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import type { Env } from '../config/env';
import { AuthGuard } from './auth.guard';
import { PrincipalRepository, PrismaPrincipalRepository } from './principal.repository';

/**
 * Global: every feature module can use CitizenAuth/StaffAuth without importing anything.
 * Owns the JWT configuration shared by citizen and staff tokens.
 */
@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_ACCESS_SECRET', { infer: true }),
        signOptions: { algorithm: 'HS256', issuer: 'kestelim-api' },
        verifyOptions: { algorithms: ['HS256'], issuer: 'kestelim-api' },
      }),
    }),
  ],
  providers: [{ provide: PrincipalRepository, useClass: PrismaPrincipalRepository }, AuthGuard],
  exports: [JwtModule, PrincipalRepository, AuthGuard],
})
export class AuthzModule {}
