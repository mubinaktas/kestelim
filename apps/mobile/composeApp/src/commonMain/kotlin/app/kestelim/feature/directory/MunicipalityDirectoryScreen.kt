package app.kestelim.feature.directory

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Call
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import app.kestelim.core.ExternalLinks
import app.kestelim.resources.Res
import app.kestelim.resources.directory_address
import app.kestelim.resources.directory_call_center
import app.kestelim.resources.directory_email
import app.kestelim.resources.directory_source
import app.kestelim.resources.directory_title
import app.kestelim.resources.directory_units
import app.kestelim.ui.components.PrimaryButton
import app.kestelim.ui.components.ScreenScaffold
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.stringResource

/**
 * Public facts from kestel.bel.tr (checked 2026-12-21, see docs/VERI-KAYNAKLARI.md). Bundled so
 * the screen works offline. Unit phones/hours are not published, so none are shown (TODO(VERI)).
 */
object MunicipalityDirectory {
    const val CALL_CENTER = "0224 372 10 01"
    const val EMAIL = "belediye@kestel.bel.tr"
    const val ADDRESS = "Kale Mahallesi, Cuma Caddesi No:1, Kestel / Bursa"

    val units: List<String> = listOf(
        "Afet İşleri ve Risk Yönetimi Müdürlüğü",
        "Bilgi İşlem Müdürlüğü",
        "Destek Hizmetleri Müdürlüğü",
        "Emlak ve İstimlak Müdürlüğü",
        "Fen İşleri Müdürlüğü",
        "Gelirler Müdürlüğü",
        "Gençlik ve Spor Hizmetleri Müdürlüğü",
        "Hukuk İşleri Müdürlüğü",
        "İmar ve Şehircilik Müdürlüğü",
        "İnsan Kaynakları ve Eğitim Müdürlüğü",
        "Kültür ve Sosyal İşler Müdürlüğü",
        "Mali Hizmetler Müdürlüğü",
        "Muhtarlık İşleri Müdürlüğü",
        "Özel Kalem Müdürlüğü",
        "Park ve Bahçeler Müdürlüğü",
        "Sağlık İşleri Müdürlüğü",
        "Strateji Geliştirme Müdürlüğü",
        "Temizlik İşleri Müdürlüğü",
        "Ulaşım Hizmetleri Müdürlüğü",
        "Veteriner İşleri Müdürlüğü",
        "Yapı Kontrol Müdürlüğü",
        "Yazı İşleri Müdürlüğü",
        "Zabıta Müdürlüğü",
    ).sorted()
}

@Composable
fun MunicipalityDirectoryScreen(onBack: (() -> Unit)?) {
    val uriHandler = LocalUriHandler.current
    ScreenScaffold(title = stringResource(Res.string.directory_title), onBack = onBack) { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(Spacing.l),
            verticalArrangement = Arrangement.spacedBy(Spacing.m),
        ) {
            item {
                ElevatedCard(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                        Text(stringResource(Res.string.directory_call_center), style = MaterialTheme.typography.titleMedium)
                        Text(MunicipalityDirectory.CALL_CENTER, style = MaterialTheme.typography.headlineSmall)
                        PrimaryButton(
                            text = stringResource(Res.string.directory_call_center),
                            icon = Icons.Filled.Call,
                            onClick = { runCatching { uriHandler.openUri(ExternalLinks.tel(MunicipalityDirectory.CALL_CENTER)) } },
                        )
                        Text(stringResource(Res.string.directory_email, MunicipalityDirectory.EMAIL), style = MaterialTheme.typography.bodyMedium)
                        Text(stringResource(Res.string.directory_address, MunicipalityDirectory.ADDRESS), style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
            item {
                Text(
                    stringResource(Res.string.directory_units),
                    style = MaterialTheme.typography.titleLarge,
                    modifier = Modifier.semantics { heading() },
                )
            }
            items(MunicipalityDirectory.units, key = { it }) { unit ->
                ElevatedCard(modifier = Modifier.fillMaxWidth()) {
                    Text(unit, style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(Spacing.l))
                }
            }
            item {
                Text(
                    stringResource(Res.string.directory_source),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}
