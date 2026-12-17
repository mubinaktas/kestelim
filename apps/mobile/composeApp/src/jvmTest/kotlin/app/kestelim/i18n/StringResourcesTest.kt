package app.kestelim.i18n

import java.io.File
import kotlin.test.Test
import kotlin.test.assertTrue
import kotlin.test.fail

/**
 * Translations stay consistent with the Turkish source (K-135): every translated key exists in
 * values/strings.xml and uses exactly the same placeholders, so a translation can never crash
 * formatting or show a different number in the wrong slot.
 */
class StringResourcesTest {
    private val resources = File("src/commonMain/composeResources")
    private val entry = Regex("""<string name="([a-z0-9_]+)">(.*?)</string>""", RegexOption.DOT_MATCHES_ALL)
    private val placeholder = Regex("""%(\d+)\$[sd]""")

    private fun read(dir: String): Map<String, String> =
        entry.findAll(File(resources, "$dir/strings.xml").readText()).associate { it.groupValues[1] to it.groupValues[2] }

    @Test
    fun translationsMatchTheTurkishKeysAndPlaceholders() {
        val base = read("values")
        val locales = resources.listFiles().orEmpty().filter { it.name.startsWith("values-") }
        assertTrue(locales.isNotEmpty(), "at least the English skeleton exists")
        val problems = mutableListOf<String>()
        for (dir in locales) {
            for ((key, text) in read(dir.name)) {
                val source = base[key]
                if (source == null) {
                    problems += "${dir.name}: '$key' is not in values/strings.xml"
                    continue
                }
                val want = placeholder.findAll(source).map { it.value }.toSortedSet()
                val got = placeholder.findAll(text).map { it.value }.toSortedSet()
                if (want != got) problems += "${dir.name}: '$key' placeholders $got, Turkish has $want"
            }
        }
        if (problems.isNotEmpty()) fail(problems.joinToString("\n"))
    }

    @Test
    fun turkishKeysAreUnique() {
        val names = entry.findAll(File(resources, "values/strings.xml").readText()).map { it.groupValues[1] }.toList()
        val dupes = names.groupingBy { it }.eachCount().filterValues { it > 1 }.keys
        assertTrue(dupes.isEmpty(), "duplicate keys: $dupes")
    }
}
