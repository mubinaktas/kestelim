package app.kestelim.core.files

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import kotlin.coroutines.resume
import kotlinx.cinterop.BetaInteropApi
import kotlinx.cinterop.ExperimentalForeignApi
import kotlinx.cinterop.addressOf
import kotlinx.cinterop.usePinned
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import platform.Foundation.NSData
import platform.Foundation.NSFileManager
import platform.Foundation.NSTemporaryDirectory
import platform.Foundation.NSURL
import platform.Foundation.create
import platform.Foundation.writeToURL
import platform.UIKit.UIApplication
import platform.UIKit.UIDocumentPickerDelegateProtocol
import platform.UIKit.UIDocumentPickerViewController
import platform.UIKit.UIViewController
import platform.darwin.NSObject

@Composable
actual fun rememberFileSaver(): FileSaver = remember { IosFileSaver() }

/** Files "export" sheet (iOS 14+): the user picks a folder; the temporary copy is deleted afterwards (K-090). */
private class IosFileSaver : FileSaver {
    /** UIKit keeps only a weak reference to the delegate. */
    private var delegate: ExportDelegate? = null

    @OptIn(ExperimentalForeignApi::class, BetaInteropApi::class)
    override suspend fun save(suggestedName: String, mimeType: String, bytes: ByteArray): SaveResult {
        if (bytes.isEmpty()) return SaveResult.FAILED
        val url = NSURL.fileURLWithPath(NSTemporaryDirectory()).URLByAppendingPathComponent(suggestedName) ?: return SaveResult.FAILED
        val data = bytes.usePinned { NSData.create(bytes = it.addressOf(0), length = bytes.size.toULong()) }
        if (!data.writeToURL(url, atomically = true)) return SaveResult.FAILED
        return try {
            withContext(Dispatchers.Main) {
                suspendCancellableCoroutine { cont ->
                    val top = topViewController() ?: return@suspendCancellableCoroutine cont.resume(SaveResult.FAILED)
                    val picker = UIDocumentPickerViewController(forExportingURLs = listOf(url), asCopy = true)
                    val d = ExportDelegate { result -> if (cont.isActive) cont.resume(result) }
                    delegate = d
                    picker.delegate = d
                    top.presentViewController(picker, animated = true, completion = null)
                }
            }
        } finally {
            delegate = null
            NSFileManager.defaultManager.removeItemAtURL(url, error = null) // no personal data left in tmp
        }
    }
}

private class ExportDelegate(private val onDone: (SaveResult) -> Unit) : NSObject(), UIDocumentPickerDelegateProtocol {
    override fun documentPicker(controller: UIDocumentPickerViewController, didPickDocumentsAtURLs: List<*>) {
        onDone(if (didPickDocumentsAtURLs.isEmpty()) SaveResult.CANCELLED else SaveResult.SAVED)
    }

    override fun documentPickerWasCancelled(controller: UIDocumentPickerViewController) {
        onDone(SaveResult.CANCELLED)
    }
}

@Suppress("DEPRECATION") // keyWindow: single-window app; scenes are not used
private fun topViewController(): UIViewController? {
    var vc = UIApplication.sharedApplication.keyWindow?.rootViewController
    while (vc?.presentedViewController != null) vc = vc.presentedViewController
    return vc
}
