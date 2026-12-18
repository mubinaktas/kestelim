import { PrismaService } from '../prisma/prisma.service';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { PrismaPrincipalRepository } from '../authz/principal.repository';
import { PrismaAuditRepository } from './audit.repository';
import { AuditService } from './audit.service';

describeDb('audit_logs + principal loading on real PostgreSQL', () => {
  let db: TestDatabase;

  beforeAll(async () => {
    db = await createTestDatabase();
  }, 60_000);
  afterAll(() => db?.drop());

  it('appends rows and the trigger forbids UPDATE and DELETE', async () => {
    const service = new AuditService(new PrismaAuditRepository(db.prisma as unknown as PrismaService));
    await service.record({ actorId: null, action: 'TEST', entity: 'thing', entityId: '1', diff: { password: 'x' } });

    const rows = await db.prisma.auditLog.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0].diff).toEqual({ password: '[REDACTED]' });

    await expect(db.prisma.$executeRawUnsafe(`UPDATE audit_logs SET action = 'HACKED'`)).rejects.toThrow(/append-only/);
    await expect(db.prisma.$executeRawUnsafe(`DELETE FROM audit_logs`)).rejects.toThrow(/append-only/);
    expect(await db.prisma.auditLog.count()).toBe(1);
  });

  it('loads role, status and unit memberships for the guard', async () => {
    const unit = await db.prisma.unit.create({ data: { name: '[ÖRNEK] Test Müdürlüğü' } });
    const user = await db.prisma.user.create({ data: { phoneE164: '+905320000001', role: 'STAFF' } });
    await db.prisma.staffMember.create({ data: { userId: user.id, unitId: unit.id } });

    const repo = new PrismaPrincipalRepository(db.prisma as unknown as PrismaService);
    await expect(repo.load(user.id)).resolves.toEqual({
      id: user.id,
      role: 'STAFF',
      status: 'ACTIVE',
      unitIds: [unit.id],
      // No staff credential yet → no session cut-off and no pending password change (K-170).
      sessionsValidFrom: null,
      mustChangePassword: false,
    });
    await expect(repo.load('00000000-0000-7000-8000-000000000000')).resolves.toBeNull();
  });
});
