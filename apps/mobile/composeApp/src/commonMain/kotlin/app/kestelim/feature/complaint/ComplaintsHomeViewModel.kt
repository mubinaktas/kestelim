package app.kestelim.feature.complaint

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.data.complaint.ComplaintRepository
import app.kestelim.data.complaint.PendingComplaint
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class ComplaintsHomeUiState(
    val pending: List<PendingComplaint> = emptyList(),
    val isSending: Boolean = false,
    /** Tracking numbers of waiting complaints that just went out. */
    val justSent: List<String> = emptyList(),
)

class ComplaintsHomeViewModel(private val repository: ComplaintRepository) : ViewModel() {

    private val _state = MutableStateFlow(ComplaintsHomeUiState(pending = repository.pending()))
    val state: StateFlow<ComplaintsHomeUiState> = _state.asStateFlow()

    /** Called when the tab is shown and by "Şimdi gönder" (K-054). */
    fun sendPending() {
        if (_state.value.isSending) return
        _state.update { it.copy(pending = repository.pending()) }
        if (_state.value.pending.none { it.rejectedCode == null }) return
        _state.update { it.copy(isSending = true) }
        viewModelScope.launch {
            val result = repository.flushPending()
            _state.update {
                it.copy(
                    isSending = false,
                    pending = repository.pending(),
                    justSent = it.justSent + result.sent.map { d -> d.complaint.trackingNo },
                )
            }
        }
    }

    fun discard(key: String) {
        repository.discardPending(key)
        _state.update { it.copy(pending = repository.pending()) }
    }
}
