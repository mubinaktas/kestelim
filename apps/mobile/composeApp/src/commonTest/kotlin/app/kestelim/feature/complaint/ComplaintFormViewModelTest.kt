package app.kestelim.feature.complaint

import app.kestelim.core.photo.PhotoPickResult
import app.kestelim.core.photo.PhotoPicker
import app.kestelim.core.photo.PhotoRules
import app.kestelim.core.photo.TestJpeg
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.complaint.CategoryDto
import app.kestelim.data.complaint.CategoryListDto
import app.kestelim.data.complaint.CategoryRedirectDto
import app.kestelim.data.complaint.ComplaintDetailDto
import app.kestelim.data.complaint.ComplaintPageDto
import app.kestelim.data.complaint.ComplaintRepository
import app.kestelim.data.complaint.CreateComplaintBody
import app.kestelim.data.complaint.FlushResult
import app.kestelim.data.complaint.PendingComplaint
import app.kestelim.data.complaint.SimilarComplaintDto
import app.kestelim.data.complaint.SubmitOutcome
import app.kestelim.data.complaint.SupportResultDto
import app.kestelim.core.location.GeoPoint
import app.kestelim.core.location.LocationProvider
import app.kestelim.core.location.LocationResult
import app.kestelim.data.complaint.detailJson
import app.kestelim.data.network.ApiJson
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertNull
import kotlin.test.assertContentEquals
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain

internal val LIGHTING = CategoryDto("cat1", "lighting", "[ÖRNEK] Aydınlatma")
internal val ELECTRICITY = CategoryDto("cat2", "power", "[ÖRNEK] Elektrik arızası", redirect = CategoryRedirectDto("[ÖRNEK] Kurum", "186", null))

internal fun detailDto(trackingNo: String = "KST-2026-000123", status: String = "RECEIVED", canRate: Boolean = false, canReopen: Boolean = false) =
    ApiJson.decodeFromString(ComplaintDetailDto.serializer(), detailJson(trackingNo, status, canRate, canReopen))

internal open class FakeComplaintRepository : ComplaintRepository {
    val submissions = mutableListOf<Pair<CreateComplaintBody, String>>()
    val submittedPhotos = mutableListOf<List<ByteArray>>()
    var outcome: SubmitOutcome = SubmitOutcome.Sent(detailDto())
    val outbox = mutableListOf<PendingComplaint>()
    var flushSends = false

    override suspend fun categories() = CachedResult(CategoryListDto("[ÖRNEK] Acil durumda 112", listOf(LIGHTING, ELECTRICITY)), null, null)
    override suspend fun submit(body: CreateComplaintBody, key: String, photos: List<ByteArray>): SubmitOutcome {
        submissions += body to key
        submittedPhotos += photos
        return outcome
    }
    override fun pending(): List<PendingComplaint> = outbox.toList()
    override fun discardPending(key: String) {
        outbox.removeAll { it.key == key }
    }
    override suspend fun flushPending(): FlushResult {
        if (!flushSends) return FlushResult(emptyList(), outbox.size)
        val sent = outbox.filter { it.rejectedCode == null }.map { detailDto("KST-2026-0009" + it.key.takeLast(2)) }
        outbox.removeAll { it.rejectedCode == null }
        return FlushResult(sent, outbox.size)
    }
    var similarItems: List<SimilarComplaintDto> = emptyList()
    val similarQueries = mutableListOf<Triple<String, Double, Double>>()
    override suspend fun similar(categoryId: String, lat: Double, lng: Double): ApiResult<List<SimilarComplaintDto>> {
        similarQueries += Triple(categoryId, lat, lng)
        return ApiResult.Success(similarItems)
    }
    override suspend fun support(id: String): ApiResult<SupportResultDto> = ApiResult.Success(SupportResultDto(supportCount = 4, alreadySupported = false))
    override suspend fun mine(page: Int): ApiResult<ComplaintPageDto> = ApiResult.Success(ComplaintPageDto(emptyList(), 0, 1, 20))
    override suspend fun detail(trackingNo: String): ApiResult<ComplaintDetailDto> = ApiResult.Success(detailDto(trackingNo))
    override suspend fun comment(id: String, text: String): ApiResult<ComplaintDetailDto> = ApiResult.Success(detailDto())
    override suspend fun rate(id: String, score: Int, note: String?): ApiResult<ComplaintDetailDto> = ApiResult.Success(detailDto(status = "CLOSED"))
    override suspend fun reopen(id: String, reason: String): ApiResult<ComplaintDetailDto> = ApiResult.Success(detailDto(status = "REOPENED"))
}

@OptIn(ExperimentalCoroutinesApi::class)
class ComplaintFormViewModelTest {
    private val repo = FakeComplaintRepository()
    private var keys = 0
    private val vm by lazy { ComplaintFormViewModel(repo, newKey = { "key-${++keys}" }) }

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    private fun fill() {
        vm.selectCategory(LIGHTING)
        vm.onTitle("Lamba yanmıyor")
        vm.onDescription("Okul önündeki sokak lambası iki gündür yanmıyor.")
    }

    @Test
    fun invalidFormShowsErrorsAndSendsNothing() {
        vm.onTitle("ab")
        vm.submit()

        val s = vm.state.value
        assertTrue(s.categoryMissing && s.titleInvalid && s.descriptionInvalid)
        assertTrue(repo.submissions.isEmpty())
    }

    @Test
    fun validFormIsSentAndShowsTheTrackingNumber() {
        fill()
        vm.setKind(ComplaintKind.REQUEST)
        vm.onAddress("  ")
        vm.submit()

        val (body, key) = repo.submissions.single()
        assertEquals("REQUEST", body.kind)
        assertEquals(null, body.addressText, "blank address is not sent")
        assertEquals("key-1", key)
        assertEquals("KST-2026-000123", vm.state.value.sentTrackingNo)
    }

    @Test
    fun otherAgencyTopicShowsWhoToCallInsteadOfSending() {
        fill()
        vm.selectCategory(ELECTRICITY)
        assertTrue(vm.state.value.isRedirected)

        vm.submit()

        assertTrue(repo.submissions.isEmpty())
        assertFalse(vm.state.value.isFinished)
    }

    @Test
    fun offlineSubmissionIsQueuedAndSaidSo() {
        repo.outcome = SubmitOutcome.Queued
        fill()
        vm.submit()

        assertTrue(vm.state.value.queued)
        vm.submit()
        assertEquals(1, repo.submissions.size, "a finished form cannot be sent twice")
    }

    @Test
    fun loginProblemKeepsTheTextAndUsesANewKeyNextTime() {
        repo.outcome = SubmitOutcome.Rejected(ApiError(ApiError.Kind.SERVER, ApiError.UNAUTHENTICATED))
        fill()
        vm.submit()

        assertEquals(ComplaintProblem.LOGIN, vm.state.value.problem)
        assertEquals("Lamba yanmıyor", vm.state.value.title)

        repo.outcome = SubmitOutcome.Sent(detailDto())
        vm.submit()
        assertEquals(listOf("key-1", "key-2"), repo.submissions.map { it.second })
    }

    @Test
    fun locationIsSentAndNearbySimilarComplaintsAreShown() {
        repo.similarItems = listOf(SimilarComplaintDto("s1", "[ÖRNEK] Aydınlatma", "IN_PROGRESS", 120, 3, "2026-12-07T07:00:00.000Z"))
        fill()
        vm.useLocation { LocationResult.Found(GeoPoint(40.2, 29.2)) }

        assertEquals(listOf(Triple("cat1", 40.2, 29.2)), repo.similarQueries)
        assertEquals("s1", vm.state.value.similar.single().id)

        vm.support("s1")
        val supported = vm.state.value.similar.single()
        assertTrue(supported.supportedByMe)
        assertEquals(4, supported.supportCount)

        vm.submit()
        val body = repo.submissions.single().first
        assertEquals(40.2, body.lat)
        assertEquals(29.2, body.lng)
    }

    @Test
    fun deniedLocationKeepsTheFormUsableWithoutCoordinates() {
        fill()
        vm.useLocation(LocationProvider { LocationResult.Denied })

        assertEquals(LocationResult.Denied, vm.state.value.locationResult)
        assertEquals(null, vm.state.value.location)
        assertTrue(repo.similarQueries.isEmpty())

        vm.submit()
        assertEquals(null, repo.submissions.single().first.lat)
    }

    @Test
    fun removingTheLocationClearsSimilarSuggestions() {
        repo.similarItems = listOf(SimilarComplaintDto("s1", "[ÖRNEK] Aydınlatma", "RECEIVED", 40, 0, "2026-12-07T07:00:00.000Z"))
        fill()
        vm.useLocation { LocationResult.Found(GeoPoint(40.2, 29.2)) }
        assertEquals(1, vm.state.value.similar.size)

        vm.clearLocation()

        assertTrue(vm.state.value.similar.isEmpty())
        assertEquals(null, vm.state.value.location)
    }

    private class FakePhotoPicker(var next: PhotoPickResult) : PhotoPicker {
        val galleryRequests = mutableListOf<Int>()
        override suspend fun pickFromGallery(maxCount: Int): PhotoPickResult {
            galleryRequests += maxCount
            return next
        }
        override suspend fun takePhoto(): PhotoPickResult = next
    }

    @Test
    fun photosAreStrippedOfExifAndSentWithTheComplaint() {
        fill()
        val picker = FakePhotoPicker(PhotoPickResult.Picked(listOf(TestJpeg.withMetadata(), TestJpeg.clean())))

        vm.pickPhotos(picker)
        assertEquals(listOf(5), picker.galleryRequests, "asks for as many as are still allowed")
        assertEquals(2, vm.state.value.photos.size)
        vm.submit()

        val sent = repo.submittedPhotos.single()
        assertEquals(2, sent.size)
        sent.forEach { assertContentEquals(TestJpeg.clean(), it, "no EXIF/GPS leaves the phone") }
    }

    @Test
    fun atMostFivePhotosAndTheRestIsSaid() {
        val picker = FakePhotoPicker(PhotoPickResult.Picked(List(4) { TestJpeg.clean() }))
        vm.pickPhotos(picker)
        vm.takePhoto(picker)

        assertEquals(PhotoRules.MAX_PHOTOS, vm.state.value.photos.size)
        assertEquals(PhotoNotice.LIMIT, vm.state.value.photoNotice)

        vm.pickPhotos(picker)
        assertEquals(listOf(5), picker.galleryRequests, "no picker opens when the form is full")
        assertEquals(PhotoNotice.LIMIT, vm.state.value.photoNotice)

        vm.removePhoto(vm.state.value.photos.first().id)
        assertEquals(4, vm.state.value.photos.size)
        assertNull(vm.state.value.photoNotice)
    }

    @Test
    fun brokenFilesAreLeftOutAndSaid() {
        vm.pickPhotos(FakePhotoPicker(PhotoPickResult.Picked(listOf("not a jpeg".encodeToByteArray(), TestJpeg.clean()), failed = 1)))

        assertEquals(1, vm.state.value.photos.size)
        assertEquals(PhotoNotice.SOME_FAILED, vm.state.value.photoNotice)
    }

    @Test
    fun deniedCameraKeepsTheFormUsable() {
        vm.takePhoto(FakePhotoPicker(PhotoPickResult.Denied))
        assertEquals(PhotoNotice.DENIED, vm.state.value.photoNotice)
        vm.takePhoto(FakePhotoPicker(PhotoPickResult.Unavailable))
        assertEquals(PhotoNotice.NO_CAMERA, vm.state.value.photoNotice)
        vm.pickPhotos(FakePhotoPicker(PhotoPickResult.Cancelled))
        assertNull(vm.state.value.photoNotice)
        assertFalse(vm.state.value.isPickingPhoto)

        fill()
        vm.submit()
        assertEquals(emptyList(), repo.submittedPhotos.single())
    }

    @Test
    fun serverNotStoringThePhotosIsShownWithTheTrackingNumber() {
        repo.outcome = SubmitOutcome.Sent(detailDto().copy(photoUploadFailed = true))
        fill()
        vm.pickPhotos(FakePhotoPicker(PhotoPickResult.Picked(listOf(TestJpeg.clean()))))
        vm.submit()

        assertEquals("KST-2026-000123", vm.state.value.sentTrackingNo)
        assertTrue(vm.state.value.photosNotSaved)
    }
}

@OptIn(ExperimentalCoroutinesApi::class)
class ComplaintsHomeViewModelTest {
    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun visitingTheTabSendsWaitingComplaints() {
        val body = CreateComplaintBody("COMPLAINT", "cat1", "[ÖRNEK] Başlık", "[ÖRNEK] Açıklama metni")
        val repo = FakeComplaintRepository().apply {
            outbox += PendingComplaint("k01", body, 0)
            outbox += PendingComplaint("k02", body, 0, rejectedCode = "COMPLAINT_RATE_LIMITED")
            flushSends = true
        }
        val vm = ComplaintsHomeViewModel(repo)
        assertEquals(2, vm.state.value.pending.size)

        vm.sendPending()

        assertEquals(listOf("KST-2026-000901"), vm.state.value.justSent)
        assertEquals(listOf("k02"), vm.state.value.pending.map { it.key }, "refused one stays until the user deletes it")

        vm.discard("k02")
        assertTrue(vm.state.value.pending.isEmpty())
    }
}
