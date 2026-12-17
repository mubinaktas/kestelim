package app.kestelim.data.lostfound

import app.kestelim.data.auth.AuthorizedClient
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.forms.MultiPartFormDataContent
import io.ktor.client.request.forms.formData
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.request.parameter
import io.ktor.client.request.setBody
import io.ktor.client.request.url
import io.ktor.http.ContentType
import io.ktor.http.Headers
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpMethod
import io.ktor.http.contentType
import kotlinx.serialization.Serializable

/**
 * Kayıp / bulunan ilanları (CLAUDE.md §6.7, API K-088 on `feat/faz4-lost-found`). Reading is public and
 * never shows a phone number; the owner's number, posting and closing need a citizen session.
 */
class LostFoundApi(private val public: HttpClient, private val authorized: AuthorizedClient) {
    suspend fun list(kind: String?, page: Int, limit: Int): LostFoundListDto = public.get("api/v1/lost-found") {
        kind?.let { parameter("kind", it) }
        parameter("page", page)
        parameter("limit", limit)
    }.body()

    suspend fun detail(id: String): LostFoundDetailDto = public.get("api/v1/lost-found/$id").body()

    suspend fun contact(id: String): LostFoundContactDto = authorized.request { url("api/v1/lost-found/$id/contact") }.body()

    /** Same [idempotencyKey] on a retry returns the first post. With [photos] (JPEG, ≤ 3) the body is multipart. */
    suspend fun create(body: CreateLostFoundBody, idempotencyKey: String, photos: List<ByteArray>): MyLostFoundDto =
        authorized.request {
            method = HttpMethod.Post
            url("api/v1/lost-found")
            header(IDEMPOTENCY_KEY, idempotencyKey)
            if (photos.isEmpty()) {
                contentType(ContentType.Application.Json)
                setBody(body)
            } else {
                setBody(MultiPartFormDataContent(form(body, photos)))
            }
        }.body()

    suspend fun mine(): List<MyLostFoundDto> = authorized.request { url("api/v1/me/lost-found") }.body()

    suspend fun close(id: String, reason: String): MyLostFoundDto = authorized.request {
        method = HttpMethod.Post
        url("api/v1/lost-found/$id/close")
        contentType(ContentType.Application.Json)
        setBody(CloseLostFoundBody(reason))
    }.body()

    companion object {
        const val IDEMPOTENCY_KEY = "Idempotency-Key"

        internal fun form(body: CreateLostFoundBody, photos: List<ByteArray>) = formData {
            append("kind", body.kind)
            append("category", body.category)
            append("title", body.title)
            append("description", body.description)
            append("eventDate", body.eventDate)
            body.neighborhoodId?.let { append("neighborhoodId", it) }
            body.placeText?.let { append("placeText", it) }
            body.contactPhone?.let { append("contactPhone", it) }
            photos.forEachIndexed { i, bytes ->
                append(
                    "photos",
                    bytes,
                    Headers.build {
                        append(HttpHeaders.ContentType, "image/jpeg")
                        append(HttpHeaders.ContentDisposition, "filename=\"photo-${i + 1}.jpg\"")
                    },
                )
            }
        }
    }
}

@Serializable
data class LostFoundPhotoDto(
    val id: String,
    val mime: String,
    val width: Int? = null,
    val height: Int? = null,
    /** Short-lived link. */
    val url: String? = null,
    val thumbUrl: String? = null,
)

@Serializable
data class LostFoundSummaryDto(
    val id: String,
    /** LOST or FOUND */
    val kind: String,
    val category: String,
    val title: String,
    val placeText: String? = null,
    val neighborhoodId: String? = null,
    val neighborhoodName: String? = null,
    val eventDate: String,
    val publishedAt: String? = null,
    val hasContact: Boolean = false,
    val cover: LostFoundPhotoDto? = null,
)

@Serializable
data class LostFoundListDto(val items: List<LostFoundSummaryDto>, val total: Int, val page: Int, val limit: Int)

@Serializable
data class LostFoundDetailDto(
    val id: String,
    val kind: String,
    val category: String,
    val title: String,
    val placeText: String? = null,
    val neighborhoodId: String? = null,
    val neighborhoodName: String? = null,
    val eventDate: String,
    val publishedAt: String? = null,
    val hasContact: Boolean = false,
    val description: String,
    /** PENDING_REVIEW, PUBLISHED, REJECTED, CLOSED */
    val status: String,
    /** RESOLVED, WITHDRAWN, EXPIRED, REMOVED */
    val closeReason: String? = null,
    val photos: List<LostFoundPhotoDto> = emptyList(),
)

@Serializable
data class MyLostFoundDto(
    val id: String,
    val kind: String,
    val category: String,
    val title: String,
    val placeText: String? = null,
    val neighborhoodName: String? = null,
    val eventDate: String,
    val description: String,
    val status: String,
    val closeReason: String? = null,
    val contactPhone: String? = null,
    val moderationReasons: List<String> = emptyList(),
    val rejectionReason: String? = null,
    val expiresAt: String,
    val createdAt: String,
)

@Serializable
data class LostFoundContactDto(val phone: String)

@Serializable
data class CreateLostFoundBody(
    val kind: String,
    val category: String,
    val title: String,
    val description: String,
    val eventDate: String,
    val neighborhoodId: String? = null,
    val placeText: String? = null,
    val contactPhone: String? = null,
)

@Serializable
data class CloseLostFoundBody(val reason: String)
