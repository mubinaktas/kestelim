package app.kestelim.data.auth

import app.kestelim.core.PlatformInfo
import app.kestelim.data.complaint.BODY
import app.kestelim.data.complaint.ComplaintOutbox
import app.kestelim.data.complaint.PendingComplaint
import app.kestelim.data.network.AuthApi
import app.kestelim.data.network.createHttpClient
import app.kestelim.testing.InMemoryBlobStore
import app.kestelim.testing.InMemoryKeyValueStore
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpStatusCode
import kotlin.test.Test
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest

class LogoutClearsLocalDataTest {
    @Test
    fun logoutEmptiesTheComplaintOutbox() = runTest {
        val tokens = SecureTokenStore(InMemoryKeyValueStore()).apply { save(StoredTokens("a", "r")) }
        val photos = InMemoryBlobStore()
        val outbox = ComplaintOutbox(InMemoryKeyValueStore(), photos).apply { add(PendingComplaint("k", BODY, 0), listOf(byteArrayOf(1))) }
        val repo = NetworkAuthRepository(
            api = AuthApi(createHttpClient(MockEngine { respond("", HttpStatusCode.NoContent) }, "https://api.test/")),
            tokenStore = tokens,
            installationId = { "install" },
            platform = PlatformInfo("ANDROID", null, null),
            onLogout = outbox::clear,
        )

        repo.logout()

        assertTrue(outbox.all().isEmpty(), "another person logging in must not send this draft")
        assertTrue(photos.files.isEmpty(), "queued photos go with it")
    }
}
