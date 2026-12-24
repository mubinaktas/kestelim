package app.kestelim.web.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.kestelim.resources.*
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

/** A place of the municipality that teaches free of charge. [address] is null where none was ever announced. */
private class CourseCentre(val name: StringResource, val about: StringResource, val who: StringResource, val courses: StringResource, val photo: String, val address: String?, val news: String)

private const val NEWS = "https://www.kestel.bel.tr/haberler"

/** The painting workshop of the academy. */
internal const val COURSES_PHOTO = "https://www.kestel.bel.tr/upload/habergaleri/bNSCOvJNFtvRvz0.webp"

/** From the municipality's news of 25.09, 21.10 and 20.12.2026 (K-240). */
private val CENTRES = listOf(
    CourseCentre(
        Res.string.web_kagem, Res.string.web_kagem_about, Res.string.web_kagem_who, Res.string.web_kagem_courses,
        "https://www.kestel.bel.tr/upload/habergaleri/0PxvJJpfSZhG5ja.webp", "Esentepe Mah. Esentepe Kapalı Pazar Alanı altı",
        "$NEWS/kestel-belediyesinden-bir-ilk-kadin-aile-ve-cocuk-gelisim-merkezi-kagem",
    ),
    CourseCentre(
        Res.string.web_academy, Res.string.web_academy_about, Res.string.web_academy_who, Res.string.web_academy_courses,
        "https://kesteledeger.com/storage//images/projects/vlcsnap-2026-11-18-09h11m28s653pnglG4.jpg", null,
        "$NEWS/kestel-belediyesi-dahi-cocuk-akademisinde-yeni-donem-basladi",
    ),
)

/** The adult education centre of the Ministry of Education. */
private const val PUBLIC_EDUCATION = "https://kestelhem.meb.k12.tr"

/** "Kurslar": the free courses of the municipality, and where else to learn something in Kestel (K-240). */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CoursesScreen(modifier: Modifier = Modifier, onSports: () -> Unit = {}) {
    val browser = LocalInAppBrowser.current
    val actions = LocalWebActions.current
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item(key = "header") { PageHeader(stringResource(Res.string.web_courses)) }
        CENTRES.forEach { c ->
            padded(c.news) {
                val name = stringResource(c.name)
                WebCard(onClick = null, padding = PaddingValues(0.dp)) {
                    NewsPhoto(c.photo, Modifier.fillMaxWidth().aspectRatio(1.8f))
                    Column(Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                        Text(name, style = MaterialTheme.typography.titleLarge, color = KestelWebColors.Navy)
                        Text(stringResource(c.about), style = MaterialTheme.typography.bodyMedium)
                        Text(stringResource(c.who), style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Teal)
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            stringResource(c.courses).split(", ").forEach { Chip(it) }
                        }
                        c.address?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = Grey) }
                        CallAndGo(KestelContact.PHONE, name, c.address)
                        NavyButton(stringResource(Res.string.web_courses_news), onClick = { actions.open(c.news, name, null) }, icon = WebIcons.Newspaper)
                    }
                }
            }
        }
        padded("note") { Text(stringResource(Res.string.web_courses_note), style = MaterialTheme.typography.bodySmall, color = Grey) }
        padded("moreTitle") { SectionTitle(stringResource(Res.string.web_courses_more)) }
        padded("sports") {
            PromoCard(stringResource(Res.string.web_sports), stringResource(Res.string.web_sports_sub), WebIcons.Ticket, onClick = onSports, external = false)
        }
        padded("public") {
            PromoCard(stringResource(Res.string.web_public_education), stringResource(Res.string.web_public_education_sub), WebIcons.Guide, onClick = { browser.open(PUBLIC_EDUCATION) })
        }
    }
}
