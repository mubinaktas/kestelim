import type { AuditEntry } from '../../audit/audit.repository';
import type { PharmacyView, ShiftSource } from '../pharmacy.repositories';

// Abstract class doubles as the Nest DI token; Prisma implementation in ../prisma, in-memory in ../testing.

export interface AdminPharmacyView extends PharmacyView {
  active: boolean;
  /** Filled and refreshed by the official source; staff may only hide it (active = false). */
  sourceManaged: boolean;
}

export interface PharmacyInput {
  name: string;
  address: string;
  addressNote: string | null;
  phones: string[];
  lat: number | null;
  lng: number | null;
}

export interface AdminShiftView {
  id: string;
  pharmacy: { id: string; name: string };
  /** Istanbul day the shift starts. */
  date: string;
  startsAt: Date;
  endsAt: Date;
  source: ShiftSource;
  updatedAt: Date;
}

export interface ShiftInput {
  pharmacyId: string;
  date: string;
  startsAt: Date;
  endsAt: Date;
}

/** Builds the audit row from the saved record; written in the same transaction as the change. */
export type AuditFor<T> = (saved: T) => AuditEntry;

/**
 * Staff corrections of duty-pharmacy data (CLAUDE.md §6.5 "manuel düzeltme / manuel giriş").
 * Every change is written together with its audit_logs row, or not at all.
 */
export abstract class PharmacyAdminRepository {
  abstract listPharmacies(search: string | null): Promise<AdminPharmacyView[]>;
  abstract findPharmacy(id: string): Promise<AdminPharmacyView | null>;
  abstract createPharmacy(input: PharmacyInput, at: Date, audit: AuditFor<AdminPharmacyView>): Promise<AdminPharmacyView>;
  abstract updatePharmacy(
    id: string,
    patch: Partial<PharmacyInput> & { active?: boolean },
    at: Date,
    audit: AuditFor<AdminPharmacyView>,
  ): Promise<AdminPharmacyView>;

  /** Shifts of all pharmacies (hidden ones included) with start <= startsAt < end. */
  abstract listShiftsStartingBetween(start: Date, end: Date): Promise<AdminShiftView[]>;
  abstract findShift(id: string): Promise<AdminShiftView | null>;
  abstract findShiftByStart(pharmacyId: string, startsAt: Date): Promise<AdminShiftView | null>;
  /**
   * Creates a MANUAL shift, or turns the scraped shift with the same pharmacy and start into a
   * MANUAL one (the scraper never overwrites MANUAL shifts).
   */
  abstract saveManualShift(input: ShiftInput, at: Date, audit: AuditFor<AdminShiftView>): Promise<AdminShiftView>;
  abstract updateShift(
    id: string,
    input: Omit<ShiftInput, 'pharmacyId'>,
    at: Date,
    audit: AuditFor<AdminShiftView>,
  ): Promise<AdminShiftView>;
  abstract deleteShift(id: string, at: Date, audit: AuditEntry): Promise<void>;
}
