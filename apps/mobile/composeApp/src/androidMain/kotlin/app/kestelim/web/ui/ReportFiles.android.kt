package app.kestelim.web.ui

import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.MediaStore
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext
import androidx.core.content.FileProvider
import app.kestelim.core.photo.AndroidPhotoEncoder
import app.kestelim.web.request.Report
import java.io.File
import java.util.UUID
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** Lives in the process: the camera may turn the phone and re-create the Activity meanwhile. */
private object Waiting {
    var gallery: CompletableDeferred<List<Uri>>? = null
    var camera: CompletableDeferred<Boolean>? = null
}

/** The camera app, asked for a short film small enough to mail. */
private class ShortVideo : ActivityResultContracts.CaptureVideo() {
    override fun createIntent(context: Context, input: Uri): Intent = super.createIntent(context, input)
        .putExtra(MediaStore.EXTRA_DURATION_LIMIT, Report.VIDEO_SECONDS)
        .putExtra(MediaStore.EXTRA_SIZE_LIMIT, Report.MAX_BYTES)
}

@Composable
internal actual fun rememberReportFiles(): ReportFiles {
    val context = LocalContext.current
    val one = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { Waiting.gallery?.complete(listOfNotNull(it)); Waiting.gallery = null }
    val many = rememberLauncherForActivityResult(ActivityResultContracts.PickMultipleVisualMedia(Report.MAX_FILES)) { Waiting.gallery?.complete(it); Waiting.gallery = null }
    val photo = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { Waiting.camera?.complete(it); Waiting.camera = null }
    val video = rememberLauncherForActivityResult(remember { ShortVideo() }) { Waiting.camera?.complete(it); Waiting.camera = null }
    return remember(context, one, many, photo, video) {
        AndroidReportFiles(
            context,
            gallery = { max ->
                val request = PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageAndVideo)
                if (max <= 1) one.launch(request) else many.launch(request)
            },
            takePhoto = { photo.launch(it) }, takeVideo = { video.launch(it) },
        )
    }
}

/** Copies of photos and films that went out with a message (K-277): the mail app may still read them for a while, a day later they go. */
fun clearOldReportFiles(cacheDir: File, now: Long = System.currentTimeMillis()) {
    File(cacheDir, "report").listFiles()?.filter { now - it.lastModified() > 24 * 60 * 60 * 1000L }?.forEach { it.delete() }
}

/** Needs no permission: the system's photo picker, the camera app and a FileProvider of our own cache folder. */
private class AndroidReportFiles(
    private val context: Context, private val gallery: (Int) -> Unit, private val takePhoto: (Uri) -> Unit, private val takeVideo: (Uri) -> Unit,
) : ReportFiles {
    override val canAttach = true
    private val resolver = context.applicationContext.contentResolver
    private val folder get() = File(context.cacheDir, "report").apply { mkdirs() }

    private fun uri(file: File): Uri = FileProvider.getUriForFile(context, "${context.packageName}.photos", file)
    private fun new(extension: String) = File(folder, "kestel-${UUID.randomUUID().toString().take(8)}.$extension")

    override suspend fun pick(max: Int): PickedFiles {
        val answer = CompletableDeferred<List<Uri>>()
        Waiting.gallery = answer
        try {
            gallery(max)
        } catch (e: ActivityNotFoundException) {
            Waiting.gallery = null
            return PickedFiles.Unavailable
        }
        val uris = answer.await()
        if (uris.isEmpty()) return PickedFiles.None
        return withContext(Dispatchers.IO) {
            val files = uris.map { if (resolver.getType(it)?.startsWith("video/") == true) copyVideo(it) else encode(it) }
            PickedFiles.Some(files.filterNotNull(), failed = files.count { it == null })
        }
    }

    private fun encode(source: Uri): ReportFile? = AndroidPhotoEncoder.encode(resolver, source)?.let { jpeg ->
        val file = new("jpg").apply { writeBytes(jpeg) }
        ReportFile(file.path, false, file.length())
    }

    /** Stops as soon as the film is too long to mail, so that a large one never fills the phone. */
    private fun copyVideo(source: Uri): ReportFile? {
        val file = new("mp4")
        return try {
            var size = 0L
            resolver.openInputStream(source)?.use { input ->
                file.outputStream().use { out ->
                    val buffer = ByteArray(64 * 1024)
                    while (size <= Report.MAX_BYTES) {
                        val n = input.read(buffer)
                        if (n < 0) break
                        out.write(buffer, 0, n)
                        size += n
                    }
                }
            } ?: return null
            ReportFile(file.path, true, size)
        } catch (e: Exception) {
            file.delete()
            null
        }
    }

    override suspend fun photo(): PickedFiles {
        val shot = new("jpg")
        return camera(shot, takePhoto) {
            // The camera's own file holds the place it was taken at: only the cleaned copy is kept.
            encode(Uri.fromFile(shot)).also { shot.delete() }
        }
    }

    override suspend fun video(): PickedFiles {
        val film = new("mp4")
        return camera(film, takeVideo) { ReportFile(film.path, true, film.length()) }
    }

    private suspend fun camera(file: File, open: (Uri) -> Unit, read: () -> ReportFile?): PickedFiles {
        if (!context.packageManager.hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY)) return PickedFiles.Unavailable
        val answer = CompletableDeferred<Boolean>()
        Waiting.camera = answer
        try {
            open(uri(file))
        } catch (e: ActivityNotFoundException) {
            Waiting.camera = null
            return PickedFiles.Unavailable
        } catch (e: SecurityException) {
            Waiting.camera = null
            return PickedFiles.Denied
        }
        answer.await()
        return withContext(Dispatchers.IO) {
            // Some camera apps answer "no" for a film they did save.
            if (file.length() == 0L) { file.delete(); return@withContext PickedFiles.None }
            read()?.let { PickedFiles.Some(listOf(it)) } ?: PickedFiles.Some(emptyList(), failed = 1)
        }
    }

    override fun delete(files: List<ReportFile>) = files.forEach { File(it.path).delete() }

    override suspend fun read(file: ReportFile): ByteArray? = withContext(Dispatchers.IO) { runCatching { File(file.path).readBytes() }.getOrNull() }

    override suspend fun mail(to: String, subject: String, body: String, files: List<ReportFile>): SendResult {
        val uris = ArrayList(files.map { uri(File(it.path)) })
        val send = Intent(if (uris.size > 1) Intent.ACTION_SEND_MULTIPLE else Intent.ACTION_SEND)
            .setType(if (files.isEmpty()) "text/plain" else if (files.all { it.isVideo }) "video/*" else if (files.none { it.isVideo }) "image/*" else "*/*")
            .putExtra(Intent.EXTRA_EMAIL, arrayOf(to))
            .putExtra(Intent.EXTRA_SUBJECT, subject)
            .putExtra(Intent.EXTRA_TEXT, body)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        if (uris.size == 1) send.putExtra(Intent.EXTRA_STREAM, uris.single())
        if (uris.size > 1) send.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris)
        if (uris.isNotEmpty()) send.clipData = ClipData.newRawUri(null, uris.first()).apply { uris.drop(1).forEach { addItem(ClipData.Item(it)) } }
        // The selector leaves only mail apps to choose from.
        val mail = Intent(send).apply { selector = Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:")) }
        return when {
            runCatching { context.startActivity(mail) }.isSuccess -> SendResult.MAIL_OPEN
            runCatching { context.startActivity(Intent.createChooser(send, null)) }.isSuccess -> SendResult.SHARE_OPEN
            else -> SendResult.FAILED
        }
    }
}
