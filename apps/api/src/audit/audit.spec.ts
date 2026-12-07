import { Body, Controller, INestApplication, Param, Post } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { IsOptional, IsString } from 'class-validator';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from '../app.setup';
import { StaffAuth } from '../authz/auth.decorators';
import { AuthGuard } from '../authz/auth.guard';
import { InMemoryPrincipalRepository, PrincipalRepository } from '../authz/principal.repository';
import { signTestToken, testJwt } from '../authz/testing';
import { ApiError } from '../common/api-error';
import { Audit, AuditInterceptor } from './audit.interceptor';
import { AuditRepository, InMemoryAuditRepository } from './audit.repository';
import { AuditService } from './audit.service';

class NoteDto {
  @IsString()
  text!: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  password?: string;
}

@Controller('admin/things')
class ThingsController {
  @Post(':id/notes')
  @StaffAuth()
  @Audit({ action: 'THING_NOTE_ADDED', entity: 'thing', idParam: 'id' })
  add(@Param('id') id: string, @Body() _body: NoteDto) {
    return { id, ok: true };
  }

  @Post()
  @StaffAuth()
  @Audit({ action: 'THING_CREATED', entity: 'thing', includeBody: false })
  create() {
    return { id: 'new-thing' };
  }

  @Post('fail')
  @StaffAuth()
  @Audit({ action: 'THING_FAILED', entity: 'thing' })
  fail() {
    throw new ApiError('VALIDATION_FAILED', 400);
  }
}

describe('Audit (append-only audit_logs writer)', () => {
  let app: INestApplication<App>;
  let token: string;
  const audit = new InMemoryAuditRepository();

  beforeAll(async () => {
    const jwt: JwtService = testJwt();
    const principals = new InMemoryPrincipalRepository();
    principals.users.set('staff-1', { id: 'staff-1', role: 'STAFF', status: 'ACTIVE', unitIds: [] });
    token = signTestToken(jwt, { sub: 'staff-1', role: 'STAFF', typ: 'staff' });

    const moduleRef = await Test.createTestingModule({
      controllers: [ThingsController],
      providers: [
        AuthGuard,
        AuditService,
        AuditInterceptor,
        { provide: JwtService, useValue: jwt },
        { provide: PrincipalRepository, useValue: principals },
        { provide: AuditRepository, useValue: audit },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(() => app.close());
  beforeEach(() => audit.entries.splice(0));

  it('records actor, entity id, ip, user agent and a redacted body after success', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/admin/things/t-1/notes')
      .set('Authorization', `Bearer ${token}`)
      .set('User-Agent', 'panel-test')
      .send({ text: 'aranacak: 0532 123 45 67', phone: '+905321234567', password: 'hunter2' })
      .expect(201);

    expect(audit.entries).toHaveLength(1);
    expect(audit.entries[0]).toMatchObject({
      actorId: 'staff-1',
      action: 'THING_NOTE_ADDED',
      entity: 'thing',
      entityId: 't-1',
      userAgent: 'panel-test',
      diff: { body: { text: 'aranacak: *********67', phone: '***********67', password: '[REDACTED]' } },
    });
    expect(audit.entries[0].ip).toBeTruthy();
  });

  it('takes the entity id from the response and can skip the body', async () => {
    await request(app.getHttpServer()).post('/api/v1/admin/things').set('Authorization', `Bearer ${token}`).expect(201);
    expect(audit.entries[0]).toMatchObject({ action: 'THING_CREATED', entityId: 'new-thing', diff: null });
  });

  it('writes nothing when the handler fails or the caller is rejected', async () => {
    await request(app.getHttpServer()).post('/api/v1/admin/things/fail').set('Authorization', `Bearer ${token}`).expect(400);
    await request(app.getHttpServer()).post('/api/v1/admin/things').expect(401);
    expect(audit.entries).toHaveLength(0);
  });

  it('AuditService strips secrets and masks phones before storing', async () => {
    const repo = new InMemoryAuditRepository();
    await new AuditService(repo).record({
      actorId: 'a',
      action: 'X',
      entity: 'user',
      diff: { phone: '+905321234567', password: 'p', note: '0532 123 45 67' },
    });
    expect(repo.entries[0].diff).toEqual({ phone: '***********67', password: '[REDACTED]', note: '*********67' });
  });

  it('recordSafe swallows (and logs) storage failures; record propagates them', async () => {
    const broken = new (class extends AuditRepository {
      append(): Promise<void> {
        return Promise.reject(new Error('db down'));
      }
    })();
    const service = new AuditService(broken);
    await expect(service.recordSafe({ actorId: null, action: 'X', entity: 'y' })).resolves.toBeUndefined();
    await expect(service.record({ actorId: null, action: 'X', entity: 'y' })).rejects.toThrow('db down');
  });
});
