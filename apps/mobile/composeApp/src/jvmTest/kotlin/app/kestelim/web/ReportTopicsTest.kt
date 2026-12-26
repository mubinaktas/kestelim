package app.kestelim.web

import app.kestelim.web.ui.REPORT_TOPICS
import java.io.File
import kotlin.test.Test
import kotlin.test.assertEquals

class ReportTopicsTest {
    /** The chips are matched to the words of the message by their place in the list. */
    @Test
    fun chipsAndMessageNameTheSameTopics() {
        fun items(folder: String) = Regex("<item>(.*?)</item>").findAll(
            File("src/commonMain/composeResources/$folder/strings.xml").readText().substringAfter("web_report_topics").substringBefore("</string-array>"),
        ).map { it.groupValues[1] }.toList()
        assertEquals(REPORT_TOPICS, items("values"))
        assertEquals(REPORT_TOPICS.size, items("values-en").size)
    }
}
