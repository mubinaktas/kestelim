package app.kestelim.web.request

import app.kestelim.data.complaint.ComplaintDetailDto
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.remote.apiCall
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.plugins.onUpload
import io.ktor.client.plugins.timeout
import io.ktor.client.request.forms.MultiPartFormDataContent
import io.ktor.client.request.forms.formData
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.http.Headers
import io.ktor.http.HttpHeaders

/** A photo (JPEG) or a film (MP4 or MOV), read for sending. */
class Attachment(val bytes: ByteArray, val isVideo: Boolean) {
    /** QuickTime says so in its first box. */
    private val quickTime get() = isVideo && bytes.size > 12 && bytes.copyOfRange(8, 12).decodeToString() == "qt  "
    val type get() = if (!isVideo) "image/jpeg" else if (quickTime) "video/quicktime" else "video/mp4"
    val extension get() = if (!isVideo) "jpg" else if (quickTime) "mov" else "mp4"
}

/** What the municipality's inbox says about a report: its number, where it stands and what was answered. */
data class ReportStanding(val trackingNo: String, val status: String, val answers: List<String> = emptyList(), val filesMissing: Boolean = false)

/**
 * Sends a report straight into the municipality's panel, without an account (K-279). [send] may be repeated with the same key:
 * the server keeps one report for one key. The key is also what opens the report's standing, so it never leaves this phone otherwise.
 */
class ReportSender(private val http: HttpClient) {
    suspend fun send(report: Report, key: String, files: List<Attachment>, onProgress: (Float) -> Unit = {}): ApiResult<ReportStanding> = apiCall {
        http.post(PATH) {
            header(KEY, key)
            // Films over a slow connection: long in all, but never long without a sign of life.
            timeout { requestTimeoutMillis = 5 * 60_000L; socketTimeoutMillis = 60_000L }
            onUpload { sent, total -> if (total != null && total > 0) onProgress((sent.toFloat() / total).coerceIn(0f, 1f)) }
            setBody(MultiPartFormDataContent(form(report, files)))
        }.body<ComplaintDetailDto>().standing()
    }

    suspend fun standing(key: String): ApiResult<ReportStanding> = apiCall { http.get(PATH) { header(KEY, key) }.body<ComplaintDetailDto>().standing() }

    private fun ComplaintDetailDto.standing() = ReportStanding(
        complaint.trackingNo, complaint.status,
        timeline.filter { it.author == "MUNICIPALITY" }.mapNotNull { it.text?.trim()?.ifEmpty { null } },
        filesMissing = photoUploadFailed,
    )

    companion object {
        private const val PATH = "api/v1/complaints/guest"
        const val KEY = "X-Report-Key"

        /** False when no address of a server was given to this build: ".invalid" is reserved for that. */
        fun hasServer(baseUrl: String) = baseUrl.isNotBlank() && !baseUrl.substringAfter("://").substringBefore('/').substringBefore(':').endsWith(".invalid")

        /** Null without a server: the form then writes by e-mail and WhatsApp only. */
        fun forServer(baseUrl: String, http: () -> HttpClient): ReportSender? = if (hasServer(baseUrl)) ReportSender(http()) else null

        internal fun form(report: Report, files: List<Attachment>) = formData {
            append("topic", report.topic)
            append("neighborhood", report.neighbourhood.trim())
            if (report.where.isNotBlank()) append("addressText", report.where.trim())
            append("text", report.text.trim())
            append("name", report.name.trim())
            if (report.phone.isNotBlank()) append("phone", report.phone.filter { it.isDigit() || it in "+() -" }.trim())
            report.spot.split(',').takeIf { it.size == 2 }?.let { (lat, lng) -> append("lat", lat); append("lng", lng) }
            files.forEachIndexed { i, f ->
                append("files", f.bytes, Headers.build {
                    append(HttpHeaders.ContentType, f.type)
                    append(HttpHeaders.ContentDisposition, "filename=\"dosya-${i + 1}.${f.extension}\"")
                })
            }
        }
    }
}
