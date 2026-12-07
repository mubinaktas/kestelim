package app.kestelim.ui.components

import androidx.compose.runtime.Composable
import app.kestelim.data.remote.ApiError
import app.kestelim.resources.Res
import app.kestelim.resources.error_network
import app.kestelim.resources.error_server
import app.kestelim.resources.error_unknown
import org.jetbrains.compose.resources.stringResource

/** Turkish text for a failed call; API codes map to text on the phone, not on the server (CLAUDE.md §15). */
@Composable
fun apiErrorMessage(error: ApiError): String = stringResource(
    when (error.kind) {
        ApiError.Kind.NETWORK -> Res.string.error_network
        ApiError.Kind.SERVER -> Res.string.error_server
        ApiError.Kind.UNKNOWN -> Res.string.error_unknown
    },
)
