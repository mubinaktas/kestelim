package app.kestelim.feature.auth

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.R
import app.kestelim.core.PhoneNumbers

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LoginScreen(
    onBack: () -> Unit,
    onLoggedIn: () -> Unit,
    viewModel: LoginViewModel = hiltViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()

    LaunchedEffect(state.completed) {
        if (state.completed) onLoggedIn()
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(stringResource(R.string.login_title)) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = stringResource(R.string.cd_back))
                    }
                },
            )
        },
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp, vertical = 16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            when (state.step) {
                LoginUiState.Step.PHONE -> PhoneStep(
                    state = state,
                    onPhoneChange = viewModel::onPhoneChange,
                    onSubmit = viewModel::submitPhone,
                )
                LoginUiState.Step.CODE -> CodeStep(
                    state = state,
                    onCodeChange = viewModel::onCodeChange,
                    onSubmit = viewModel::submitCode,
                    onResend = viewModel::resendCode,
                    onChangeNumber = viewModel::changeNumber,
                )
            }

            state.errorRes?.let { res ->
                Text(
                    text = stringResource(res),
                    color = MaterialTheme.colorScheme.error,
                    style = MaterialTheme.typography.bodyLarge,
                    // TalkBack reads errors as soon as they appear (CLAUDE.md §9).
                    modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite },
                )
            }
        }
    }
}

@Composable
private fun PhoneStep(state: LoginUiState, onPhoneChange: (String) -> Unit, onSubmit: () -> Unit) {
    Text(stringResource(R.string.login_phone_info), style = MaterialTheme.typography.bodyLarge)
    OutlinedTextField(
        value = state.phoneInput,
        onValueChange = onPhoneChange,
        label = { Text(stringResource(R.string.login_phone_label)) },
        placeholder = { Text(stringResource(R.string.login_phone_placeholder)) },
        singleLine = true,
        isError = state.errorRes != null,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone, imeAction = ImeAction.Done),
        keyboardActions = KeyboardActions(onDone = { onSubmit() }),
        modifier = Modifier.fillMaxWidth(),
    )
    PrimaryButton(text = stringResource(R.string.login_send_code), enabled = state.canSubmitPhone, loading = state.isLoading, onClick = onSubmit)
}

@Composable
private fun CodeStep(
    state: LoginUiState,
    onCodeChange: (String) -> Unit,
    onSubmit: () -> Unit,
    onResend: () -> Unit,
    onChangeNumber: () -> Unit,
) {
    val display = state.phoneE164?.let(PhoneNumbers::formatForDisplay).orEmpty()
    Text(stringResource(R.string.login_code_info, display), style = MaterialTheme.typography.bodyLarge)
    OutlinedTextField(
        value = state.codeInput,
        onValueChange = onCodeChange,
        label = { Text(stringResource(R.string.login_code_label)) },
        singleLine = true,
        isError = state.errorRes != null,
        textStyle = MaterialTheme.typography.headlineMedium,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword, imeAction = ImeAction.Done),
        keyboardActions = KeyboardActions(onDone = { onSubmit() }),
        modifier = Modifier.fillMaxWidth(),
    )
    PrimaryButton(text = stringResource(R.string.login_verify), enabled = state.canSubmitCode, loading = state.isLoading, onClick = onSubmit)
    TextButton(onClick = onResend, enabled = !state.isLoading, modifier = Modifier.heightIn(min = 48.dp)) {
        Text(stringResource(R.string.login_resend))
    }
    TextButton(onClick = onChangeNumber, enabled = !state.isLoading, modifier = Modifier.heightIn(min = 48.dp)) {
        Text(stringResource(R.string.login_change_number))
    }
}

@Composable
private fun PrimaryButton(text: String, enabled: Boolean, loading: Boolean, onClick: () -> Unit) {
    val loadingDescription = stringResource(R.string.cd_loading)
    Button(
        onClick = onClick,
        enabled = enabled,
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 56.dp),
    ) {
        if (loading) {
            CircularProgressIndicator(
                strokeWidth = 2.dp,
                modifier = Modifier
                    .size(24.dp)
                    .semantics { contentDescription = loadingDescription },
            )
        } else {
            Text(text, style = MaterialTheme.typography.titleMedium)
        }
    }
}
