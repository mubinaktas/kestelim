import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { istanbulDate, istanbulDayBounds } from '../common/istanbul-time';
import { isOnDutyAt } from './duty-window';
import { PHARMACY_CONFIG, PharmacyConfig } from './pharmacy.config';
import { DataSourceRunRepository, DutyShiftView, PharmacyRepository, PharmacyView } from './pharmacy.repositories';
import { PharmacySource } from './sources/pharmacy-source';

export interface DutyPharmacy extends PharmacyView {
  startsAt: Date;
  endsAt: Date;
  onDutyNow: boolean;
}

export interface DutyListing {
  /** "now": shifts covering the request time; "date": shifts starting on an Istanbul day. */
  mode: 'now' | 'date';
  at: Date;
  date: string;
  source: { name: string; url: string };
  /** Last time the list was confirmed: a successful source read or a manual entry. */
  dataUpdatedAt: Date | null;
  /** True when dataUpdatedAt is missing or older than the configured limit (24 h). */
  stale: boolean;
  pharmacies: DutyPharmacy[];
}

@Injectable()
export class PharmacyQueryService {
  constructor(
    private readonly pharmacies: PharmacyRepository,
    private readonly runs: DataSourceRunRepository,
    private readonly source: PharmacySource,
    private readonly clock: Clock,
    @Inject(PHARMACY_CONFIG) private readonly config: PharmacyConfig,
  ) {}

  async listNow(): Promise<DutyListing> {
    const at = this.clock.now();
    const shifts = await this.pharmacies.findShiftsCovering(at);
    return this.listing('now', at, istanbulDate(at), shifts);
  }

  async listForDate(date: string): Promise<DutyListing> {
    const bounds = istanbulDayBounds(date);
    if (!bounds) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['date must be YYYY-MM-DD'] });
    const shifts = await this.pharmacies.findShiftsStartingBetween(bounds.start, bounds.end);
    return this.listing('date', this.clock.now(), date, shifts);
  }

  async getPharmacy(id: string): Promise<PharmacyView> {
    const pharmacy = await this.pharmacies.findPharmacy(id);
    if (!pharmacy) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return pharmacy;
  }

  private async listing(mode: 'now' | 'date', at: Date, date: string, shifts: DutyShiftView[]): Promise<DutyListing> {
    const [saved, manual] = await Promise.all([
      this.runs.lastSavedAt(this.source.id),
      this.pharmacies.latestManualChangeAt(),
    ]);
    const candidates = [saved, manual].filter((d): d is Date => d !== null);
    const dataUpdatedAt = candidates.length ? new Date(Math.max(...candidates.map((d) => d.getTime()))) : null;
    const stale =
      !dataUpdatedAt || at.getTime() - dataUpdatedAt.getTime() > this.config.staleAfterHours * 3600_000;

    return {
      mode,
      at,
      date,
      source: { name: this.source.displayName, url: this.source.publicUrl },
      dataUpdatedAt,
      stale,
      pharmacies: shifts.map((s) => ({
        ...s.pharmacy,
        startsAt: s.startsAt,
        endsAt: s.endsAt,
        onDutyNow: isOnDutyAt(s, at),
      })),
    };
  }
}
