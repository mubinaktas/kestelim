package app.kestelim.web.request

import app.kestelim.web.ui.PickedFiles
import app.kestelim.web.ui.ReportFile
import app.kestelim.web.ui.ReportFiles
import app.kestelim.web.ui.ReportViewModel
import app.kestelim.web.ui.SendResult
import app.kestelim.web.ui.mailLink
import app.kestelim.web.ui.webMailLink
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.test.TestScope
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.runTest

class ReportTest {
    private val full = Report("Yol ve kaldırım", "Vanimehmet", "Örnek Sokak", "Kaldırım taşları kırık.", "Örnek Kişi", "")

    @Test
    fun namesWhatIsMissing() {
        assertEquals(emptyList(), full.missing)
        assertEquals(listOf(Report.Field.TOPIC, Report.Field.NEIGHBOURHOOD, Report.Field.TEXT, Report.Field.NAME), Report("", "", "", " kısa ", "", "").missing)
        assertEquals(listOf(Report.Field.PHONE), full.copy(phone = "0224 37").missing)
        assertEquals(emptyList(), full.copy(phone = "0224 000 00 00").missing)
    }

    @Test
    fun writesTheMessage() {
        assertEquals("Yol ve kaldırım – Vanimehmet", full.subject)
        assertEquals(
            "Kestel Belediyesi’ne,\n\nKonu: Yol ve kaldırım\nMahalle: Vanimehmet\nYer tarifi: Örnek Sokak\n\nKaldırım taşları kırık.\n\nEk: 2 fotoğraf, 1 video\n\nAd soyad: Örnek Kişi",
            full.body(photos = 2, videos = 1),
        )
        val plain = full.copy(where = "", phone = "0224 000 00 00").body()
        assertFalse("Ek:" in plain || "Yer tarifi" in plain)
        assertTrue(plain.endsWith("Telefon: 0224 000 00 00"))
        assertFalse("maps" in plain)
        assertTrue("\nHaritadaki yeri: https://www.google.com/maps/search/?api=1&query=40.20080,29.21240\n" in full.copy(spot = "40.20080,29.21240").body())
    }

    @Test
    fun mailLinkKeepsTheTextWhole() {
        val link = mailLink("ornek@example.com", "Çöp & su", "bir\niki")
        assertTrue(link.startsWith("mailto:ornek@example.com?subject="))
        assertFalse(" " in link || "Çöp" in link || "& " in link)
        assertTrue(link.endsWith("bir%0D%0Aiki"))
    }

    @Test
    fun webMailCarriesAddressSubjectAndText() {
        val link = webMailLink("ornek@example.com", "Çöp & su", "bir\niki")
        assertTrue(link.startsWith("https://mail.google.com/mail/?view=cm&fs=1&to=ornek%40example.com&su=%C3%87"), link)
        assertTrue(link.endsWith("&body=bir%0Aiki"), link)
        assertFalse(" " in link)
    }

    private class Fake(val answers: MutableList<PickedFiles>) : ReportFiles {
        val deleted = mutableListOf<ReportFile>()
        val mails = mutableListOf<List<Any>>()
        override val canAttach = true
        override suspend fun pick(max: Int) = answers.removeAt(0)
        override suspend fun photo() = answers.removeAt(0)
        override suspend fun video() = answers.removeAt(0)
        override fun delete(files: List<ReportFile>) { deleted += files }
        override suspend fun read(file: ReportFile): ByteArray? = null
        override suspend fun mail(to: String, subject: String, body: String, files: List<ReportFile>): SendResult { mails += listOf(to, body, files.size); return SendResult.MAIL_OPEN }
    }

    @Test
    fun keepsOnlyWhatFitsInAMail() = runTest {
        val mb = 1024L * 1024
        val small = ReportFile("a", false, mb)
        val film = ReportFile("b", true, 20 * mb)
        val kit = Fake(mutableListOf(PickedFiles.Some(listOf(small, film)), PickedFiles.Some(List(6) { ReportFile("c$it", false, mb) }), PickedFiles.None))
        val model = ReportViewModel(TestScope(UnconfinedTestDispatcher(testScheduler)))
        model.add(kit) { pick(5) }
        assertEquals(listOf(small), model.files.toList())
        assertEquals(listOf(film), kit.deleted)
        assertTrue(model.note != null)
        model.add(kit) { pick(4) }
        assertEquals(Report.MAX_FILES, model.files.size)
        model.add(kit) { photo() }
        assertNull(model.note)
        model.remove(kit, small)
        assertTrue(small in kit.deleted && small !in model.files)
        model.send(kit, full)
        assertEquals(listOf("belediye@kestel.bel.tr", full.body(photos = 4), 4), kit.mails.single())
        assertEquals(SendResult.MAIL_OPEN, model.sent)
    }
}
