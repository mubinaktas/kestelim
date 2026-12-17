import { HttpStatus, Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { ApiError } from '../common/api-error';

/**
 * App integrity (CLAUDE.md §5.1: Play Integrity API on Android, App Attest on iOS) for the OTP request
 * (docs/KARARLAR.md K-122). The client sends the attestation it obtained for this request; the API checks it
 * through a verifier port. Google/Apple adapters are not written yet (they need the Play Console / Apple
 * developer accounts, K-009), so the shipped verifier is `NoopAppIntegrityVerifier`.
 */
export type IntegrityPlatform = 'ANDROID' | 'IOS';
export type IntegrityVerdict = 'VALID' | 'INVALID' | 'UNAVAILABLE';
export type IntegrityMode = 'off' | 'monitor' | 'enforce';
export type IntegrityOutcome = 'SKIPPED' | 'MISSING' | 'VALID' | 'INVALID' | 'UNAVAILABLE';

export interface IntegrityCheck {
  platform: IntegrityPlatform;
  token: string;
  /** SHA-256 (hex) of the phone number in E.164: ties the attestation to this request so it cannot be replayed for another number. */
  nonce: string;
}

export abstract class AppIntegrityVerifier {
  /** Name of the backing service ("play-integrity", "app-attest"); null for the no-op. */
  abstract readonly provider: string | null;
  abstract verify(check: IntegrityCheck): Promise<IntegrityVerdict>;
}

/** Placeholder until a real adapter exists: cannot judge anything. */
export class NoopAppIntegrityVerifier extends AppIntegrityVerifier {
  readonly provider = null;
  verify(): Promise<IntegrityVerdict> {
    return Promise.resolve('UNAVAILABLE');
  }
}

/** What the client must put in the attestation nonce for a given (already normalized) phone number. */
export function integrityNonce(phoneE164: string): string {
  return createHash('sha256').update(phoneE164).digest('hex');
}

export const APP_INTEGRITY_MODE = Symbol('APP_INTEGRITY_MODE');

/**
 * - `off` (default): the token is accepted and ignored.
 * - `monitor`: the token is verified and the outcome logged; nothing is ever blocked (measure before enforcing).
 * - `enforce`: only a VALID attestation passes (403 APP_INTEGRITY_FAILED). Refuses to start without a real verifier,
 *   so a missing adapter cannot lock every citizen out.
 */
@Injectable()
export class AppIntegrityGate implements OnModuleInit {
  private readonly logger = new Logger(AppIntegrityGate.name);

  constructor(
    private readonly verifier: AppIntegrityVerifier,
    @Inject(APP_INTEGRITY_MODE) private readonly mode: IntegrityMode,
  ) {}

  onModuleInit(): void {
    if (this.mode === 'enforce' && this.verifier.provider === null) {
      throw new Error('APP_INTEGRITY_MODE=enforce needs an AppIntegrityVerifier adapter (Play Integrity / App Attest); none is configured');
    }
  }

  async check(input: { phoneE164: string | null; platform?: IntegrityPlatform; token?: string }): Promise<IntegrityOutcome> {
    if (this.mode === 'off') return 'SKIPPED';
    let outcome: IntegrityOutcome;
    if (!input.token || !input.platform || !input.phoneE164) {
      outcome = 'MISSING';
    } else {
      try {
        outcome = await this.verifier.verify({ platform: input.platform, token: input.token, nonce: integrityNonce(input.phoneE164) });
      } catch (err) {
        // A broken Google/Apple call is "unavailable", not "invalid": it must not look like an attack.
        this.logger.warn(`integrity verifier failed: ${err instanceof Error ? err.message : String(err)}`);
        outcome = 'UNAVAILABLE';
      }
    }
    // Never log the token or the number.
    this.logger.log(`otp request integrity=${outcome} platform=${input.platform ?? '-'} mode=${this.mode}`);
    if (this.mode === 'enforce' && outcome !== 'VALID') throw new ApiError('APP_INTEGRITY_FAILED', HttpStatus.FORBIDDEN);
    return outcome;
  }
}
