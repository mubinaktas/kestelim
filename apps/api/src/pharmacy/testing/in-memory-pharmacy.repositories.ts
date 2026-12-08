import { randomUUID } from 'node:crypto';
import type { AuditEntry } from '../../audit/audit.types';
import { InMemoryAuditLogRepository } from '../../audit/testing/in-memory-audit-log.repository';
import { Clock } from '../../common/clock';
import {
  AdminPharmacyView,
  AdminShiftView,
  AuditFor,
  PharmacyAdminRepository,
  PharmacyInput,
  ShiftInput,
} from '../admin/pharmacy-admin.repository';
import { DutySnapshot, PharmacySource } from '../sources/pharmacy-source';
import { dutyDayOf } from '../duty-window';
import {
  DataSourceRunRepository,
  DutyShiftView,
  FinishedRunStatus,
  PharmacyRepository,
  PharmacyView,
  SaveSnapshotResult,
  ScrapedShift,
  ShiftSource,
} from '../pharmacy.repositories';

/** Test doubles mirroring the Prisma repositories' semantics. */

interface PharmacyRow extends PharmacyView {
  officialSourceId: string | null;
  active: boolean;
}

interface ShiftRow {
  id: string;
  pharmacyId: string;
  date: string;
  startsAt: Date;
  endsAt: Date;
  source: ShiftSource;
  fetchedAt: Date;
  sourceHash: string | null;
  updatedAt: Date;
}

export class InMemoryPharmacyRepository extends PharmacyRepository {
  readonly pharmacies: PharmacyRow[] = [];
  readonly shifts: ShiftRow[] = [];

  constructor(private readonly clock: Clock) {
    super();
  }

  /** Test helper: what staff would enter in the panel. */
  addManualShift(pharmacy: Omit<PharmacyView, 'id'>, startsAt: Date, endsAt: Date): PharmacyRow {
    const row: PharmacyRow = { id: randomUUID(), officialSourceId: null, active: true, ...pharmacy };
    this.pharmacies.push(row);
    const now = this.clock.now();
    this.shifts.push({
      id: randomUUID(),
      pharmacyId: row.id,
      date: dutyDayOf({ startsAt, endsAt }),
      startsAt,
      endsAt,
      source: 'MANUAL',
      fetchedAt: now,
      sourceHash: null,
      updatedAt: now,
    });
    return row;
  }

  saveScrapedSnapshot(input: {
    sourceId: string;
    fetchedAt: Date;
    contentHash: string;
    shifts: ScrapedShift[];
  }): Promise<SaveSnapshotResult> {
    let shiftsWritten = 0;
    let shiftsKeptManual = 0;
    const days = new Set<string>();
    const listed = new Set<string>();
    const now = this.clock.now();

    for (const { officialSourceId, record } of input.shifts) {
      let pharmacy = this.pharmacies.find((p) => p.officialSourceId === officialSourceId);
      const fields = {
        name: record.name,
        address: record.address,
        addressNote: record.addressNote,
        phones: [...record.phones],
        lat: record.lat,
        lng: record.lng,
      };
      if (pharmacy) Object.assign(pharmacy, fields);
      else {
        pharmacy = { id: randomUUID(), officialSourceId, active: true, ...fields };
        this.pharmacies.push(pharmacy);
      }

      const day = dutyDayOf(record);
      days.add(day);
      listed.add(`${pharmacy.id}|${record.startsAt.getTime()}`);

      const existing = this.shifts.find(
        (s) => s.pharmacyId === pharmacy.id && s.startsAt.getTime() === record.startsAt.getTime(),
      );
      if (existing?.source === 'MANUAL') {
        shiftsKeptManual++;
        continue;
      }
      if (existing) {
        Object.assign(existing, {
          endsAt: record.endsAt,
          fetchedAt: input.fetchedAt,
          sourceHash: input.contentHash,
          updatedAt: now,
        });
      } else {
        this.shifts.push({
          id: randomUUID(),
          pharmacyId: pharmacy.id,
          date: day,
          startsAt: record.startsAt,
          endsAt: record.endsAt,
          source: 'SCRAPER',
          fetchedAt: input.fetchedAt,
          sourceHash: input.contentHash,
          updatedAt: now,
        });
      }
      shiftsWritten++;
    }

    const before = this.shifts.length;
    const keep = this.shifts.filter(
      (s) => !(s.source === 'SCRAPER' && days.has(s.date) && !listed.has(`${s.pharmacyId}|${s.startsAt.getTime()}`)),
    );
    this.shifts.splice(0, this.shifts.length, ...keep);
    return Promise.resolve({ shiftsWritten, shiftsKeptManual, shiftsRemoved: before - keep.length });
  }

  findShiftsCovering(at: Date): Promise<DutyShiftView[]> {
    const t = at.getTime();
    return Promise.resolve(this.view((s) => s.startsAt.getTime() <= t && t < s.endsAt.getTime()));
  }

  findShiftsStartingBetween(start: Date, end: Date): Promise<DutyShiftView[]> {
    return Promise.resolve(
      this.view((s) => s.startsAt.getTime() >= start.getTime() && s.startsAt.getTime() < end.getTime()),
    );
  }

  findPharmacy(id: string): Promise<PharmacyView | null> {
    const p = this.pharmacies.find((row) => row.id === id && row.active);
    return Promise.resolve(p ? this.publicView(p) : null);
  }

  latestManualChangeAt(): Promise<Date | null> {
    const times = this.shifts.filter((s) => s.source === 'MANUAL').map((s) => s.updatedAt.getTime());
    return Promise.resolve(times.length ? new Date(Math.max(...times)) : null);
  }

  private view(match: (s: ShiftRow) => boolean): DutyShiftView[] {
    return this.shifts
      .filter(match)
      .map((s) => ({ s, p: this.pharmacies.find((p) => p.id === s.pharmacyId) }))
      .filter((x): x is { s: ShiftRow; p: PharmacyRow } => !!x.p && x.p.active)
      .sort((a, b) => a.s.startsAt.getTime() - b.s.startsAt.getTime() || a.p.name.localeCompare(b.p.name, 'tr'))
      .map(({ s, p }) => ({ pharmacy: this.publicView(p), startsAt: s.startsAt, endsAt: s.endsAt, source: s.source }));
  }

  private publicView(p: PharmacyRow): PharmacyView {
    return {
      id: p.id,
      name: p.name,
      address: p.address,
      addressNote: p.addressNote,
      phones: [...p.phones],
      lat: p.lat,
      lng: p.lng,
    };
  }
}

interface RunRow {
  id: string;
  source: string;
  startedAt: Date;
  finishedAt: Date | null;
  status: FinishedRunStatus | 'RUNNING';
  recordCount: number | null;
  error: string | null;
}

export class InMemoryDataSourceRunRepository extends DataSourceRunRepository {
  readonly rows: RunRow[] = [];

  start(source: string, at: Date): Promise<{ id: string }> {
    const row: RunRow = { id: randomUUID(), source, startedAt: at, finishedAt: null, status: 'RUNNING', recordCount: null, error: null };
    this.rows.push(row);
    return Promise.resolve({ id: row.id });
  }

  finish(
    id: string,
    data: { status: FinishedRunStatus; finishedAt: Date; recordCount: number | null; error: string | null },
  ): Promise<void> {
    const row = this.rows.find((r) => r.id === id);
    if (row) Object.assign(row, data);
    return Promise.resolve();
  }

  lastSavedAt(source: string): Promise<Date | null> {
    const times = this.rows
      .filter((r) => r.source === source && (r.status === 'SUCCESS' || r.status === 'PARTIAL') && r.finishedAt)
      .map((r) => r.finishedAt!.getTime());
    return Promise.resolve(times.length ? new Date(Math.max(...times)) : null);
  }
}

/** A source whose next answer the test decides. */
export class StubPharmacySource extends PharmacySource {
  readonly id = 'stub-source';
  readonly displayName = 'Örnek Kaynak';
  readonly publicUrl = 'https://example.test/nobetci';
  next: () => Promise<DutySnapshot> = () => Promise.reject(new Error('no snapshot configured'));

  fetchSnapshot(): Promise<DutySnapshot> {
    return this.next();
  }
}

/** Staff corrections over the same in-memory rows; audit rows go to the in-memory audit log. */
export class InMemoryPharmacyAdminRepository extends PharmacyAdminRepository {
  constructor(
    private readonly base: InMemoryPharmacyRepository,
    private readonly audit: InMemoryAuditLogRepository,
  ) {
    super();
  }

  listPharmacies(search: string | null): Promise<AdminPharmacyView[]> {
    const needle = search?.toLocaleLowerCase('tr-TR') ?? null;
    return Promise.resolve(
      this.base.pharmacies
        .filter((p) => needle === null || p.name.toLocaleLowerCase('tr-TR').includes(needle))
        .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
        .map((p) => this.adminView(p)),
    );
  }

  findPharmacy(id: string): Promise<AdminPharmacyView | null> {
    const p = this.base.pharmacies.find((row) => row.id === id);
    return Promise.resolve(p ? this.adminView(p) : null);
  }

  async createPharmacy(input: PharmacyInput, at: Date, audit: AuditFor<AdminPharmacyView>): Promise<AdminPharmacyView> {
    const row: PharmacyRow = { id: randomUUID(), officialSourceId: null, active: true, ...input, phones: [...input.phones] };
    this.base.pharmacies.push(row);
    const saved = this.adminView(row);
    await this.audit.append(audit(saved), at);
    return saved;
  }

  async updatePharmacy(
    id: string,
    patch: Partial<PharmacyInput> & { active?: boolean },
    at: Date,
    audit: AuditFor<AdminPharmacyView>,
  ): Promise<AdminPharmacyView> {
    const row = this.base.pharmacies.find((p) => p.id === id);
    if (!row) throw new Error(`no pharmacy ${id}`);
    Object.assign(row, patch);
    const saved = this.adminView(row);
    await this.audit.append(audit(saved), at);
    return saved;
  }

  listShiftsStartingBetween(start: Date, end: Date): Promise<AdminShiftView[]> {
    return Promise.resolve(
      this.base.shifts
        .filter((s) => s.startsAt.getTime() >= start.getTime() && s.startsAt.getTime() < end.getTime())
        .map((s) => this.shiftView(s))
        .sort(
          (a, b) => a.startsAt.getTime() - b.startsAt.getTime() || a.pharmacy.name.localeCompare(b.pharmacy.name, 'tr'),
        ),
    );
  }

  findShift(id: string): Promise<AdminShiftView | null> {
    const s = this.base.shifts.find((row) => row.id === id);
    return Promise.resolve(s ? this.shiftView(s) : null);
  }

  findShiftByStart(pharmacyId: string, startsAt: Date): Promise<AdminShiftView | null> {
    const s = this.base.shifts.find(
      (row) => row.pharmacyId === pharmacyId && row.startsAt.getTime() === startsAt.getTime(),
    );
    return Promise.resolve(s ? this.shiftView(s) : null);
  }

  async saveManualShift(input: ShiftInput, at: Date, audit: AuditFor<AdminShiftView>): Promise<AdminShiftView> {
    const fields = { date: input.date, endsAt: input.endsAt, source: 'MANUAL' as const, fetchedAt: at, sourceHash: null, updatedAt: at };
    let row = this.base.shifts.find(
      (s) => s.pharmacyId === input.pharmacyId && s.startsAt.getTime() === input.startsAt.getTime(),
    );
    if (row) Object.assign(row, fields);
    else {
      row = { id: randomUUID(), pharmacyId: input.pharmacyId, startsAt: input.startsAt, ...fields };
      this.base.shifts.push(row);
    }
    const saved = this.shiftView(row);
    await this.audit.append(audit(saved), at);
    return saved;
  }

  async updateShift(
    id: string,
    input: Omit<ShiftInput, 'pharmacyId'>,
    at: Date,
    audit: AuditFor<AdminShiftView>,
  ): Promise<AdminShiftView> {
    const row = this.base.shifts.find((s) => s.id === id);
    if (!row) throw new Error(`no shift ${id}`);
    Object.assign(row, { ...input, fetchedAt: at, updatedAt: at });
    const saved = this.shiftView(row);
    await this.audit.append(audit(saved), at);
    return saved;
  }

  async deleteShift(id: string, at: Date, audit: AuditEntry): Promise<void> {
    const i = this.base.shifts.findIndex((s) => s.id === id);
    if (i >= 0) this.base.shifts.splice(i, 1);
    await this.audit.append(audit, at);
  }

  private adminView(p: PharmacyRow): AdminPharmacyView {
    const { officialSourceId, ...rest } = p;
    return { ...rest, phones: [...p.phones], sourceManaged: officialSourceId !== null };
  }

  private shiftView(s: ShiftRow): AdminShiftView {
    const p = this.base.pharmacies.find((row) => row.id === s.pharmacyId);
    return {
      id: s.id,
      pharmacy: { id: s.pharmacyId, name: p?.name ?? '?' },
      date: s.date,
      startsAt: s.startsAt,
      endsAt: s.endsAt,
      source: s.source,
      updatedAt: s.updatedAt,
    };
  }
}
