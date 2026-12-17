package app.kestelim.feature.lostfound

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.core.PhoneNumbers
import app.kestelim.core.photo.PhotoPickResult
import app.kestelim.core.photo.PhotoPicker
import app.kestelim.core.time.KestelTime
import app.kestelim.data.auth.TokenStore
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.localinfo.NeighborhoodDto
import app.kestelim.data.lostfound.CreateLostFoundBody
import app.kestelim.data.lostfound.LostFoundDetailDto
import app.kestelim.data.lostfound.LostFoundRepository
import app.kestelim.data.lostfound.LostFoundSummaryDto
import app.kestelim.data.lostfound.MyLostFoundDto
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.settings.NeighborhoodRef
import kotlin.time.Clock
import kotlin.time.Instant
import kotlin.uuid.Uuid
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.datetime.LocalDate

data class LostFoundListUiState(
    val kind: LostFoundKind? = null,
    val isLoading: Boolean = true,
    val items: List<LostFoundSummaryDto>? = null,
    val total: Int = 0,
    val page: Int = 1,
    val loadingMore: Boolean = false,
    val moreError: ApiError? = null,
    val now: Instant? = null,
    val offlineSavedAt: Instant? = null,
    val error: ApiError? = null,
) {
    val canLoadMore: Boolean get() = items != null && offlineSavedAt == null && items.size < total
}

/** Kayıp / bulunan panosu (CLAUDE.md §6.7, K-134): newest first, no phone numbers in the list. */
class LostFoundListViewModel(private val repository: LostFoundRepository, private val clock: Clock) : ViewModel() {
    private val _state = MutableStateFlow(LostFoundListUiState())
    val state: StateFlow<LostFoundListUiState> = _state.asStateFlow()
    private var job: Job? = null

    init {
        refresh()
    }

    fun setKind(kind: LostFoundKind?) {
        if (_state.value.kind == kind) return
        _state.update { LostFoundListUiState(kind = kind) }
        refresh()
    }

    fun refresh() {
        job?.cancel()
        _state.update { it.copy(isLoading = true, error = null, moreError = null) }
        job = viewModelScope.launch {
            val r = repository.list(_state.value.kind?.name, 1)
            val now = clock.now()
            val page = r.value
            _state.update {
                if (page == null) {
                    it.copy(isLoading = false, now = now, error = r.error ?: ApiError(ApiError.Kind.UNKNOWN))
                } else {
                    it.copy(
                        isLoading = false,
                        now = now,
                        items = page.items,
                        total = page.total,
                        page = 1,
                        offlineSavedAt = if (r.isFromCache) r.savedAt else null,
                        error = null,
                    )
                }
            }
        }
    }

    fun loadMore() {
        val s = _state.value
        if (!s.canLoadMore || s.loadingMore) return
        _state.update { it.copy(loadingMore = true, moreError = null) }
        viewModelScope.launch {
            val r = repository.list(s.kind?.name, s.page + 1)
            _state.update {
                val page = r.value
                if (page == null) {
                    it.copy(loadingMore = false, moreError = r.error ?: ApiError(ApiError.Kind.UNKNOWN))
                } else {
                    val seen = it.items.orEmpty().map { i -> i.id }.toSet()
                    it.copy(
                        loadingMore = false,
                        items = it.items.orEmpty() + page.items.filter { i -> i.id !in seen },
                        total = page.total,
                        page = s.page + 1,
                    )
                }
            }
        }
    }
}

data class LostFoundDetailUiState(
    val isLoading: Boolean = true,
    val item: LostFoundDetailDto? = null,
    val error: ApiError? = null,
    val loggedIn: Boolean = false,
    val phone: String? = null,
    val contactLoading: Boolean = false,
    val contactError: ApiError? = null,
)

class LostFoundDetailViewModel(
    private val repository: LostFoundRepository,
    tokenStore: TokenStore,
    private val id: String,
) : ViewModel() {
    private val _state = MutableStateFlow(LostFoundDetailUiState())
    val state: StateFlow<LostFoundDetailUiState> = _state.asStateFlow()

    init {
        refresh()
        viewModelScope.launch {
            tokenStore.isLoggedIn.collect { loggedIn -> _state.update { it.copy(loggedIn = loggedIn, phone = it.phone.takeIf { loggedIn }) } }
        }
    }

    fun refresh() {
        _state.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            when (val r = repository.detail(id)) {
                is ApiResult.Success -> _state.update { it.copy(isLoading = false, item = r.value) }
                is ApiResult.Failure -> _state.update { it.copy(isLoading = false, error = r.error) }
            }
        }
    }

    /** The owner's number is fetched only when asked, only with a session (K-088). */
    fun revealPhone() {
        val s = _state.value
        if (!s.loggedIn || s.contactLoading || s.phone != null) return
        _state.update { it.copy(contactLoading = true, contactError = null) }
        viewModelScope.launch {
            when (val r = repository.contact(id)) {
                is ApiResult.Success -> _state.update { it.copy(contactLoading = false, phone = r.value.phone) }
                is ApiResult.Failure -> _state.update { it.copy(contactLoading = false, contactError = r.error) }
            }
        }
    }
}

enum class LostFoundField { KIND, CATEGORY, TITLE, DESCRIPTION, PHONE }

data class LostFoundFormUiState(
    val loggedIn: Boolean = false,
    val kind: LostFoundKind? = null,
    val category: LostFoundCategory? = null,
    val title: String = "",
    val description: String = "",
    val eventDate: LocalDate,
    val days: List<LocalDate>,
    val neighborhood: NeighborhoodRef? = null,
    val options: List<NeighborhoodRef> = emptyList(),
    val placeText: String = "",
    val phone: String = "",
    val photos: List<ByteArray> = emptyList(),
    val photoNotice: PhotoPickResult? = null,
    val showErrors: Boolean = false,
    val submitting: Boolean = false,
    val sent: MyLostFoundDto? = null,
    val error: ApiError? = null,
) {
    val invalid: Set<LostFoundField>
        get() = buildSet {
            if (kind == null) add(LostFoundField.KIND)
            if (category == null) add(LostFoundField.CATEGORY)
            if (title.trim().length !in LostFoundRules.TITLE_MIN..LostFoundRules.TITLE_MAX) add(LostFoundField.TITLE)
            if (description.trim().length !in LostFoundRules.DESCRIPTION_MIN..LostFoundRules.DESCRIPTION_MAX) add(LostFoundField.DESCRIPTION)
            if (phone.isNotBlank() && PhoneNumbers.normalizeTrMobile(phone) == null) add(LostFoundField.PHONE)
        }
}

@OptIn(kotlin.uuid.ExperimentalUuidApi::class)
/** "İlan ver" (K-134): login required; the same Idempotency-Key is reused until the post is accepted. */
class LostFoundFormViewModel(
    private val repository: LostFoundRepository,
    tokenStore: TokenStore,
    private val loadNeighborhoods: suspend () -> CachedResult<List<NeighborhoodDto>>,
    myNeighborhood: NeighborhoodRef?,
    clock: Clock,
    private val newKey: () -> String = { Uuid.random().toString() },
) : ViewModel() {
    private val today = KestelTime.date(clock.now())
    private val _state = MutableStateFlow(
        LostFoundFormUiState(eventDate = today, days = LostFoundRules.eventDays(today), neighborhood = myNeighborhood),
    )
    val state: StateFlow<LostFoundFormUiState> = _state.asStateFlow()
    private var key: String? = null

    init {
        viewModelScope.launch { tokenStore.isLoggedIn.collect { l -> _state.update { it.copy(loggedIn = l) } } }
        viewModelScope.launch {
            val options = loadNeighborhoods().value.orEmpty().map { NeighborhoodRef(it.id, it.name) }
            _state.update { it.copy(options = options) }
        }
    }

    private fun edit(block: (LostFoundFormUiState) -> LostFoundFormUiState) {
        if (_state.value.submitting || _state.value.sent != null) return
        _state.update { block(it).copy(error = null) }
    }

    fun setKind(v: LostFoundKind) = edit { it.copy(kind = v) }
    fun setCategory(v: LostFoundCategory) = edit { it.copy(category = v) }
    fun setTitle(v: String) = edit { it.copy(title = v.take(LostFoundRules.TITLE_MAX)) }
    fun setDescription(v: String) = edit { it.copy(description = v.take(LostFoundRules.DESCRIPTION_MAX)) }
    fun setEventDate(v: LocalDate) = edit { if (v in it.days) it.copy(eventDate = v) else it }
    fun setNeighborhood(v: NeighborhoodRef) = edit { it.copy(neighborhood = v) }
    fun setPlace(v: String) = edit { it.copy(placeText = v.take(LostFoundRules.PLACE_MAX)) }
    fun setPhone(v: String) = edit { it.copy(phone = v.take(20)) }
    fun removePhoto(index: Int) = edit { it.copy(photos = it.photos.filterIndexed { i, _ -> i != index }) }

    fun addPhotos(picker: PhotoPicker, camera: Boolean) {
        val room = LostFoundRules.MAX_PHOTOS - _state.value.photos.size
        if (room <= 0) return
        viewModelScope.launch {
            val result = if (camera) picker.takePhoto() else picker.pickFromGallery(room)
            edit {
                when (result) {
                    is PhotoPickResult.Picked -> it.copy(
                        photos = (it.photos + result.photos).take(LostFoundRules.MAX_PHOTOS),
                        photoNotice = result.takeIf { r -> r.failed > 0 },
                    )
                    PhotoPickResult.Cancelled -> it.copy(photoNotice = null)
                    else -> it.copy(photoNotice = result)
                }
            }
        }
    }

    fun submit() {
        val s = _state.value
        if (!s.loggedIn || s.submitting || s.sent != null) return
        if (s.invalid.isNotEmpty()) {
            _state.update { it.copy(showErrors = true) }
            return
        }
        val body = CreateLostFoundBody(
            kind = s.kind!!.name,
            category = s.category!!.name,
            title = s.title.trim(),
            description = s.description.trim(),
            eventDate = s.eventDate.toString(),
            neighborhoodId = s.neighborhood?.id,
            placeText = s.placeText.trim().ifEmpty { null },
            contactPhone = s.phone.takeIf { it.isNotBlank() }?.let(PhoneNumbers::normalizeTrMobile),
        )
        val idempotencyKey = key ?: newKey().also { key = it }
        _state.update { it.copy(submitting = true, error = null) }
        viewModelScope.launch {
            when (val r = repository.create(body, idempotencyKey, s.photos)) {
                is ApiResult.Success -> _state.update { it.copy(submitting = false, sent = r.value) }
                is ApiResult.Failure -> _state.update { it.copy(submitting = false, error = r.error) }
            }
        }
    }
}

data class MyLostFoundUiState(
    val loggedIn: Boolean = false,
    val isLoading: Boolean = false,
    val items: List<MyLostFoundDto>? = null,
    val error: ApiError? = null,
    val closingId: String? = null,
    val closeError: ApiError? = null,
    /** Waiting for "Emin misiniz?" (CLAUDE.md §9): post id and whether it is "resolved". */
    val pendingClose: Pair<String, Boolean>? = null,
)

class MyLostFoundViewModel(private val repository: LostFoundRepository, tokenStore: TokenStore) : ViewModel() {
    private val _state = MutableStateFlow(MyLostFoundUiState())
    val state: StateFlow<MyLostFoundUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            tokenStore.isLoggedIn.collect { loggedIn ->
                _state.value = MyLostFoundUiState(loggedIn = loggedIn)
                if (loggedIn) refresh()
            }
        }
    }

    fun refresh() {
        if (!_state.value.loggedIn) return
        _state.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            when (val r = repository.mine()) {
                is ApiResult.Success -> _state.update { it.copy(isLoading = false, items = r.value) }
                is ApiResult.Failure -> _state.update { it.copy(isLoading = false, error = r.error) }
            }
        }
    }

    /** [resolved]: "Eşyaya kavuştum / sahibine ulaştı"; otherwise "Vazgeçtim". Asks first: photos and phone are deleted. */
    fun askClose(id: String, resolved: Boolean) {
        if (_state.value.closingId == null) _state.update { it.copy(pendingClose = id to resolved) }
    }

    fun dismissClose() = _state.update { it.copy(pendingClose = null) }

    fun confirmClose() {
        val (id, resolved) = _state.value.pendingClose ?: return
        if (_state.value.closingId != null) return
        _state.update { it.copy(pendingClose = null, closingId = id, closeError = null) }
        viewModelScope.launch {
            when (val r = repository.close(id, if (resolved) "RESOLVED" else "WITHDRAWN")) {
                is ApiResult.Success -> _state.update { s ->
                    s.copy(closingId = null, items = s.items?.map { if (it.id == id) r.value else it })
                }
                is ApiResult.Failure -> {
                    _state.update { it.copy(closingId = null, closeError = r.error) }
                    // Already closed elsewhere: show the real state.
                    if (r.error.code == "LOST_FOUND_CLOSED") refresh()
                }
            }
        }
    }
}
