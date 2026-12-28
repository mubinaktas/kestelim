package app.kestelim.web.ui

import platform.UIKit.UIAccessibilityIsReduceMotionEnabled

internal actual fun prefersLessMotion(): Boolean = UIAccessibilityIsReduceMotionEnabled()
