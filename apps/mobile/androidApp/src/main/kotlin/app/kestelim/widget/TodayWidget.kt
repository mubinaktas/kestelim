package app.kestelim.widget

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Column
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import app.kestelim.KestelimApplication
import app.kestelim.MainActivity
import app.kestelim.feature.widget.TodayWidgetTexts
import app.kestelim.feature.widget.loadTexts

/**
 * "Bugün Kestel'de" home-screen widget (K-096). All decisions and Turkish text come from the shared
 * code (feature/widget); this file only draws. Tapping anywhere opens the app.
 */
class TodayWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val container = (context.applicationContext as KestelimApplication).container
        val texts = container.todayWidget.loadTexts(container.clock)
        provideContent {
            GlanceTheme { Content(texts) }
        }
    }
}

class TodayWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = TodayWidget()
}

@Composable
private fun Content(t: TodayWidgetTexts) {
    val body = TextStyle(color = GlanceTheme.colors.onSurface, fontSize = 15.sp)
    val header = TextStyle(color = GlanceTheme.colors.primary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
    Column(
        modifier = GlanceModifier
            .fillMaxSize()
            .background(GlanceTheme.colors.widgetBackground)
            .cornerRadius(16.dp)
            .padding(12.dp)
            .clickable(actionStartActivity<MainActivity>()),
    ) {
        Text(t.title, style = TextStyle(color = GlanceTheme.colors.onSurface, fontSize = 17.sp, fontWeight = FontWeight.Bold))
        Spacer(GlanceModifier.height(6.dp))
        Text(t.pharmacyHeader, style = header)
        t.pharmacyLines.forEach { Text(it, style = body, maxLines = 2) }
        // Warning is text, not only colour (CLAUDE.md §9).
        t.pharmacyWarning?.let { Text("⚠ $it", style = TextStyle(color = GlanceTheme.colors.error, fontSize = 14.sp)) }
        Spacer(GlanceModifier.height(6.dp))
        Text(t.marketHeader, style = header)
        t.marketLines.forEach { Text(it, style = body, maxLines = 2) }
        t.footer?.let {
            Spacer(GlanceModifier.height(4.dp))
            Text(it, style = TextStyle(color = GlanceTheme.colors.onSurfaceVariant, fontSize = 12.sp))
        }
    }
}
