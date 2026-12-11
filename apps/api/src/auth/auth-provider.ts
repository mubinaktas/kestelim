/**
 * Pluggable citizen sign-in methods (CLAUDE.md §5.1–5.2, docs/KARARLAR.md K-039, docs/EDEVLET.md).
 *
 * Today only SMS OTP is implemented. e-Devlet Kapısı sign-in needs an institutional application
 * by the municipality, so it is NOT implemented; this interface is the seam it plugs into without
 * changing sessions, tokens or the rest of the app: a provider only proves *who* the person is
 * and returns a `VerifiedIdentity`; AuthService turns that into an account + session.
 */

export type AuthMethod = 'SMS_OTP' | 'EDEVLET';

/** What the client must do after `start`. */
export type AuthChallenge =
  /** A code was sent by SMS to `phone` (normalised E.164). */
  | { kind: 'CODE_SENT'; phone: string; expiresInSeconds: number }
  /**
   * Open `url` in the system browser (Custom Tabs / ASWebAuthenticationSession, never a WebView);
   * the provider redirects back with `state`. Reserved for e-Devlet.
   */
  | { kind: 'REDIRECT'; url: string; state: string; expiresInSeconds: number };

export interface AuthStartInput {
  /** SMS_OTP: the phone number as typed. */
  phone?: string;
  /** e-Devlet: the app's registered redirect URI and PKCE challenge (S256). */
  redirectUri?: string;
  codeChallenge?: string;
  ip: string | null;
}

export interface AuthCompleteInput {
  /** SMS_OTP. */
  phone?: string;
  code?: string;
  /** e-Devlet: authorisation code + state from the redirect, and the PKCE verifier. */
  authorizationCode?: string;
  state?: string;
  codeVerifier?: string;
}

/** Strength of the proof, so sensitive actions can later demand more than an SMS. */
export type AssuranceLevel = 'LOW' | 'SUBSTANTIAL' | 'HIGH';

export interface VerifiedIdentity {
  method: AuthMethod;
  assurance: AssuranceLevel;
  /** SMS_OTP: the verified number. e-Devlet does not have to return one. */
  phoneE164?: string;
  /**
   * e-Devlet: a stable, *keyed hash* of the person's identifier computed inside the provider —
   * the TC kimlik no itself never leaves the provider and is never stored (KVKK minimisation,
   * CLAUDE.md §5.1, §10.1).
   */
  subjectHash?: string;
  /** Only attributes the person agreed to share at the identity provider. */
  claims?: { fullName?: string };
}

export abstract class AuthProvider {
  abstract readonly method: AuthMethod;
  abstract start(input: AuthStartInput): Promise<AuthChallenge>;
  /** Throws ApiError (e.g. OTP_INVALID) when the proof fails; never returns a partial identity. */
  abstract complete(input: AuthCompleteInput): Promise<VerifiedIdentity>;
}
