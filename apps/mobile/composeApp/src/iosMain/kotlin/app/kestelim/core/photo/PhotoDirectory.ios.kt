package app.kestelim.core.photo

import kotlinx.cinterop.ExperimentalForeignApi
import platform.Foundation.NSApplicationSupportDirectory
import platform.Foundation.NSFileManager
import platform.Foundation.NSFileProtectionCompleteUntilFirstUserAuthentication
import platform.Foundation.NSFileProtectionKey
import platform.Foundation.NSNumber
import platform.Foundation.NSURL
import platform.Foundation.NSURLIsExcludedFromBackupKey
import platform.Foundation.NSUserDomainMask

/**
 * Application Support/complaint_photos: app-private, encrypted at rest by Data Protection, and
 * excluded from iCloud/iTunes backups so citizens' photos never leave the device that way (K-068).
 */
@OptIn(ExperimentalForeignApi::class)
fun complaintPhotoDirectory(): String {
    val fm = NSFileManager.defaultManager
    val base = fm.URLsForDirectory(NSApplicationSupportDirectory, NSUserDomainMask).firstOrNull() as? NSURL
        ?: error("no Application Support directory")
    val dir = base.URLByAppendingPathComponent("complaint_photos", isDirectory = true) ?: error("bad path")
    fm.createDirectoryAtURL(
        dir,
        withIntermediateDirectories = true,
        attributes = mapOf<Any?, Any?>(NSFileProtectionKey to NSFileProtectionCompleteUntilFirstUserAuthentication),
        error = null,
    )
    dir.setResourceValue(NSNumber(bool = true), forKey = NSURLIsExcludedFromBackupKey, error = null)
    return dir.path ?: error("bad path")
}
