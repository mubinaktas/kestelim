package app.kestelim.data.profile

import app.kestelim.data.auth.AuthorizedClient
import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
import app.kestelim.data.network.AuthApi
import app.kestelim.data.network.createHttpClient
import app.kestelim.data.remote.ApiResult
import app.kestelim.testing.InMemoryKeyValueStore
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest
import kotlinx.datetime.LocalDate
import kotlinx.serialization.json.Json

class PersonalDataExportTest {
    private val raw = """{"format":"kestelim-personal-data/v1","account":{"fullName":"[ÖRNEK] Ayşe Yılmaz","phone":"+905550000000"},"appointments":[]}"""

    @Test
    fun prettyPrintingKeepsTheContent() {
        val pretty = PersonalDataExport.prettyJson(raw)

        assertTrue(pretty.lines().size > 3, "readable in a text viewer")
        assertTrue("[ÖRNEK] Ayşe Yılmaz" in pretty, "Turkish letters are kept as they are")
        assertEquals(Json.parseToJsonElement(raw), Json.parseToJsonElement(pretty))
    }

    @Test
    fun fileNameCarriesTheDate() {
        assertEquals("kestelim-verilerim-2026-12-08.json", PersonalDataExport.fileName(LocalDate(2026, 12, 8)))
    }

    @Test
    fun repositoryFetchesTheExportWithTheSession() = runTest {
        val paths = mutableListOf<String>()
        val tokens = SecureTokenStore(InMemoryKeyValueStore()).apply { save(StoredTokens("a", "r")) }
        val http = createHttpClient(
            MockEngine { request ->
                paths += request.url.encodedPath + " " + request.headers[HttpHeaders.Authorization]
                respond(raw, HttpStatusCode.OK, headersOf(HttpHeaders.ContentType, "application/json"))
            },
            "https://api.test/",
        )
        val repo = NetworkProfileRepository(ProfileApi(AuthorizedClient(http, AuthApi(http), tokens)), tokens)

        val result = assertIs<ApiResult.Success<String>>(repo.exportData())

        assertEquals(listOf("/api/v1/me/export Bearer a"), paths)
        assertTrue(result.value.contains("\n"))
    }
}
