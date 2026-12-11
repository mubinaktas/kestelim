package app.kestelim.data.complaint

import app.kestelim.data.auth.AuthorizedClient
import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.network.AuthApi
import app.kestelim.data.network.createHttpClient
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryBlobStore
import app.kestelim.testing.InMemoryKeyValueStore
import io.ktor.client.engine.mock.toByteArray
import app.kestelim.testing.instant
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest
import kotlinx.io.IOException

/** Shape of the API's CitizenComplaintDetailDto (feat/faz3-complaints-core, complaint.dto.ts). */
internal fun detailJson(trackingNo: String = "KST-2026-000123", status: String = "RECEIVED", canRate: Boolean = false, canReopen: Boolean = false) = """
{ "complaint": { "id": "c1", "trackingNo": "$trackingNo", "kind": "COMPLAINT", "category": { "id": "cat1", "name": "[ÖRNEK] Aydınlatma" },
    "title": "[ÖRNEK] Lamba yanmıyor", "description": "[ÖRNEK] Sokak lambası yanmıyor", "status": "$status", "unitName": null,
    "neighborhoodId": null, "lat": null, "lng": null, "addressText": null, "expectedBy": "2026-12-10T07:00:00.000Z", "supportCount": 0,
    "satisfaction": null, "moderationNotice": null, "createdAt": "2026-12-08T07:00:00.000Z", "updatedAt": "2026-12-08T07:00:00.000Z",
    "resolvedAt": null, "closedAt": null },
  "timeline": [ { "id": "e1", "type": "CREATED", "createdAt": "2026-12-08T07:00:00.000Z", "author": "CITIZEN", "from": null, "to": "RECEIVED", "text": null, "score": null } ],
  "actions": { "canComment": true, "canRate": $canRate, "canReopen": $canReopen } }
"""

internal val BODY = CreateComplaintBody("COMPLAINT", "cat1", "[ÖRNEK] Lamba yanmıyor", "[ÖRNEK] Sokak lambası yanmıyor")

class NetworkComplaintRepositoryTest {
    private val jsonHeaders = headersOf(HttpHeaders.ContentType, "application/json")
    private val clock = FakeClock(instant("2026-12-08T07:00:00Z"))
    private val tokens = SecureTokenStore(InMemoryKeyValueStore())
    private val secure = InMemoryKeyValueStore()
    private val photoFiles = InMemoryBlobStore()
    private val outbox = ComplaintOutbox(secure, photoFiles)
    private val sentKeys = mutableListOf<String?>()
    private val sentBodies = mutableListOf<String>()
    private var responseJson = detailJson()
    private var mode = "ok" // ok | offline | redirected

    private val repo = run {
        val engine = MockEngine { request ->
            sentKeys += request.headers["Idempotency-Key"]
            sentBodies += (request.body.contentType?.toString() ?: "") + "\n" + request.body.toByteArray().decodeToString()
            when (mode) {
                "offline" -> throw IOException("offline")
                "redirected" -> respond(
                    """{"code":"COMPLAINT_CATEGORY_REDIRECTED","message":"x","requestId":"r1"}""",
                    HttpStatusCode.UnprocessableEntity,
                    jsonHeaders,
                )
                else -> respond(responseJson, HttpStatusCode.Created, jsonHeaders)
            }
        }
        val http = createHttpClient(engine, "https://api.test/")
        NetworkComplaintRepository(ComplaintApi(http, AuthorizedClient(http, AuthApi(http), tokens)), outbox, JsonCache(InMemoryKeyValueStore(), clock), clock)
    }

    @Test
    fun networkFailureQueuesAndTheRetryUsesTheSameKey() = runTest {
        tokens.save(StoredTokens("a", "r"))
        mode = "offline"

        assertEquals(SubmitOutcome.Queued, repo.submit(BODY, "key-1"))
        assertEquals(listOf("key-1"), repo.pending().map { it.key })

        mode = "ok"
        val flushed = repo.flushPending()

        assertEquals("KST-2026-000123", flushed.sent.single().complaint.trackingNo)
        assertEquals(0, flushed.stillPending)
        assertEquals(listOf<String?>("key-1", "key-1"), sentKeys, "same submission for the server")
        assertTrue(repo.pending().isEmpty())
    }

    @Test
    fun refusalIsKeptVisibleAndNotRetried() = runTest {
        tokens.save(StoredTokens("a", "r"))
        mode = "offline"
        repo.submit(BODY, "key-1")

        mode = "redirected"
        repo.flushPending()
        repo.flushPending()

        val item = repo.pending().single()
        assertEquals("COMPLAINT_CATEGORY_REDIRECTED", item.rejectedCode)
        assertEquals(2, sentKeys.size, "rejected items wait for the user")
    }

    @Test
    fun withoutLoginNothingIsSentAndNothingIsLost() = runTest {
        outbox.add(PendingComplaint("key-1", BODY, 0))

        val result = repo.flushPending()

        assertTrue(sentKeys.isEmpty())
        assertEquals(1, result.stillPending)
        assertNull(repo.pending().single().rejectedCode)
    }

    @Test
    fun directRefusalIsNotQueued() = runTest {
        tokens.save(StoredTokens("a", "r"))
        mode = "redirected"

        val outcome = repo.submit(BODY, "key-1")

        assertEquals("COMPLAINT_CATEGORY_REDIRECTED", assertIs<SubmitOutcome.Rejected>(outcome).error.code)
        assertTrue(repo.pending().isEmpty())
    }

    @Test
    fun outboxIsBoundedAndClearable() {
        repeat(ComplaintOutbox.MAX_ITEMS) { assertTrue(outbox.add(PendingComplaint("k$it", BODY, 0))) }
        assertEquals(false, outbox.add(PendingComplaint("extra", BODY, 0)))

        outbox.clear()

        assertTrue(outbox.all().isEmpty())
        assertNull(secure.getString("complaint_outbox"))
    }

    @Test
    fun photosGoAsMultipartWithTheFormFields() = runTest {
        tokens.save(StoredTokens("a", "r"))
        val body = BODY.copy(lat = 40.19, lng = 29.21, addressText = "[ÖRNEK] Okul önü")

        val outcome = repo.submit(body, "key-1", listOf(PHOTO_A, PHOTO_B))

        assertIs<SubmitOutcome.Sent>(outcome)
        val sent = sentBodies.single()
        assertTrue(sent.startsWith("multipart/form-data"), sent.lineSequence().first())
        assertEquals(2, Regex("name=\"?photos\"?").findAll(sent).count())
        assertEquals(2, Regex("image/jpeg").findAll(sent).count())
        for (field in listOf("kind", "categoryId", "title", "description", "lat", "lng", "addressText")) {
            assertTrue(Regex("name=\"?$field\"?").containsMatchIn(sent), "field $field")
        }
        assertTrue("40.19" in sent && "[ÖRNEK] Okul önü" in sent)
        assertTrue(Regex("name=\"?neighborhoodId").find(sent) == null, "null fields are left out")
    }

    @Test
    fun withoutPhotosTheBodyStaysJson() = runTest {
        tokens.save(StoredTokens("a", "r"))
        repo.submit(BODY, "key-1")
        assertTrue(sentBodies.single().startsWith("application/json"))
    }

    @Test
    fun queuedPhotosAreKeptOnTheDeviceAndSentWithTheSameKey() = runTest {
        tokens.save(StoredTokens("a", "r"))
        mode = "offline"

        assertEquals(SubmitOutcome.Queued, repo.submit(BODY, "key-1", listOf(PHOTO_A, PHOTO_B)))
        assertEquals(2, photoFiles.files.size)
        assertEquals(listOf("key-1-0.jpg", "key-1-1.jpg"), repo.pending().single().photos)
        assertTrue(secure.getString("complaint_outbox")!!.length < 2_000, "photo bytes are not in the secure store")

        mode = "ok"
        sentBodies.clear()
        val flushed = repo.flushPending()

        assertEquals(1, flushed.sent.size)
        assertEquals(listOf<String?>("key-1", "key-1"), sentKeys)
        assertEquals(2, Regex("name=\"?photos\"?").findAll(sentBodies.single()).count())
        assertTrue(photoFiles.files.isEmpty(), "sent photos are deleted from the phone")
    }

    @Test
    fun aMissingPhotoFileDoesNotBlockTheComplaint() = runTest {
        tokens.save(StoredTokens("a", "r"))
        mode = "offline"
        repo.submit(BODY, "key-1", listOf(PHOTO_A, PHOTO_B))
        photoFiles.delete("key-1-0.jpg")

        mode = "ok"
        sentBodies.clear()
        assertEquals(1, repo.flushPending().sent.size)
        assertEquals(1, Regex("name=\"?photos\"?").findAll(sentBodies.single()).count())
    }

    @Test
    fun discardingAQueuedComplaintDeletesItsPhotos() = runTest {
        tokens.save(StoredTokens("a", "r"))
        mode = "offline"
        repo.submit(BODY, "key-1", listOf(PHOTO_A))
        repo.submit(BODY, "key-2", listOf(PHOTO_B))

        repo.discardPending("key-1")

        assertEquals(listOf("key-2-0.jpg"), photoFiles.files.keys.toList())
    }

    @Test
    fun whenPhotosCannotBeSavedNothingIsHalfQueued() = runTest {
        tokens.save(StoredTokens("a", "r"))
        mode = "offline"
        photoFiles.failWrites = true

        assertEquals(SubmitOutcome.OutboxFull, repo.submit(BODY, "key-1", listOf(PHOTO_A)))
        assertTrue(repo.pending().isEmpty())
        assertTrue(photoFiles.files.isEmpty())
    }

    @Test
    fun serverSideFailedPhotoUploadIsReported() = runTest {
        tokens.save(StoredTokens("a", "r"))
        responseJson = detailJson().trimEnd().removeSuffix("}") + ", \"photoUploadFailed\": true }"

        val outcome = assertIs<SubmitOutcome.Sent>(repo.submit(BODY, "key-1", listOf(PHOTO_A)))
        assertTrue(outcome.detail.photoUploadFailed)
    }

    private companion object {
        val PHOTO_A = byteArrayOf(0xFF.toByte(), 0xD8.toByte(), 0xFF.toByte(), 0xD9.toByte())
        val PHOTO_B = byteArrayOf(0xFF.toByte(), 0xD8.toByte(), 0xFF.toByte(), 0xDB.toByte(), 0xFF.toByte(), 0xD9.toByte())
    }
}

class ComplaintSimilarApiTest {
    @Test
    fun similarSendsCategoryAndCoordinatesAndSupportPosts() = runTest {
        val requests = mutableListOf<io.ktor.client.request.HttpRequestData>()
        val tokens = SecureTokenStore(InMemoryKeyValueStore()).apply { save(StoredTokens("a", "r")) }
        val engine = MockEngine { request ->
            requests += request
            val body = if (request.url.encodedPath.endsWith("/support")) {
                """{"supportCount":5,"alreadySupported":true}"""
            } else {
                """{"items":[{"id":"s1","categoryName":"[ÖRNEK] Aydınlatma","status":"RECEIVED","distanceMeters":120,"supportCount":4,"createdAt":"2026-12-07T07:00:00.000Z","supportedByMe":false}]}"""
            }
            respond(body, HttpStatusCode.OK, headersOf(HttpHeaders.ContentType, "application/json"))
        }
        val http = createHttpClient(engine, "https://api.test/")
        val clock = FakeClock(instant("2026-12-08T07:00:00Z"))
        val repo = NetworkComplaintRepository(
            ComplaintApi(http, AuthorizedClient(http, AuthApi(http), tokens)),
            ComplaintOutbox(InMemoryKeyValueStore(), InMemoryBlobStore()),
            JsonCache(InMemoryKeyValueStore(), clock),
            clock,
        )

        val similar = assertIs<app.kestelim.data.remote.ApiResult.Success<List<SimilarComplaintDto>>>(repo.similar("cat1", 40.2, 29.2))
        val support = assertIs<app.kestelim.data.remote.ApiResult.Success<SupportResultDto>>(repo.support("s1"))

        assertEquals(120, similar.value.single().distanceMeters)
        assertEquals("/api/v1/complaints/similar", requests[0].url.encodedPath)
        assertEquals("cat1", requests[0].url.parameters["categoryId"])
        assertEquals("40.2", requests[0].url.parameters["lat"])
        assertEquals(io.ktor.http.HttpMethod.Post, requests[1].method)
        assertEquals("/api/v1/complaints/s1/support", requests[1].url.encodedPath)
        assertTrue(support.value.alreadySupported)
    }
}
