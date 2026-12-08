import type { DutyRecord } from './sources/pharmacy-source';

// Abstract classes double as Nest DI tokens; Prisma implementations live in ./prisma,
// in-memory ones (for unit and e2e tests) in ./testing.

export interface PharmacyView {
  id: string;
  name: string;
  address: string;
  addressNote: string | null;
  phones: string[];
  lat: number | null;
  lng: number | null;
}

export type ShiftSource = 'SCRAPER' | 'MANUAL';

export interface DutyShiftView {
  pharmacy: PharmacyView;
  startsAt: Date;
  endsAt: Date;
  source: ShiftSource;
}

export interface ScrapedShift {
  /** Stable key for the pharmacy at this source (pharmacies.official_source_id). */
  officialSourceId: string;
  record: DutyRecord;
}

export interface SaveSnapshotResult {
  shiftsWritten: number;
  /** Shifts left alone because staff entered or corrected them by hand. */
  shiftsKeptManual: number;
  /** Scraped shifts for the same days that the source no longer lists. */
  shiftsRemoved: number;
}

export abstract class PharmacyRepository {
  /**
   * Writes one validated snapshot atomically: upserts pharmacies, upserts SCRAPER shifts, never
   * touches MANUAL shifts, and removes SCRAPER shifts on the snapshot's days that it no longer lists.
   */
  abstract saveScrapedSnapshot(input: {
    sourceId: string;
    fetchedAt: Date;
    contentHash: string;
    shifts: ScrapedShift[];
  }): Promise<SaveSnapshotResult>;
  /** Active pharmacies' shifts with startsAt <= at < endsAt. */
  abstract findShiftsCovering(at: Date): Promise<DutyShiftView[]>;
  /** Active pharmacies' shifts with start <= startsAt < end. */
  abstract findShiftsStartingBetween(start: Date, end: Date): Promise<DutyShiftView[]>;
  abstract findPharmacy(id: string): Promise<PharmacyView | null>;
  /** Latest time staff added or changed a shift by hand, if ever. */
  abstract latestManualChangeAt(): Promise<Date | null>;
}

export type FinishedRunStatus = 'SUCCESS' | 'PARTIAL' | 'FAILED';

export abstract class DataSourceRunRepository {
  abstract start(source: string, at: Date): Promise<{ id: string }>;
  abstract finish(
    id: string,
    data: { status: FinishedRunStatus; finishedAt: Date; recordCount: number | null; error: string | null },
  ): Promise<void>;
  /** End of the latest run that saved data (SUCCESS or PARTIAL). */
  abstract lastSavedAt(source: string): Promise<Date | null>;
}
