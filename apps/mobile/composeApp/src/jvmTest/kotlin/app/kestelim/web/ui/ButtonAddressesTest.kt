package app.kestelim.web.ui

import java.io.File
import kotlin.test.Test
import kotlin.test.assertTrue

/**
 * The in-app browser opens nothing for an address that is not on its list, and says nothing either: two buttons did nothing
 * for that reason (K-242). So every address the screens' buttons name is looked up here.
 */
class ButtonAddressesTest {
    private val sources = File("src/commonMain/kotlin/app/kestelim/web").walk().filter { it.extension == "kt" }.map { it.readText() }.toList()
    private val constants = Regex("""const val (\w+) = "([^"]*)"""").let { r ->
        sources.flatMap { text -> r.findAll(text).map { it.groupValues[1] to it.groupValues[2] } }.groupBy({ it.first }, { it.second })
    }

    /** The values a constant can have; the same name in two files gives both. */
    private fun resolve(name: String): List<String> = constants[name].orEmpty().flatMap(::fill)

    private fun fill(value: String): List<String> {
        val inner = Regex("""\$(\w+)""").find(value) ?: return listOf(value)
        return resolve(inner.groupValues[1]).flatMap { fill(value.replaceFirst(inner.value, it)) }
    }

    @Test
    fun everyButtonOpensAnAddressTheBrowserAccepts() {
        // "browser.open(X)" and the lists of forms, whose rows name their address as a constant.
        val named = sources.flatMap { text ->
            Regex("""browser\.open\((?:\w+\.)?([A-Z][A-Z_]+)\)""").findAll(text).map { it.groupValues[1] } +
                Regex("""(?:ExternalSites|SportsPages)\.([A-Z][A-Z_]+)\b""").findAll(text).map { it.groupValues[1] }
        }.toSet() - "FACEBOOK" - "X"
        assertTrue(named.size > 40, "only ${named.size} addresses found")
        val dead = named.flatMap { n -> resolve(n).filter { it.startsWith("https://") && !ExternalSites.isAllowed(it) }.map { "$n = $it" } }
        assertTrue(dead.isEmpty(), "buttons that would do nothing: $dead")
    }
}
