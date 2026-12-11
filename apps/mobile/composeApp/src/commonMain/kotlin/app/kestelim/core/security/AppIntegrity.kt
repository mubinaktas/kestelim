package app.kestelim.core.security

/**
 * Device/app attestation seam (CLAUDE.md §5.1, §10.2, K-094): Play Integrity API on Android,
 * App Attest on iOS. The token would be sent with `POST /auth/otp/request` so the server can
 * refuse SMS bombing from scripts or modified apps.
 *
 * TODO(VERİ): Play Integrity needs the Google Cloud project number linked in Play Console;
 * App Attest needs the Apple Developer team + App ID capability. Both need the store accounts
 * (CLAUDE.md §19 Açık Sorular). The API does not accept or verify a token yet either, so the
 * app ships with [NoAppIntegrity] and nothing is sent.
 */
interface AppIntegrity {
    /** [nonce] comes from the server so a token cannot be replayed. */
    suspend fun attest(nonce: String): IntegrityResult
}

sealed interface IntegrityResult {
    data class Token(val provider: Provider, val value: String) : IntegrityResult

    /** Not configured, unsupported device or provider error. The server decides what to do (risk score). */
    data class Unavailable(val reason: Reason) : IntegrityResult

    enum class Provider { PLAY_INTEGRITY, APP_ATTEST }

    enum class Reason { NOT_CONFIGURED, UNSUPPORTED_DEVICE, PROVIDER_ERROR }
}

/** Default until the store accounts exist: never blocks a citizen from logging in. */
object NoAppIntegrity : AppIntegrity {
    override suspend fun attest(nonce: String): IntegrityResult =
        IntegrityResult.Unavailable(IntegrityResult.Reason.NOT_CONFIGURED)
}
