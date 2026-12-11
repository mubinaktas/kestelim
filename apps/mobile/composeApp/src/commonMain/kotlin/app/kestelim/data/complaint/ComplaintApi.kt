package app.kestelim.data.complaint

import app.kestelim.data.auth.AuthorizedClient
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.request.parameter
import io.ktor.client.request.setBody
import io.ktor.client.request.url
import io.ktor.client.request.forms.MultiPartFormDataContent
import io.ktor.client.request.forms.formData
import io.ktor.http.ContentType
import io.ktor.http.Headers
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpMethod
import io.ktor.http.contentType
import kotlinx.serialization.Serializable

/** Complaint endpoints (docs/API.md "Şikayet / talep", K-041). Categories are public; the rest needs login. */
class ComplaintApi(private val public: HttpClient, private val authorized: AuthorizedClient) {

    suspend fun categories(): CategoryListDto = public.get("api/v1/complaint-categories").body()

    /**
     * The same [idempotencyKey] on a retry returns the first submission (200) instead of a new one.
     * With [photos] (JPEG, at most 5) the request is multipart: form fields plus `photos` parts.
     */
    suspend fun submit(body: CreateComplaintBody, idempotencyKey: String, photos: List<ByteArray> = emptyList()): ComplaintDetailDto =
        authorized.request {
            method = HttpMethod.Post
            url("api/v1/complaints")
            header(IDEMPOTENCY_KEY, idempotencyKey)
            if (photos.isEmpty()) {
                contentType(ContentType.Application.Json)
                setBody(body)
            } else {
                setBody(MultiPartFormDataContent(complaintForm(body, photos)))
            }
        }.body()

    suspend fun mine(page: Int, pageSize: Int): ComplaintPageDto = authorized.request {
        url("api/v1/complaints/mine")
        parameter("page", page)
        parameter("pageSize", pageSize)
    }.body()

    suspend fun detail(trackingNo: String): ComplaintDetailDto = authorized.request { url("api/v1/complaints/$trackingNo") }.body()

    /** Open complaints of the same topic within ~150 m from the last 14 days, without personal data (K-043). */
    suspend fun similar(categoryId: String, lat: Double, lng: Double): SimilarListDto = authorized.request {
        url("api/v1/complaints/similar")
        parameter("categoryId", categoryId)
        parameter("lat", lat)
        parameter("lng", lng)
    }.body()

    /** "Ben de yaşıyorum"; idempotent on the server. */
    suspend fun support(id: String): SupportResultDto = authorized.request {
        method = HttpMethod.Post
        url("api/v1/complaints/$id/support")
    }.body()

    suspend fun comment(id: String, text: String): ComplaintDetailDto = post("api/v1/complaints/$id/comments", CommentBody(text))

    suspend fun rate(id: String, score: Int, note: String?): ComplaintDetailDto = post("api/v1/complaints/$id/rate", RateBody(score, note))

    suspend fun reopen(id: String, reason: String): ComplaintDetailDto = post("api/v1/complaints/$id/reopen", ReopenBody(reason))

    private suspend inline fun <reified B : Any> post(path: String, body: B): ComplaintDetailDto = authorized.request {
        method = HttpMethod.Post
        url(path)
        contentType(ContentType.Application.Json)
        setBody(body)
    }.body()

    companion object {
        const val IDEMPOTENCY_KEY = "Idempotency-Key"

        /** Flat fields as the API's CreateComplaintDto reads them from a multipart body. */
        internal fun complaintForm(body: CreateComplaintBody, photos: List<ByteArray>) = formData {
            append("kind", body.kind)
            append("categoryId", body.categoryId)
            append("title", body.title)
            append("description", body.description)
            body.neighborhoodId?.let { append("neighborhoodId", it) }
            body.lat?.let { append("lat", it.toString()) }
            body.lng?.let { append("lng", it.toString()) }
            body.addressText?.let { append("addressText", it) }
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
data class CreateComplaintBody(
    /** COMPLAINT, REQUEST, SUGGESTION */
    val kind: String,
    val categoryId: String,
    val title: String,
    val description: String,
    val neighborhoodId: String? = null,
    val lat: Double? = null,
    val lng: Double? = null,
    val addressText: String? = null,
)

@Serializable
data class CommentBody(val text: String)

@Serializable
data class RateBody(val score: Int, val note: String? = null)

@Serializable
data class ReopenBody(val reason: String)

@Serializable
data class CategoryRedirectDto(val agency: String? = null, val phone: String? = null, val note: String? = null)

@Serializable
data class CategoryDto(
    val id: String,
    val slug: String,
    val name: String,
    val description: String? = null,
    val icon: String? = null,
    val acceptsSubmissions: Boolean = true,
    /** Not the municipality's job: show who to call instead of the form (CLAUDE.md §6.4). */
    val redirect: CategoryRedirectDto? = null,
    val slaHours: Int = 0,
)

@Serializable
data class CategoryListDto(val emergencyNotice: String, val categories: List<CategoryDto> = emptyList())

@Serializable
data class CategoryRefDto(val id: String, val name: String)

@Serializable
data class SatisfactionDto(val score: Int, val note: String? = null)

@Serializable
data class ComplaintDto(
    val id: String,
    val trackingNo: String,
    val kind: String,
    val category: CategoryRefDto,
    val title: String,
    val description: String,
    val status: String,
    val unitName: String? = null,
    val neighborhoodId: String? = null,
    val lat: Double? = null,
    val lng: Double? = null,
    val addressText: String? = null,
    val expectedBy: String? = null,
    val supportCount: Int = 0,
    val satisfaction: SatisfactionDto? = null,
    val moderationNotice: String? = null,
    val createdAt: String,
    val updatedAt: String,
    val resolvedAt: String? = null,
    val closedAt: String? = null,
)

@Serializable
data class ComplaintEventDto(
    val id: String,
    val type: String,
    val createdAt: String,
    /** CITIZEN, MUNICIPALITY, SYSTEM */
    val author: String,
    val from: String? = null,
    val to: String? = null,
    val text: String? = null,
    val score: Int? = null,
)

@Serializable
data class ComplaintActionsDto(val canComment: Boolean = false, val canRate: Boolean = false, val canReopen: Boolean = false)

@Serializable
data class ComplaintDetailDto(
    val complaint: ComplaintDto,
    val timeline: List<ComplaintEventDto> = emptyList(),
    val actions: ComplaintActionsDto = ComplaintActionsDto(),
    /** Only on POST /complaints: the complaint was saved but its photos were not stored (K-068). */
    val photoUploadFailed: Boolean = false,
)

@Serializable
data class ComplaintPageDto(val items: List<ComplaintDto> = emptyList(), val total: Int, val page: Int, val pageSize: Int)

@Serializable
data class SimilarComplaintDto(
    val id: String,
    val categoryName: String,
    val status: String,
    /** Rounded to 10 m by the server. */
    val distanceMeters: Int,
    val supportCount: Int,
    val createdAt: String,
    val supportedByMe: Boolean = false,
)

@Serializable
data class SimilarListDto(val items: List<SimilarComplaintDto> = emptyList())

@Serializable
data class SupportResultDto(val supportCount: Int, val alreadySupported: Boolean)
