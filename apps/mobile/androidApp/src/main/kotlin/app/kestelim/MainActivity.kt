package app.kestelim

import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import app.kestelim.ui.security.SensitiveScreens

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val container = (application as KestelimApplication).container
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
}
