package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.web.request.Report
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.datetime.LocalDate

class SentReportsTest {
    private val store = InMemoryKeyValueStore()
    private val cache = JsonCache(store)
    private val day = LocalDate(2026, 12, 1)
    private val report = Report("Yol ve kaldırım", "Vanimehmet", "Örnek Sokak", "Kaldırım taşları kırık.", "Örnek Kişi", "0224 000 00 00", "40.19000,29.21000")

    @Test
    fun keepsNewestFirstAndOnceAcrossRestarts() {
        val reports = SentReports(cache)
        reports.add(report, day)
        reports.add(report, day)
        reports.add(report.copy(topic = "Öneri"), day)
        assertEquals(listOf("Öneri", "Yol ve kaldırım"), SentReports(cache).items.value.map { it.topic })
        assertEquals(2, reports.items.value.map { it.id }.toSet().size)
    }

    @Test
    fun marksAndRemoves() {
        val reports = SentReports(cache)
        reports.add(report, day)
        val id = reports.items.value.single().id
        reports.setDone(id, true)
        assertTrue(SentReports(cache).items.value.single().done)
        // The same trouble again, after the first one was answered, is a new entry.
        reports.add(report, day)
        assertEquals(2, reports.items.value.size)
        reports.remove(id)
        assertFalse(reports.items.value.single().done)
        reports.clear()
        assertEquals(emptyList(), SentReports(cache).items.value)
    }

    @Test
    fun keepsNeitherNameNorNumber() {
        val reports = SentReports(cache)
        reports.add(report, day)
        val kept = reports.items.value.single()
        val all = kept.toString() + kept.reminder("01.12.2026")
        assertFalse("Örnek Kişi" in all || "0224" in all)
    }

    @Test
    fun keepsWhatWasBegunUntilItIsSent() {
        val begun = ReportDraft(report.topic, report.neighbourhood, report.where, report.text, report.spot)
        val reports = SentReports(cache)
        reports.keepDraft(begun)
        assertEquals(begun, SentReports(cache).draft)
        // Handed over: the screen still shows the text, and leaving it must not bring the draft back.
        reports.add(report, day)
        reports.keepDraft(begun)
        assertNull(SentReports(cache).draft)
        // The next one is a draft again; emptied by the user, it goes.
        reports.keepDraft(begun.copy(text = "Lamba yanmıyor."))
        assertEquals("Lamba yanmıyor.", reports.draft?.text)
        reports.keepDraft(ReportDraft(topic = "Öneri", neighbourhood = "Vanimehmet"))
        assertNull(reports.draft)
        reports.keepDraft(begun.copy(text = "Yeni"))
        reports.clear()
        assertNull(reports.draft)
    }

    @Test
    fun countsDaysAndAsks() {
        val reports = SentReports(cache)
        reports.add(report, day)
        val r = reports.items.value.single()
        assertEquals(0, r.daysWaiting(day))
        assertEquals(31, r.daysWaiting(LocalDate(2027, 1, 1)))
        assertEquals(0, r.daysWaiting(LocalDate(2026, 11, 1)))
        assertEquals(
            "Kestel Belediyesi’ne,\n\n01.12.2026 tarihinde aşağıdaki başvuruyu göndermiştim. Sonucu hakkında bilgi verilmesini rica ederim.\n\n" +
                "Konu: Yol ve kaldırım\nMahalle: Vanimehmet\nYer tarifi: Örnek Sokak\nHaritadaki yeri: https://www.google.com/maps/search/?api=1&query=40.19000,29.21000\n\nKaldırım taşları kırık.",
            r.reminder("01.12.2026"),
        )
    }
}
