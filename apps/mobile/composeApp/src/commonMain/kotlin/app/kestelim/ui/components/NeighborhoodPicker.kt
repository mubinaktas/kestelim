package app.kestelim.ui.components

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import app.kestelim.data.settings.NeighborhoodRef
import app.kestelim.resources.Res
import app.kestelim.resources.my_neighborhood_choose
import app.kestelim.resources.my_neighborhood_cd
import app.kestelim.ui.theme.Sizes
import org.jetbrains.compose.resources.stringResource

/** "Mahallem" dropdown: a full-width 56dp button that names the current choice (CLAUDE.md §9). */
@Composable
fun NeighborhoodPicker(
    selected: NeighborhoodRef?,
    options: List<NeighborhoodRef>,
    onSelect: (NeighborhoodRef) -> Unit,
    modifier: Modifier = Modifier,
) {
    var expanded by rememberSaveable { mutableStateOf(false) }
    val label = selected?.name ?: stringResource(Res.string.my_neighborhood_choose)
    val cd = stringResource(Res.string.my_neighborhood_cd, label)
    Box(modifier) {
        OutlinedButton(
            onClick = { expanded = true },
            enabled = options.isNotEmpty(),
            modifier = Modifier.fillMaxWidth().heightIn(min = Sizes.buttonHeight).semantics { contentDescription = cd },
        ) {
            Text(label, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
            Icon(Icons.Filled.ArrowDropDown, contentDescription = null)
        }
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            options.forEach { option ->
                DropdownMenuItem(
                    text = { Text(option.name) },
                    onClick = {
                        onSelect(option)
                        expanded = false
                    },
                    modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
                )
            }
        }
    }
}
