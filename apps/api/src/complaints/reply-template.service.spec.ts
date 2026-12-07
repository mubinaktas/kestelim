import { FakeClock } from '../auth/testing/in-memory-repositories';
import type { Role } from '../auth/auth.types';
import type { Principal } from '../authz';
import { ReplyTemplateService } from './reply-template.service';
import { InMemoryReplyTemplateRepository } from './testing/in-memory-complaint.repository';

const UNIT_A = '00000000-0000-7000-8000-00000000000a';
const UNIT_B = '00000000-0000-7000-8000-00000000000b';
const p = (role: Role, unitIds: string[] = []): Principal => ({
  userId: `00000000-0000-7000-8000-${role.length.toString().padStart(12, '0')}`,
  role,
  audience: 'staff',
  deviceId: null,
  unitIds,
});

describe('ReplyTemplateService', () => {
  let repo: InMemoryReplyTemplateRepository;
  let svc: ReplyTemplateService;

  beforeEach(() => {
    repo = new InMemoryReplyTemplateRepository(new FakeClock());
    svc = new ReplyTemplateService(repo);
  });

  it('shows staff their unit’s and the shared templates only', async () => {
    await svc.create(p('ADMIN'), { title: '[ÖRNEK] Ortak', body: '[ÖRNEK] Teşekkür ederiz.' });
    await svc.create(p('UNIT_MANAGER', [UNIT_A]), { title: '[ÖRNEK] A', body: '[ÖRNEK] Ekibimiz yönlendirildi.', unitId: UNIT_A });
    await svc.create(p('ADMIN'), { title: '[ÖRNEK] B', body: '[ÖRNEK] B birimi yanıtı.', unitId: UNIT_B });
    expect((await svc.list(p('STAFF', [UNIT_A]))).map((t) => t.title)).toEqual(['[ÖRNEK] A', '[ÖRNEK] Ortak']);
    expect((await svc.list(p('ADMIN'))).map((t) => t.title)).toHaveLength(3);
  });

  it('lets a unit manager maintain only their own unit’s templates', async () => {
    const manager = p('UNIT_MANAGER', [UNIT_A]);
    await expect(svc.create(manager, { title: 'x1', body: 'paylaşılan', unitId: null })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(svc.create(manager, { title: 'x2', body: 'başka birim', unitId: UNIT_B })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    const b = await svc.create(p('ADMIN'), { title: '[ÖRNEK] B', body: '[ÖRNEK] metin', unitId: UNIT_B });
    await expect(svc.update(manager, b.id, { active: false })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    const a = await svc.create(manager, { title: '[ÖRNEK] A', body: '[ÖRNEK] metin', unitId: UNIT_A });
    await svc.update(manager, a.id, { active: false });
    expect(await svc.list(p('STAFF', [UNIT_A]))).toEqual([]);
  });
});
