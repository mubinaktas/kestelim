package app.kestelim.a11y

import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.SemanticsNodeInteractionsProvider
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import kotlin.test.fail

/**
 * Automated part of the accessibility audit (CLAUDE.md §9, K-095). For every node a TalkBack /
 * VoiceOver user can activate (click, toggle, select):
 *  1. it has something to read out: text, content description or state description;
 *  2. its touch area is at least 48dp × 48dp (Android guideline; iOS asks 44pt, so 48 covers both).
 * Decorative icons (contentDescription = null) inside a labelled button are fine: the merged node is
 * what the screen reader announces.
 */
fun SemanticsNodeInteractionsProvider.assertAccessible(density: Density) {
    val problems = mutableListOf<String>()
    val minPx = with(density) { 48.dp.toPx() } - 0.5f
    onRoot().fetchSemanticsNode().walk { node ->
        if (node.config.getOrNull(SemanticsActions.OnClick) == null) return@walk
        if (node.config.getOrNull(SemanticsProperties.Disabled) != null) return@walk
        val label = node.spokenLabel()
        if (label.isBlank()) problems += "Clickable node #${node.id} has no text or content description"
        // Layout size: on-screen bounds are clipped to 0 for nodes scrolled out of view, and Compose's
        // touchBoundsInRoot pretends small targets are 48dp (it extends them only when there is room).
        val w0 = node.size.width.toFloat()
        val h0 = node.size.height.toFloat()
        if (w0 < minPx || h0 < minPx) {
            val w = with(density) { w0.toDp() }
            val h = with(density) { h0.toDp() }
            problems += "\"$label\" touch area is $w × $h (needs ≥ 48dp × 48dp)"
        }
    }
    if (problems.isNotEmpty()) fail("Accessibility problems:\n - " + problems.joinToString("\n - "))
}

/** Number of activatable nodes, so a test can make sure it audited something real. */
fun SemanticsNodeInteractionsProvider.clickableCount(): Int {
    var n = 0
    onRoot().fetchSemanticsNode().walk { if (it.config.getOrNull(SemanticsActions.OnClick) != null) n++ }
    return n
}

private fun SemanticsNode.spokenLabel(): String = listOfNotNull(
    config.getOrNull(SemanticsProperties.ContentDescription)?.joinToString(" "),
    config.getOrNull(SemanticsProperties.Text)?.joinToString(" ") { it.text },
    config.getOrNull(SemanticsProperties.StateDescription),
).joinToString(" ").trim()

private fun SemanticsNode.walk(visit: (SemanticsNode) -> Unit) {
    visit(this)
    children.forEach { it.walk(visit) }
}
