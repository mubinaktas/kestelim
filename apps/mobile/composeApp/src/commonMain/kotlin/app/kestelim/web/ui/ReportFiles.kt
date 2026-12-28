package app.kestelim.web.ui

import androidx.compose.runtime.Composable

/** A photo or video chosen for a report. It lies in the app's temporary folder until it is removed or the report is left. */
class ReportFile(val path: String, val isVideo: Boolean, val bytes: Long)

sealed interface PickedFiles {
    /** [failed] could not be read. */
    class Some(val files: List<ReportFile>, val failed: Int = 0) : PickedFiles
    data object None : PickedFiles
    data object Denied : PickedFiles
    data object Unavailable : PickedFiles
}

enum class SendResult {
    /** The phone's mail app is open with everything in it; the user presses send there. */
    MAIL_OPEN,

    /** No mail account on the phone: the share sheet is open instead, and the address must be typed. */
    SHARE_OPEN,

    /** Mail is open but this device cannot put files into it. */
    MAIL_WITHOUT_FILES,
    FAILED,

    /** Nothing could be opened from here: the finished message is shown on the page, to be opened in web mail or copied. */
    WRITTEN,
}

/**
 * Camera, gallery and the phone's own mail app (K-247). By mail the app sends nothing itself: the message leaves from the user's
 * own mail account, after they press send there. Straight to the municipality it goes through ReportSender (K-279). Photos lose their location and device data on the way in.
 */
interface ReportFiles {
    val canAttach: Boolean

    /** Whether the chosen files are put into the message by themselves; a browser cannot always do that. */
    val attachesToMail: Boolean get() = canAttach
    suspend fun pick(max: Int): PickedFiles
    suspend fun photo(): PickedFiles
    suspend fun video(): PickedFiles
    fun delete(files: List<ReportFile>)

    /** The file's content, for sending it from here; null when it is gone. */
    suspend fun read(file: ReportFile): ByteArray?
    suspend fun mail(to: String, subject: String, body: String, files: List<ReportFile>): SendResult
}

@Composable
internal expect fun rememberReportFiles(): ReportFiles

/** Where neither a camera nor files are at hand: the tests. */
internal class NoReportFiles(private val open: (String) -> Boolean) : ReportFiles {
    override val canAttach = false
    override suspend fun pick(max: Int): PickedFiles = PickedFiles.Unavailable
    override suspend fun photo(): PickedFiles = PickedFiles.Unavailable
    override suspend fun video(): PickedFiles = PickedFiles.Unavailable
    override fun delete(files: List<ReportFile>) = Unit
    override suspend fun read(file: ReportFile): ByteArray? = null
    override suspend fun mail(to: String, subject: String, body: String, files: List<ReportFile>): SendResult =
        if (open(mailLink(to, subject, body))) SendResult.MAIL_WITHOUT_FILES else SendResult.FAILED
}

/** The finished message in Gmail on the web, for those without a mail app. */
internal fun webMailLink(to: String, subject: String, body: String): String =
    "https://mail.google.com/mail/?view=cm&fs=1&to=${app.kestelim.core.ExternalLinks.percentEncode(to)}&su=${app.kestelim.core.ExternalLinks.percentEncode(subject)}&body=${app.kestelim.core.ExternalLinks.percentEncode(body)}"

internal fun mailLink(to: String, subject: String, body: String): String =
    "mailto:$to?subject=${app.kestelim.core.ExternalLinks.percentEncode(subject)}&body=${app.kestelim.core.ExternalLinks.percentEncode(body.replace("\n", "\r\n"))}"
