package app.kestelim.core.photo

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import kotlin.coroutines.resume
import kotlinx.cinterop.ExperimentalForeignApi
import kotlinx.cinterop.addressOf
import kotlinx.cinterop.useContents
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
import platform.CoreGraphics.CGRectMake
import platform.CoreGraphics.CGSizeMake
import platform.Foundation.NSData
import platform.Foundation.NSItemProvider
import platform.PhotosUI.PHPickerConfiguration
import platform.PhotosUI.PHPickerFilter
import platform.PhotosUI.PHPickerResult
import platform.PhotosUI.PHPickerViewController
import platform.PhotosUI.PHPickerViewControllerDelegateProtocol
import platform.UIKit.UIApplication
import platform.UIKit.UIGraphicsImageRenderer
import platform.UIKit.UIGraphicsImageRendererFormat
import platform.UIKit.UIImage
import platform.UIKit.UIImageJPEGRepresentation
import platform.UIKit.UIImagePickerController
import platform.UIKit.UIImagePickerControllerDelegateProtocol
import platform.UIKit.UIImagePickerControllerOriginalImage
import platform.UIKit.UIImagePickerControllerSourceType
import platform.UIKit.UINavigationControllerDelegateProtocol
import platform.UIKit.UIViewController
import platform.darwin.NSObject
import platform.posix.memcpy

@Composable
actual fun rememberPhotoPicker(): PhotoPicker = remember { IosPhotoPicker() }

/**
 * Gallery: PHPicker runs out of process and needs no photo library permission.
 * Camera: UIImagePickerController; the system asks once with NSCameraUsageDescription (K-068).
 */
private class IosPhotoPicker : PhotoPicker {
    /** UIKit keeps only weak references to delegates. */
    private var galleryDelegate: GalleryDelegate? = null
    private var cameraDelegate: CameraDelegate? = null

    override suspend fun pickFromGallery(maxCount: Int): PhotoPickResult {
        val providers = withContext(Dispatchers.Main) {
            suspendCancellableCoroutine<List<NSItemProvider>> { cont ->
                val top = topViewController() ?: return@suspendCancellableCoroutine cont.resume(emptyList())
                val config = PHPickerConfiguration().apply {
                    filter = PHPickerFilter.imagesFilter
                    selectionLimit = maxCount.coerceAtLeast(1).toLong()
                }
                val picker = PHPickerViewController(configuration = config)
                val delegate = GalleryDelegate { results ->
                    picker.dismissViewControllerAnimated(true, completion = null)
                    if (cont.isActive) cont.resume(results)
                }
                galleryDelegate = delegate
                picker.delegate = delegate
                top.presentViewController(picker, animated = true, completion = null)
            }
        }
        galleryDelegate = null
        if (providers.isEmpty()) return PhotoPickResult.Cancelled
        val encoded = providers.map { provider ->
            loadData(provider)?.let { data -> UIImage.imageWithData(data) }?.let { withContext(Dispatchers.Default) { IosPhotoEncoder.encode(it) } }
        }
        return PhotoPickResult.Picked(encoded.filterNotNull(), failed = encoded.count { it == null })
    }

    override suspend fun takePhoto(): PhotoPickResult {
        val cameraSource = UIImagePickerControllerSourceType.UIImagePickerControllerSourceTypeCamera
        if (!UIImagePickerController.isSourceTypeAvailable(cameraSource)) return PhotoPickResult.Unavailable
        val allowed = when (AVCaptureDevice.authorizationStatusForMediaType(AVMediaTypeVideo)) {
            AVAuthorizationStatusAuthorized -> true
            AVAuthorizationStatusNotDetermined -> suspendCancellableCoroutine { cont ->
                AVCaptureDevice.requestAccessForMediaType(AVMediaTypeVideo) { granted -> if (cont.isActive) cont.resume(granted) }
            }
            else -> false // denied or restricted: the gallery still works
        }
        if (!allowed) return PhotoPickResult.Denied
        val image = withContext(Dispatchers.Main) {
            suspendCancellableCoroutine<UIImage?> { cont ->
                val top = topViewController() ?: return@suspendCancellableCoroutine cont.resume(null)
                val picker = UIImagePickerController()
                picker.sourceType = cameraSource
                val delegate = CameraDelegate { image ->
                    picker.dismissViewControllerAnimated(true, completion = null)
                    if (cont.isActive) cont.resume(image)
                }
                cameraDelegate = delegate
                picker.delegate = delegate
                top.presentViewController(picker, animated = true, completion = null)
            }
        }
        cameraDelegate = null
        image ?: return PhotoPickResult.Cancelled
        val bytes = withContext(Dispatchers.Default) { IosPhotoEncoder.encode(image) }
        return if (bytes == null) PhotoPickResult.Picked(emptyList(), failed = 1) else PhotoPickResult.Picked(listOf(bytes))
    }

    private suspend fun loadData(provider: NSItemProvider): NSData? = suspendCancellableCoroutine { cont ->
        provider.loadDataRepresentationForTypeIdentifier("public.image") { data, _ -> if (cont.isActive) cont.resume(data) }
    }
}

private class GalleryDelegate(
    private val onDone: (List<NSItemProvider>) -> Unit,
) : NSObject(), PHPickerViewControllerDelegateProtocol {
    override fun picker(picker: PHPickerViewController, didFinishPicking: List<*>) {
        onDone(didFinishPicking.mapNotNull { (it as? PHPickerResult)?.itemProvider })
    }
}

private class CameraDelegate(
    private val onDone: (UIImage?) -> Unit,
) : NSObject(), UIImagePickerControllerDelegateProtocol, UINavigationControllerDelegateProtocol {
    override fun imagePickerController(picker: UIImagePickerController, didFinishPickingMediaWithInfo: Map<Any?, *>) {
        onDone(didFinishPickingMediaWithInfo[UIImagePickerControllerOriginalImage] as? UIImage)
    }

    override fun imagePickerControllerDidCancel(picker: UIImagePickerController) {
        onDone(null)
    }
}

@Suppress("DEPRECATION") // keyWindow: single-window app; scenes are not used
private fun topViewController(): UIViewController? {
    var vc = UIApplication.sharedApplication.keyWindow?.rootViewController
    while (vc?.presentedViewController != null) vc = vc.presentedViewController
    return vc
}

/** Redraw upright at most [PhotoRules.MAX_EDGE_PX] and encode a fresh JPEG: no EXIF/GPS is carried over. */
@OptIn(ExperimentalForeignApi::class)
internal object IosPhotoEncoder {

    fun encode(image: UIImage): ByteArray? {
        val (pointW, pointH) = image.size.useContents { width to height }
        val pixelW = (pointW * image.scale).toInt()
        val pixelH = (pointH * image.scale).toInt()
        if (pixelW <= 0 || pixelH <= 0) return null
        val (w, h) = PhotoRules.fitWithin(pixelW, pixelH)
        val format = UIGraphicsImageRendererFormat.defaultFormat().apply {
            scale = 1.0
            opaque = true
        }
        val renderer = UIGraphicsImageRenderer(size = CGSizeMake(w.toDouble(), h.toDouble()), format = format)
        // drawInRect applies imageOrientation, so the result is upright without an orientation tag.
        val upright = renderer.imageWithActions { _ -> image.drawInRect(CGRectMake(0.0, 0.0, w.toDouble(), h.toDouble())) }
        var last: ByteArray? = null
        for (quality in PhotoRules.QUALITY_STEPS) {
            last = UIImageJPEGRepresentation(upright, quality / 100.0)?.toByteArray() ?: return null
            if (last.size <= PhotoRules.TARGET_BYTES) break
        }
        return last?.let(JpegMetadata::strip)
    }

    private fun NSData.toByteArray(): ByteArray {
        val size = length.toInt()
        val out = ByteArray(size)
        if (size > 0) out.usePinned { memcpy(it.addressOf(0), bytes, length) }
        return out
    }
}
