import { Global, Module } from '@nestjs/common';
import { AuditInterceptor } from './audit.interceptor';
import { AuditRepository, PrismaAuditRepository } from './audit.repository';
import { AuditService } from './audit.service';

@Global()
@Module({
  providers: [{ provide: AuditRepository, useClass: PrismaAuditRepository }, AuditService, AuditInterceptor],
  exports: [AuditService, AuditInterceptor, AuditRepository],
})
export class AuditModule {}
