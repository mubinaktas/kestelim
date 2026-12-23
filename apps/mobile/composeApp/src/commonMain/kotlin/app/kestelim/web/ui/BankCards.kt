package app.kestelim.web.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import app.kestelim.resources.Res
import app.kestelim.resources.web_iban_copied
import app.kestelim.resources.web_iban_copy
import app.kestelim.resources.web_iban_note
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.BankAccount
import kotlinx.coroutines.delay
import org.jetbrains.compose.resources.stringResource

/** The municipality's accounts, each with a button that copies its IBAN (K-230). */
internal fun LazyListScope.bankAccounts(accounts: List<BankAccount>) {
    rows(accounts, key = { it.iban }) { BankCard(it) }
    padded("ibanNote") { Text(stringResource(Res.string.web_iban_note), style = MaterialTheme.typography.bodyMedium, color = Grey) }
}

@Suppress("DEPRECATION") // The newer clipboard takes a different kind of entry on every platform.
@Composable
private fun BankCard(account: BankAccount) {
    val clipboard = LocalClipboardManager.current
    var copied by remember { mutableStateOf(false) }
    LaunchedEffect(copied) {
        if (copied) {
            delay(4_000)
            copied = false
        }
    }
    WebCard(onClick = null, modifier = Modifier.pageSide()) {
        Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                IconBadge(WebIcons.Payment, size = 48.dp)
                Column(Modifier.weight(1f)) {
                    Text(account.bank, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                    account.holder?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = Grey) }
                }
            }
            SelectionContainer { Text(account.iban, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold) }
            NavyButton(
                stringResource(if (copied) Res.string.web_iban_copied else Res.string.web_iban_copy),
                onClick = { clipboard.setText(AnnotatedString(account.iban.filterNot(Char::isWhitespace))); copied = true },
                icon = if (copied) WebIcons.Check else WebIcons.Document,
                container = if (copied) Color(0xFF0B6B5C) else KestelWebColors.Main,
                modifier = Modifier.semantics { if (copied) liveRegion = LiveRegionMode.Polite },
            )
        }
    }
}
