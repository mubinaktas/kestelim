import { randomUUID } from 'node:crypto';
import { NewStaff, StaffCredentialRecord, StaffCredentialRepository } from '../staff-credential.repository';

export class InMemoryStaffCredentialRepository extends StaffCredentialRepository {
  readonly rows: StaffCredentialRecord[] = [];
  readonly recovery: { credentialId: string; codeHash: string; usedAt: Date | null }[] = [];
  readonly memberships: { userId: string; unitId: string }[] = [];

  findByEmail(email: string): Promise<StaffCredentialRecord | null> {
    return Promise.resolve(this.copy(this.rows.find((r) => r.email === email)));
  }

  findByUserId(userId: string): Promise<StaffCredentialRecord | null> {
    return Promise.resolve(this.copy(this.rows.find((r) => r.userId === userId)));
  }

  createStaff(d: NewStaff): Promise<{ userId: string }> {
    if (this.rows.some((r) => r.email === d.email)) return Promise.reject(new Error('unique violation: email'));
    const userId = randomUUID();
    this.rows.push({
      id: randomUUID(),
      userId,
      email: d.email,
      passwordHash: d.passwordHash,
      passwordChangedAt: d.at,
      totpSecretEnc: null,
      totpEnabledAt: null,
      totpLastStep: null,
      mustChangePassword: false,
      failedAttempts: 0,
      lockedUntil: null,
      user: { id: userId, role: d.role, status: 'ACTIVE', fullName: d.fullName },
    });
    for (const unitId of d.unitIds) this.memberships.push({ userId, unitId });
    return Promise.resolve({ userId });
  }

  registerFailure(id: string, at: Date, max: number, lockMs: number): Promise<{ locked: boolean }> {
    const r = this.get(id);
    if (r.failedAttempts + 1 >= max) {
      r.failedAttempts = 0;
      r.lockedUntil = new Date(at.getTime() + lockMs);
    } else {
      r.failedAttempts += 1;
    }
    return Promise.resolve({ locked: !!r.lockedUntil && r.lockedUntil > at });
  }

  recordSuccessfulLogin(id: string): Promise<void> {
    Object.assign(this.get(id), { failedAttempts: 0, lockedUntil: null });
    return Promise.resolve();
  }

  setPendingTotp(id: string, sealedSecret: string): Promise<boolean> {
    const r = this.get(id);
    if (r.totpEnabledAt) return Promise.resolve(false);
    r.totpSecretEnc = sealedSecret;
    return Promise.resolve(true);
  }

  enableTotp(id: string, step: number, at: Date, hashes: string[]): Promise<boolean> {
    const r = this.get(id);
    if (r.totpEnabledAt || !r.totpSecretEnc) return Promise.resolve(false);
    Object.assign(r, { totpEnabledAt: at, totpLastStep: step });
    void this.replaceRecoveryCodes(id, hashes);
    return Promise.resolve(true);
  }

  advanceTotpStep(id: string, step: number): Promise<boolean> {
    const r = this.get(id);
    if (r.totpLastStep !== null && r.totpLastStep >= step) return Promise.resolve(false);
    r.totpLastStep = step;
    return Promise.resolve(true);
  }

  consumeRecoveryCode(id: string, codeHash: string, at: Date): Promise<boolean> {
    const c = this.recovery.find((x) => x.credentialId === id && x.codeHash === codeHash && !x.usedAt);
    if (!c) return Promise.resolve(false);
    c.usedAt = at;
    return Promise.resolve(true);
  }

  replaceRecoveryCodes(id: string, hashes: string[]): Promise<void> {
    for (let i = this.recovery.length - 1; i >= 0; i--) if (this.recovery[i].credentialId === id) this.recovery.splice(i, 1);
    for (const codeHash of hashes) this.recovery.push({ credentialId: id, codeHash, usedAt: null });
    return Promise.resolve();
  }

  countUnusedRecoveryCodes(id: string): Promise<number> {
    return Promise.resolve(this.recovery.filter((x) => x.credentialId === id && !x.usedAt).length);
  }

  setPassword(id: string, passwordHash: string, at: Date): Promise<void> {
    Object.assign(this.get(id), { passwordHash, passwordChangedAt: at, mustChangePassword: false });
    return Promise.resolve();
  }

  private get(id: string): StaffCredentialRecord {
    const r = this.rows.find((x) => x.id === id);
    if (!r) throw new Error(`no credential ${id}`);
    return r;
  }

  private copy(r: StaffCredentialRecord | undefined): StaffCredentialRecord | null {
    return r ? { ...r, user: { ...r.user } } : null;
  }
}
