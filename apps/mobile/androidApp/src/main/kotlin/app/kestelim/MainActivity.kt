package app.kestelim

import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import androidx.core.net.toUri
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import app.kestelim.core.deeplink.AppLink
import app.kestelim.core.deeplink.DeepLinks
import app.kestelim.ui.security.SensitiveScreens

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // The app's header is navy in every theme, so the status bar icons are always light (K-189).
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.light(Color.TRANSPARENT, Color.BLACK),
        )
        val container = (application as KestelimApplication).container
        // Not on a configuration change: the same intent would open the link again.
        if (savedInstanceState == null) container.deepLinks.offer(linkOf(intent))
        offerShortcuts()
        setContent {
            // CLAUDE.md §10.2 / K-094: FLAG_SECURE only while a sensitive screen is shown
            // (blocks screenshots and blanks the recent-apps preview).
            val secure by SensitiveScreens.activeFlow().collectAsState(initial = SensitiveScreens.isActive)
            LaunchedEffect(secure) {
                if (secure) {
                    window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
                } else {
                    window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
                }
            }
            KestelimRoot(container)
        }
    }

    /** Long press on the icon (K-200). Set here, not in XML: the debug and staging builds have another package name. */
    private fun offerShortcuts() {
        fun shortcut(host: String, label: Int, icon: Int) = ShortcutInfoCompat.Builder(this, host)
            .setShortLabel(getString(label))
            .setIcon(IconCompat.createWithResource(this, icon))
            .setIntent(Intent(Intent.ACTION_VIEW, "${DeepLinks.SCHEME}://$host".toUri(), this, MainActivity::class.java))
            .build()
        // Some launchers refuse; the app works the same without them.
        runCatching {
            ShortcutManagerCompat.setDynamicShortcuts(
                this,
                listOf(
                    shortcut("announcements", R.string.shortcut_announcements, R.drawable.ic_shortcut_announcements),
                    shortcut("complaints", R.string.shortcut_request, R.drawable.ic_shortcut_request),
                    shortcut("emergency", R.string.shortcut_phones, R.drawable.ic_shortcut_phones),
                ),
            )
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        (application as KestelimApplication).container.deepLinks.offer(linkOf(intent))
    }
}

/**
 * K-152: a `kestelim://` URL, or the data of a tapped notification. FCM puts the message data into the
 * extras when it shows the notification itself (app in background); [push.KestelimMessagingService] does the
 * same for messages that arrive in the foreground.
 */
internal fun linkOf(intent: Intent?): AppLink? {
    intent ?: return null
    intent.dataString?.let { return DeepLinks.fromUri(it) }
    val extras = intent.extras ?: return null
    val data = extras.keySet().mapNotNull { key -> extras.getString(key)?.let { key to it } }.toMap()
    return DeepLinks.fromPush(data)
}
