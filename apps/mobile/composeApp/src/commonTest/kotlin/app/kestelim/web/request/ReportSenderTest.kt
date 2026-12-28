package app.kestelim.web.request

import app.kestelim.data.cache.JsonCache
import app.kestelim.data.network.createHttpClient
import app.kestelim.data.remote.ApiResult
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import app.kestelim.web.source.SentReports
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.client.engine.mock.toByteArray
import io.ktor.client.request.HttpRequestData
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest
import kotlinx.datetime.LocalDate

/** The API's answer (CreatedComplaintDto) with an invented report. */
internal fun guestAnswer(status: String = "RECEIVED", answer: String? = null) = """
{ "complaint": { "id": "c1", "trackingNo": "KST-2026-000012", "kind": "COMPLAINT", "category": { "id": "k1", "name": "Yol ve kaldırım" },
    "title": "[ÖRNEK] Taş kırık.", "description": "[ÖRNEK] Taş kırık.", "status": "$status", "unitName": null, "neighborhoodId": null, "lat": 40.2, "lng": 29.21,
    "addressText": null, "expectedBy": null, "supportCount": 0, "satisfaction": null, "moderationNotice": null, "createdAt": "2026-12-28T09:00:00.000Z",
    "updatedAt": "2026-12-28T09:00:00.000Z", "resolvedAt": null, "closedAt": null, "hasUpdate": false },
  "timeline": [ { "id": "e1", "type": "CREATED", "createdAt": "2026-12-28T09:00:00.000Z", "author": "CITIZEN", "from": null, "to": "RECEIVED", "text": null, "score": null }
    ${answer?.let { """, { "id": "e2", "type": "COMMENT", "createdAt": "2026-12-28T10:00:00.000Z", "author": "MUNICIPALITY", "from": null, "to": null, "text": "$it", "score": null }""" }.orEmpty()} ],
  "photos": [], "actions": { "canComment": false, "canRate": false, "canReopen": false }, "photoUploadFailed": false }
"""

class ReportSenderTest {
    private val report = Report("Yol ve kaldırım", "Kale", "Okulun önü", "[ÖRNEK] Taş kırık, düşen oluyor.", "[ÖRNEK] Vatandaş", "0555 000 00 00", "40.2,29.21")
    private val json = headersOf(HttpHeaders.ContentType, "application/json")

    private fun sender(answer: suspend io.ktor.client.engine.mock.MockRequestHandleScope.(HttpRequestData) -> io.ktor.client.request.HttpResponseData) =
        ReportSender(createHttpClient(MockEngine(answer), "https://api.example.test/"))

    @Test
    fun aBuildWithoutAServerHasNoSender() {
        val none = { error("not needed") }
        assertNull(ReportSender.forServer("https://api.kestelim.invalid/", none))
        assertNull(ReportSender.forServer("", none))
        val http = createHttpClient(MockEngine { respond("") }, "http://10.0.2.2:3000/")
        assertNotNull(ReportSender.forServer("http://10.0.2.2:3000/") { http })
    }

    @Test
    fun everythingInTheFormGoesOut() = runTest {
        var sent = ""
        var asked: HttpRequestData? = null
        val film = ByteArray(16).also { "ftypqt  ".encodeToByteArray().copyInto(it, 4) }
        val answer = sender { r -> asked = r; sent = r.body.toByteArray().decodeToString(); respond(guestAnswer(), HttpStatusCode.Created, json) }
            .send(report, "anahtar", listOf(Attachment(byteArrayOf(1, 2, 3), false), Attachment(film, true)))
        assertEquals("KST-2026-000012", assertIs<ApiResult.Success<ReportStanding>>(answer).value.trackingNo)
        assertEquals("https://api.example.test/api/v1/complaints/guest", asked!!.url.toString())
        assertEquals("anahtar", asked!!.headers[ReportSender.KEY])
        assertNull(asked!!.headers[HttpHeaders.Authorization])
        for (part in listOf("Yol ve kaldırım", "Kale", "Okulun önü", "düşen oluyor", "Vatandaş", "0555 000 00 00", "40.2", "29.21", "dosya-1.jpg", "dosya-2.mov", "image/jpeg", "video/quicktime")) assertTrue(part in sent, part)
    }

    @Test
    fun whatIsEmptyIsNotSentAndARefusalIsNamed() = runTest {
        var sent = ""
        val answer = sender { r -> sent = r.body.toByteArray().decodeToString(); respond("""{"code":"COMPLAINT_RATE_LIMITED","message":"x","requestId":"r"}""", HttpStatusCode.TooManyRequests, json) }
            .send(report.copy(where = " ", phone = "", spot = ""), "a", emptyList())
        assertEquals("COMPLAINT_RATE_LIMITED", assertIs<ApiResult.Failure>(answer).error.code)
        for (name in listOf("addressText", "phone", "lat", "files")) assertFalse("name=$name" in sent || "name=\"$name\"" in sent, name)
    }

    @Test
    fun theListFollowsTheReportWithoutNameAndNumber() = runTest {
        val store = InMemoryKeyValueStore()
        val cache = JsonCache(store, FakeClock(instant("2026-12-28T09:00:00Z")))
        val reports = SentReports(cache)
        val day = LocalDate(2026, 12, 28)
        reports.add(report, day)
        reports.add(report, day, "anahtar", ReportStanding("KST-2026-000012", "RECEIVED"))
        val direct = reports.items.value.first()
        assertTrue(direct.direct && !direct.done)
        assertFalse(reports.items.value.last().direct)

        val now = assertIs<ApiResult.Success<ReportStanding>>(sender { respond(guestAnswer("RESOLVED", "[ÖRNEK] Taş değiştirildi."), headers = json) }.standing(direct.key)).value
        reports.hear(direct.id, now)
        val kept = SentReports(cache).items.value.first() // read again from the phone's store
        assertEquals(listOf("[ÖRNEK] Taş değiştirildi."), kept.answers)
        assertTrue(kept.done)
        assertFalse(kept.toString().contains("Vatandaş") || kept.toString().contains("0555"))
    }
}
