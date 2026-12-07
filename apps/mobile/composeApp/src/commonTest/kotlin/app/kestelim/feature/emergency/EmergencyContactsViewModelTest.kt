package app.kestelim.feature.emergency

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.localinfo.EmergencyContactDto
import app.kestelim.feature.announcement.FakeLocalInfoRepository
import app.kestelim.testing.FakeClock
import app.kestelim.testing.instant
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain

@OptIn(ExperimentalCoroutinesApi::class)
class EmergencyContactsViewModelTest {
    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun contactsAreSortedBySortOrderThenName() {
        val clock = FakeClock(instant("2026-12-08T09:00:00Z"))
        val repo = object : FakeLocalInfoRepository() {
            override suspend fun emergencyContacts() = CachedResult(
                listOf(
                    EmergencyContactDto("b", "UEDAŞ Arıza", "186", "ARIZA", 3),
                    EmergencyContactDto("c", "BUSKİ Arıza", "185", "ARIZA", 3),
                    EmergencyContactDto("a", "Acil Çağrı Merkezi", "112", "ACIL", 1, "AFAD", "2026-12-07T00:00:00.000Z"),
                ),
                clock.now(),
                null,
            )
        }

        val vm = EmergencyContactsViewModel(repo, clock)

        assertEquals(listOf("112", "185", "186"), vm.state.value.content?.map { it.number })
        assertEquals(instant("2026-12-07T00:00:00Z"), vm.state.value.content?.first()?.checkedAt)
    }
}
