/**
 * A source of duty-pharmacy data (CLAUDE.md §6.5). Each official source is an adapter; when a
 * site changes its layout only its adapter changes. Adapters never write to the database.
 */
export interface DutyRecord {
  name: string;
  /** Upper-case Turkish district name, e.g. "KESTEL". */
  district: string;
  address: string;
  /** Directions such as "(… ASM KARŞISI)", when the source gives them. */
  addressNote: string | null;
  phones: string[];
  lat: number | null;
  lng: number | null;
  startsAt: Date;
  endsAt: Date;
}

/** Something in the source that did not look as expected. `district` is null if unknown. */
export interface ParseIssue {
  index: number;
  district: string | null;
  message: string;
}

export interface DutySnapshot {
  sourceId: string;
  fetchedAt: Date;
  /** sha256 of the raw response, stored with each shift (pharmacy_duty_days.source_hash). */
  contentHash: string;
  /** Records for the target district only. */
  records: DutyRecord[];
  /** Records found for all districts; a sudden drop means the page changed. */
  totalRecordCount: number;
  /** `affectsTarget` is true when the record is (or may be) in the target district. */
  issues: Array<ParseIssue & { affectsTarget: boolean }>;
}

export abstract class PharmacySource {
  abstract readonly id: string;
  /** Shown to citizens next to the data ("Kaynak: …"). */
  abstract readonly displayName: string;
  abstract readonly publicUrl: string;
  abstract fetchSnapshot(): Promise<DutySnapshot>;
}

/** The source could not be read or no longer looks like what the adapter understands. */
export class SourceUnavailableError extends Error {
  override readonly name = 'SourceUnavailableError';
}
