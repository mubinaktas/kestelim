package app.kestelim.feature.profile

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.kestelim.data.auth.AuthRepository
import app.kestelim.data.auth.TokenStore
import app.kestelim.resources.Res
import app.kestelim.resources.independent_app_notice
import app.kestelim.resources.nav_profile
import app.kestelim.resources.profile_logged_in
import app.kestelim.resources.profile_logged_out
import app.kestelim.resources.profile_login
import app.kestelim.resources.profile_logout
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import org.jetbrains.compose.resources.stringResource

class ProfileViewModel(
    tokenStore: TokenStore,
    private val authRepository: AuthRepository,
) : ViewModel() {
    val isLoggedIn: StateFlow<Boolean> = tokenStore.isLoggedIn

    fun logout() {
        viewModelScope.launch { authRepository.logout() }
    }
}

@Composable
fun ProfileScreen(
    viewModel: ProfileViewModel,
    onLoginClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val loggedIn by viewModel.isLoggedIn.collectAsStateWithLifecycle()

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(24.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Text(
            stringResource(Res.string.nav_profile),
            style = MaterialTheme.typography.headlineMedium,
            modifier = Modifier.semantics { heading() },
        )
        if (loggedIn) {
            Text(stringResource(Res.string.profile_logged_in), style = MaterialTheme.typography.bodyLarge)
            OutlinedButton(
                onClick = viewModel::logout,
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 56.dp),
            ) { Text(stringResource(Res.string.profile_logout)) }
        } else {
            Text(stringResource(Res.string.profile_logged_out), style = MaterialTheme.typography.bodyLarge)
            Button(
                onClick = onLoginClick,
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 56.dp),
            ) { Text(stringResource(Res.string.profile_login), style = MaterialTheme.typography.titleMedium) }
        }
        // Positioning rule: never look like the municipality's official app (CLAUDE.md §7, §12).
        Text(
            stringResource(Res.string.independent_app_notice),
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}
