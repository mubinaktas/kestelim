@file:OptIn(ExperimentalWasmJsInterop::class)

package app.kestelim.web.ui

internal actual fun prefersLessMotion(): Boolean = js("window.matchMedia('(prefers-reduced-motion: reduce)').matches")
