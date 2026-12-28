package app.kestelim.web.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.uikit.LocalUIViewController
import app.kestelim.core.photo.IosPhotoEncoder
import app.kestelim.web.request.Report
import kotlin.coroutines.resume
import kotlinx.cinterop.ExperimentalForeignApi
import kotlinx.cinterop.addressOf
import kotlinx.cinterop.usePinned
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import platform.AVFoundation.AVAuthorizationStatusAuthorized
import platform.AVFoundation.AVAuthorizationStatusNotDetermined
import platform.AVFoundation.AVCaptureDevice
import platform.AVFoundation.AVMediaTypeVideo
import platform.AVFoundation.authorizationStatusForMediaType
import platform.AVFoundation.requestAccessForMediaType
import platform.Foundation.NSData
import platform.Foundation.NSError
import platform.Foundation.NSFileManager
import platform.Foundation.NSFileSize
import platform.Foundation.NSItemProvider
import platform.Foundation.NSNumber
import platform.Foundation.NSDate
import platform.Foundation.NSFileModificationDate
import platform.Foundation.NSTemporaryDirectory
import platform.Foundation.timeIntervalSinceNow
import platform.Foundation.NSURL
import platform.Foundation.NSUUID
import platform.Foundation.create
import platform.Foundation.dataWithContentsOfFile
import platform.Foundation.writeToFile
import platform.MessageUI.MFMailComposeResult
import platform.MessageUI.MFMailComposeViewController
import platform.MessageUI.MFMailComposeViewControllerDelegateProtocol
import platform.PhotosUI.PHPickerConfiguration
import platform.PhotosUI.PHPickerFilter
import platform.PhotosUI.PHPickerResult
import platform.PhotosUI.PHPickerViewController
import platform.PhotosUI.PHPickerViewControllerDelegateProtocol
import platform.UIKit.UIActivityViewController
import platform.UIKit.UIImage
import platform.UIKit.UIImagePickerController
import platform.UIKit.UIImagePickerControllerDelegateProtocol
import platform.UIKit.UIImagePickerControllerMediaURL
import platform.UIKit.UIImagePickerControllerOriginalImage
import platform.UIKit.UIImagePickerControllerQualityTypeMedium
import platform.UIKit.UIImagePickerControllerSourceType
import platform.UIKit.UINavigationControllerDelegateProtocol
import platform.UIKit.UIViewController
import platform.UIKit.popoverPresentationController
import platform.darwin.NSObject
import platform.posix.memcpy

@Composable
internal actual fun rememberReportFiles(): ReportFiles {
    val host = LocalUIViewController.current
    return remember(host) { IosReportFiles(host) }
}

private const val MOVIE = "public.movie"
private const val IMAGE = "public.image"

/** Copies of photos and films that went out with a message (K-277): a day later they go. */
@OptIn(ExperimentalForeignApi::class)
internal fun clearOldReportFiles() {
    val files = NSFileManager.defaultManager
    val folder = NSTemporaryDirectory()
    files.contentsOfDirectoryAtPath(folder, null).orEmpty().filterIsInstance<String>().filter { it.startsWith("kestel-") }.forEach { name ->
        val made = files.attributesOfItemAtPath(folder + name, null)?.get(NSFileModificationDate) as? NSDate ?: return@forEach
        if (made.timeIntervalSinceNow < -24.0 * 60 * 60) files.removeItemAtPath(folder + name, null)
    }
}

/** The gallery runs outside the app and needs no permission; the camera asks once. */
@OptIn(ExperimentalForeignApi::class)
private class IosReportFiles(private val host: UIViewController) : ReportFiles {
    override val canAttach = true

    /** UIKit holds its delegates weakly. */
    private var delegate: NSObject? = null

    private fun newPath(extension: String) = NSTemporaryDirectory() + "kestel-${NSUUID().UUIDString.take(8)}.$extension"
    private fun size(path: String): Long = (NSFileManager.defaultManager.attributesOfItemAtPath(path, null)?.get(NSFileSize) as? NSNumber)?.longLongValue ?: 0L

    override suspend fun pick(max: Int): PickedFiles {
        val providers = suspendCancellableCoroutine<List<NSItemProvider>> { cont ->
            val picker = PHPickerViewController(PHPickerConfiguration().apply {
                filter = PHPickerFilter.anyFilterMatchingSubfilters(listOf(PHPickerFilter.imagesFilter, PHPickerFilter.videosFilter))
                selectionLimit = max.coerceAtLeast(1).toLong()
            })
            val d = PickDelegate { results ->
                picker.dismissViewControllerAnimated(true, null)
                if (cont.isActive) cont.resume(results)
            }
            delegate = d
            picker.delegate = d
            host.presentViewController(picker, true, null)
        }
        delegate = null
        if (providers.isEmpty()) return PickedFiles.None
        val files = providers.map { if (it.hasItemConformingToTypeIdentifier(MOVIE)) movie(it) else image(it) }
        return PickedFiles.Some(files.filterNotNull(), failed = files.count { it == null })
    }

    private suspend fun image(provider: NSItemProvider): ReportFile? {
        val data = suspendCancellableCoroutine<NSData?> { cont -> provider.loadDataRepresentationForTypeIdentifier(IMAGE) { d, _ -> if (cont.isActive) cont.resume(d) } } ?: return null
        return UIImage.imageWithData(data)?.let { keep(it) }
    }

    /** The file is only there until the block ends, so it is copied within it. */
    private suspend fun movie(provider: NSItemProvider): ReportFile? = suspendCancellableCoroutine { cont ->
        provider.loadFileRepresentationForTypeIdentifier(MOVIE) { url, _ ->
            val file = url?.let(::copy)
            if (cont.isActive) cont.resume(file)
        }
    }

    private fun copy(url: NSURL): ReportFile? {
        val from = url.path ?: return null
        val to = newPath(from.substringAfterLast('.', "mov").lowercase())
        return if (NSFileManager.defaultManager.copyItemAtPath(from, to, null)) ReportFile(to, true, size(to)) else null
    }

    private suspend fun keep(image: UIImage): ReportFile? = withContext(Dispatchers.Default) {
        val jpeg = IosPhotoEncoder.encode(image) ?: return@withContext null
        val path = newPath("jpg")
        val data = jpeg.usePinned { NSData.create(bytes = it.addressOf(0), length = jpeg.size.toULong()) }
        if (data.writeToFile(path, true)) ReportFile(path, false, jpeg.size.toLong()) else null
    }

    override suspend fun photo(): PickedFiles = camera(IMAGE) { info -> (info[UIImagePickerControllerOriginalImage] as? UIImage)?.let { keep(it) } }

    override suspend fun video(): PickedFiles = camera(MOVIE) { info -> (info[UIImagePickerControllerMediaURL] as? NSURL)?.let(::copy) }

    private suspend fun camera(type: String, read: suspend (Map<Any?, *>) -> ReportFile?): PickedFiles {
        val source = UIImagePickerControllerSourceType.UIImagePickerControllerSourceTypeCamera
        if (!UIImagePickerController.isSourceTypeAvailable(source)) return PickedFiles.Unavailable
        val allowed = when (AVCaptureDevice.authorizationStatusForMediaType(AVMediaTypeVideo)) {
            AVAuthorizationStatusAuthorized -> true
            AVAuthorizationStatusNotDetermined -> suspendCancellableCoroutine { cont -> AVCaptureDevice.requestAccessForMediaType(AVMediaTypeVideo) { if (cont.isActive) cont.resume(it) } }
            else -> false
        }
        if (!allowed) return PickedFiles.Denied
        val info = withContext(Dispatchers.Main) {
            suspendCancellableCoroutine<Map<Any?, *>?> { cont ->
                val picker = UIImagePickerController()
                picker.sourceType = source
                picker.mediaTypes = listOf(type)
                if (type == MOVIE) {
                    picker.videoQuality = UIImagePickerControllerQualityTypeMedium
                    picker.videoMaximumDuration = Report.VIDEO_SECONDS.toDouble()
                }
                val d = ShotDelegate { result ->
                    picker.dismissViewControllerAnimated(true, null)
                    if (cont.isActive) cont.resume(result)
                }
                delegate = d
                picker.delegate = d
                host.presentViewController(picker, true, null)
            }
        }
        delegate = null
        info ?: return PickedFiles.None
        return read(info)?.let { PickedFiles.Some(listOf(it)) } ?: PickedFiles.Some(emptyList(), failed = 1)
    }

    override fun delete(files: List<ReportFile>) = files.forEach { NSFileManager.defaultManager.removeItemAtPath(it.path, null) }

    override suspend fun read(file: ReportFile): ByteArray? = withContext(Dispatchers.Default) {
        val data = NSData.dataWithContentsOfFile(file.path) ?: return@withContext null
        val size = data.length.toInt()
        ByteArray(size).also { out -> if (size > 0) out.usePinned { memcpy(it.addressOf(0), data.bytes, data.length) } }
    }

    override suspend fun mail(to: String, subject: String, body: String, files: List<ReportFile>): SendResult {
        if (!MFMailComposeViewController.canSendMail()) {
            // No account in Apple's Mail: the share sheet offers the other mail apps, with the text and the files.
            val sheet = UIActivityViewController(listOf("$to\n$subject\n\n$body") + files.map { NSURL.fileURLWithPath(it.path) }, null)
            sheet.popoverPresentationController?.sourceView = host.view
            host.presentViewController(sheet, true, null)
            return SendResult.SHARE_OPEN
        }
        val mail = MFMailComposeViewController()
        val d = MailDelegate { mail.dismissViewControllerAnimated(true, null); delegate = null }
        delegate = d
        mail.mailComposeDelegate = d
        mail.setToRecipients(listOf(to))
        mail.setSubject(subject)
        mail.setMessageBody(body, false)
        files.forEach { f ->
            val name = f.path.substringAfterLast('/')
            NSData.dataWithContentsOfFile(f.path)?.let { mail.addAttachmentData(it, if (!f.isVideo) "image/jpeg" else if (name.endsWith("mp4")) "video/mp4" else "video/quicktime", name) }
        }
        host.presentViewController(mail, true, null)
        return SendResult.MAIL_OPEN
    }
}

private class PickDelegate(private val onDone: (List<NSItemProvider>) -> Unit) : NSObject(), PHPickerViewControllerDelegateProtocol {
    override fun picker(picker: PHPickerViewController, didFinishPicking: List<*>) = onDone(didFinishPicking.mapNotNull { (it as? PHPickerResult)?.itemProvider })
}

private class ShotDelegate(private val onDone: (Map<Any?, *>?) -> Unit) : NSObject(), UIImagePickerControllerDelegateProtocol, UINavigationControllerDelegateProtocol {
    override fun imagePickerController(picker: UIImagePickerController, didFinishPickingMediaWithInfo: Map<Any?, *>) = onDone(didFinishPickingMediaWithInfo)
    override fun imagePickerControllerDidCancel(picker: UIImagePickerController) = onDone(null)
}

private class MailDelegate(private val onDone: () -> Unit) : NSObject(), MFMailComposeViewControllerDelegateProtocol {
    override fun mailComposeController(controller: MFMailComposeViewController, didFinishWithResult: MFMailComposeResult, error: NSError?) = onDone()
}
