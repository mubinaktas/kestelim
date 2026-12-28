package app.kestelim.web.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.kestelim.resources.*
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

/**
 * What the municipality gives to those who need it (K-242). [parts] are shown as labels, [papers] as a list to bring along;
 * [address] only where the service has a door of its own.
 */
internal class SupportService(
    val name: StringResource,
    val about: StringResource,
    val icon: ImageVector,
    val who: StringResource? = null,
    val parts: StringResource? = null,
    val papers: StringResource? = null,
    val photo: String? = null,
    val phone: String = KestelContact.PHONE,
    val address: String? = null,
    val news: String? = null,
)

private const val UPLOAD = "https://www.kestel.bel.tr/upload/habergaleri"
private const val STORY = "https://www.kestel.bel.tr/haberler"

/** The health unit's own line and door, from the activity report of 2025. */
internal const val HEALTH_PHONE = "0224 373 10 30"
private const val HEALTH_ADDRESS = "Vani Mehmet Mah. İmren Sok. No:10 Sosyal Yaşam Merkezi"
private const val SHELTER_ADDRESS = "Yeni Mah. Uludağ Cad. No:179"

/** The municipality's patient transport at a door in Kestel. */
internal const val SUPPORT_PHOTO = "$UPLOAD/8CCSnANSeEDxecL.webp"

/** From the municipality's news of 10.02, 16.03, 07.04, 24.04, 22.06 and 20.12.2026 and its activity report of 2025. */
internal val SUPPORT_SERVICES = listOf(
    SupportService(
        Res.string.web_ambulance, Res.string.web_ambulance_about, WebIcons.Emergency, who = Res.string.web_ambulance_who, photo = SUPPORT_PHOTO,
        phone = HEALTH_PHONE, news = "$STORY/kestel-belediyesinden-sagliga-kesintisiz-destek-ucretsiz-hasta-nakil-ambulansi-hizmeti",
    ),
    SupportService(
        Res.string.web_home_care, Res.string.web_home_care_about, WebIcons.Home, parts = Res.string.web_home_care_parts, phone = HEALTH_PHONE, address = HEALTH_ADDRESS,
    ),
    SupportService(
        Res.string.web_food_card, Res.string.web_food_card_about, WebIcons.Payment, who = Res.string.web_support_need, parts = Res.string.web_food_card_parts,
        photo = "$UPLOAD/GNDHISdB41atnts.webp", news = "$STORY/kestel-belediyesinden-sosyal-destek-hamlesi-alisveris-karti-uygulamasi",
    ),
    SupportService(
        Res.string.web_bread, Res.string.web_bread_about, WebIcons.Market, who = Res.string.web_support_need, photo = "$UPLOAD/BADd0lH8HDSOzjS.webp",
        news = "$STORY/kestelde-sosyal-belediyeciligin-en-sicak-hali-ucretsiz-ekmek-destegi",
    ),
    SupportService(
        Res.string.web_baby, Res.string.web_baby_about, WebIcons.Person, who = Res.string.web_baby_who, papers = Res.string.web_baby_papers,
        photo = "$UPLOAD/HzwgV9ZU7YE34sy.webp", news = "$STORY/kestel-belediyesinden-miniklere-sicak-karsilama-hos-geldin-bebek",
    ),
    SupportService(
        Res.string.web_celiac, Res.string.web_celiac_about, WebIcons.Shield, who = Res.string.web_celiac_who,
        news = "$STORY/kestelde-sosyal-belediyecilik-colyak-hastalarina-glutensiz-destek",
    ),
    SupportService(Res.string.web_stray, Res.string.web_stray_about, WebIcons.Pets, address = SHELTER_ADDRESS),
)

/** "Destek ve Yardım": every support of the municipality in one place, each with whom to call (K-242). */
@Composable
fun SupportScreen(modifier: Modifier = Modifier, onCourses: () -> Unit = {}) {
    val browser = LocalInAppBrowser.current
    val actions = LocalWebActions.current
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item(key = "header") { PageHeader(stringResource(Res.string.web_social_support)) }
        SUPPORT_SERVICES.forEach { s -> padded(s.name.key) { SupportCard(s) } }
        padded("note") { Text(stringResource(Res.string.web_support_note), style = MaterialTheme.typography.bodySmall, color = Grey) }
        padded("moreTitle") { SectionTitle(stringResource(Res.string.web_support_more)) }
        padded("state") {
            PromoCard(stringResource(Res.string.web_support_state), stringResource(Res.string.web_support_state_sub), WebIcons.Handshake, onClick = { browser.open(ExternalSites.SOCIAL_SUPPORT) })
        }
        padded("rows") {
            WebCard(onClick = null, padding = PaddingValues(0.dp)) {
                val soldier = stringResource(Res.string.web_soldier_aid)
                val funeral = stringResource(Res.string.web_funeral)
                MenuRow(stringResource(Res.string.web_student_bus), WebIcons.Bus, external = true, onClick = { browser.open(ExternalSites.BUS_PASS) })
                MenuRow(soldier, WebIcons.Shield, external = false, onClick = { actions.open(ExternalSites.SOLDIER_AID, soldier, null) })
                MenuRow(funeral, WebIcons.Document, external = false, onClick = { actions.open(ExternalSites.FUNERAL, funeral, null) })
                MenuRow(stringResource(Res.string.web_courses), WebIcons.Guide, external = false, onClick = onCourses)
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun SupportCard(s: SupportService) {
    val actions = LocalWebActions.current
    val name = stringResource(s.name)
    WebCard(onClick = null, padding = PaddingValues(0.dp)) {
        s.photo?.let { NewsPhoto(it, Modifier.cardPhoto(1.8f)) }
        Column(Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
            CardTitle(name, s.icon)
            Text(stringResource(s.about), style = MaterialTheme.typography.bodyMedium)
            s.who?.let { Text(stringResource(it), style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Teal) }
            s.parts?.let {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    stringResource(it).split(", ").forEach { part -> Chip(part) }
                }
            }
            s.papers?.let { Papers(stringResource(it).split(", ")) }
            s.address?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = Grey) }
            CallAndGo(s.phone, name, s.address)
            s.news?.let { NavyButton(stringResource(Res.string.web_courses_news), onClick = { actions.open(it, name, null) }, icon = WebIcons.Newspaper) }
        }
    }
}

@Composable
private fun CardTitle(text: String, icon: ImageVector) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
        IconBadge(icon)
        Text(text, style = MaterialTheme.typography.titleLarge, color = KestelWebColors.Navy, modifier = Modifier.weight(1f).semantics { heading() })
    }
}

/** What to bring along. */
@Composable
private fun Papers(papers: List<String>) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(stringResource(Res.string.web_papers), style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
        papers.forEach {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                Icon(WebIcons.Check, null, tint = Color(0xFF0B6B5C), modifier = Modifier.size(20.dp))
                Text(it, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
            }
        }
    }
}

// ---------- İstihdam Merkezi (K-242) ----------

/** One of the forms of the employment centre and what it asks for, so people start it with everything at hand. */
internal class JobForm(val name: StringResource, val about: StringResource, val asks: StringResource, val button: StringResource, val icon: ImageVector, val url: String)

internal val JOB_FORMS = listOf(
    JobForm(Res.string.web_job_seek, Res.string.web_job_seek_about, Res.string.web_job_seek_asks, Res.string.web_job_seek_open, WebIcons.Work, ExternalSites.JOB_SEEK),
    JobForm(Res.string.web_job_intern, Res.string.web_job_intern_about, Res.string.web_job_intern_asks, Res.string.web_job_intern_open, WebIcons.Guide, ExternalSites.JOB_INTERN),
    JobForm(Res.string.web_job_hire, Res.string.web_job_hire_about, Res.string.web_job_hire_asks, Res.string.web_job_hire_open, WebIcons.Groups, ExternalSites.JOB_HIRE),
)

/**
 * The municipality's employment centre. Its forms ask for the identity number and health data, so they stay on its own page:
 * the app only says what each is for and opens it. Following an application is a form on its first page.
 */
@Composable
fun JobsScreen(modifier: Modifier = Modifier, onCourses: () -> Unit = {}) {
    val browser = LocalInAppBrowser.current
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item(key = "header") { PageHeader(stringResource(Res.string.web_jobs_title)) }
        padded("about") { Text(stringResource(Res.string.web_jobs_about), style = MaterialTheme.typography.bodyLarge) }
        JOB_FORMS.forEach { f ->
            padded(f.url) {
                WebCard(onClick = null) {
                    Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                        CardTitle(stringResource(f.name), f.icon)
                        Text(stringResource(f.about), style = MaterialTheme.typography.bodyMedium)
                        Papers(stringResource(f.asks).split(", "))
                        NavyButton(stringResource(f.button), onClick = { browser.open(f.url) }, icon = WebIcons.OpenInNew)
                    }
                }
            }
        }
        padded("follow") {
            PromoCard(stringResource(Res.string.web_job_follow), stringResource(Res.string.web_job_follow_sub), WebIcons.Search, onClick = { browser.open(ExternalSites.JOBS) })
        }
        padded("call") {
            WebCard(onClick = null) {
                Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    Text(stringResource(Res.string.web_jobs_after), style = MaterialTheme.typography.bodyMedium)
                    CallAndGo(KestelContact.PHONE, stringResource(Res.string.web_jobs_title), null)
                }
            }
        }
        padded("courses") {
            PromoCard(stringResource(Res.string.web_courses), stringResource(Res.string.web_jobs_courses_sub), WebIcons.Guide, onClick = onCourses, external = false)
        }
        padded("note") { Text(stringResource(Res.string.web_bookings_note), style = MaterialTheme.typography.bodySmall, color = Grey) }
    }
}
