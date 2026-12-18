import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';

/**
 * Guards the indexes chosen in the EXPLAIN review (docs/SORGU-INCELEMESI.md, K-111). The timing was measured on a year
 * of synthetic data; here we only check that each index exists and *can* serve its query shape. Test tables are tiny,
 * so the planner would rightly prefer a sequential scan: it is switched off inside the transaction.
 */
describeDb('Query indexes (K-111)', () => {
  let db: TestDatabase;

  beforeAll(async () => {
    db = await createTestDatabase();
  }, 90_000);

  afterAll(async () => {
    await db?.drop();
  });

  async function plan(sql: string): Promise<string> {
    return db.prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET LOCAL enable_seqscan = off');
      const rows = await tx.$queryRawUnsafe<{ 'QUERY PLAN': string }[]>(`EXPLAIN ${sql}`);
      return rows.map((r) => r['QUERY PLAN']).join('\n');
    });
  }

  it('all indexes from the review exist (incl. the partial one Prisma does not model)', async () => {
    const rows = await db.prisma.$queryRaw<{ indexname: string }[]>`SELECT indexname FROM pg_indexes WHERE schemaname = 'public'`;
    const names = new Set(rows.map((r) => r.indexname));
    for (const n of [
      'appointments_slot_id_status_idx',
      'complaints_sla_due_at_id_idx',
      'complaints_created_at_idx',
      'complaints_title_trgm_idx',
      'complaints_resolved_at_rated_idx',
    ]) {
      expect(names).toContain(n);
    }
    expect(names).not.toContain('appointments_slot_id_idx'); // replaced by its (slot_id, status) superset
  });

  it('inbox search (substring of the title) can use the trigram index', async () => {
    const p = await plan(`SELECT id FROM complaints WHERE tracking_no = 'X' OR title ILIKE '%çukur%'`);
    expect(p).toContain('complaints_title_trgm_idx');
  });

  it('dashboard satisfaction average can use the partial resolved_at index', async () => {
    const p = await plan(`SELECT avg(satisfaction_score) FROM complaints WHERE deleted_at IS NULL AND satisfaction_score IS NOT NULL AND resolved_at >= now() - interval '30 days'`);
    expect(p).toContain('complaints_resolved_at_rated_idx');
  });

  it('today’s booking counts per status read the (slot_id, status) index; inbox default order uses (sla_due_at, id)', async () => {
    const counts = await plan(
      `SELECT a.status, count(*) FROM appointments a JOIN appointment_slots s ON s.id = a.slot_id WHERE s.starts_at >= now() AND s.starts_at < now() + interval '1 day' GROUP BY 1`,
    );
    expect(counts).toContain('appointments_slot_id_status_idx');
    const inbox = await plan(`SELECT id FROM complaints WHERE deleted_at IS NULL ORDER BY sla_due_at, id LIMIT 25`);
    expect(inbox).toContain('complaints_sla_due_at_id_idx');
  });
});
