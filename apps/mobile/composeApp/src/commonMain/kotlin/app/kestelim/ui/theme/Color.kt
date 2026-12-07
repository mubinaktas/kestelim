package app.kestelim.ui.theme

import androidx.compose.ui.graphics.Color

// Nature-derived palette (CLAUDE.md §7): forest green, earth/terracotta orange, sky blue.
// Replaced by the municipality's corporate colours only after written permission (docs/KARARLAR.md K-012).

// Light
val Forest40 = Color(0xFF2E6B3F)
val Forest90 = Color(0xFFB4F1BC)
val Forest10 = Color(0xFF00210B)
val Earth40 = Color(0xFF9A4F1C)
val Earth90 = Color(0xFFFFDBC9)
val Earth10 = Color(0xFF341000)
val Sky40 = Color(0xFF2F6A8F)
val Sky90 = Color(0xFFC9E6FF)
val Sky10 = Color(0xFF001E2F)
val Error40 = Color(0xFFBA1A1A)
val Error90 = Color(0xFFFFDAD6)
val Neutral99 = Color(0xFFF8FAF5)
val Neutral10 = Color(0xFF191C19)
val NeutralVariant90 = Color(0xFFDCE5DA)
val NeutralVariant30 = Color(0xFF414941)
val NeutralVariant50 = Color(0xFF717970)

// Dark
val Forest80 = Color(0xFF99D4A1)
val Forest20 = Color(0xFF003916)
val Forest30 = Color(0xFF125229)
val Earth80 = Color(0xFFFFB68D)
val Earth20 = Color(0xFF552000)
val Earth30 = Color(0xFF7A3905)
val Sky80 = Color(0xFF9ACCF5)
val Sky20 = Color(0xFF00344D)
val Sky30 = Color(0xFF0B4D6F)
val Error80 = Color(0xFFFFB4AB)
val Error20 = Color(0xFF690005)
val Neutral6 = Color(0xFF111411)
val Neutral90 = Color(0xFFE1E3DE)
val NeutralVariant80 = Color(0xFFC0C9BE)
val NeutralVariant60 = Color(0xFF8A9389)

// Surface tones (Material 3 "surface container" roles). Set explicitly so cards, sheets and the
// navigation bar use the green-tinted neutrals instead of Material's default lavender tones.
val NeutralLowest = Color(0xFFFFFFFF)
val Neutral96 = Color(0xFFF2F4EF)
val Neutral94 = Color(0xFFECEFE9)
val Neutral92 = Color(0xFFE6E9E4)
val Neutral87 = Color(0xFFD8DBD5)
val Neutral20 = Color(0xFF2E312E)
val Neutral95 = Color(0xFFEFF1EC)
val Neutral4 = Color(0xFF0C0F0C)
val Neutral12 = Color(0xFF1D201D)
val Neutral17 = Color(0xFF272B27)
val Neutral22 = Color(0xFF323531)
val Neutral24 = Color(0xFF373A36)
val Error10 = Color(0xFF410002)
val Error30 = Color(0xFF93000A)

// Status tones (light / dark). Material 3 only defines "error"; KESTELİM also needs info,
// success and warning (e.g. "data may be outdated", "resolved"). Text on each container
// meets WCAG AA (≥ 4.5:1), checked by ThemeContrastTest.
val SuccessContainerLight = Color(0xFFD3F0D8)
val OnSuccessContainerLight = Color(0xFF0B3D1A)
val SuccessContainerDark = Color(0xFF1E4D2B)
val OnSuccessContainerDark = Color(0xFFC1EFC9)
val WarningContainerLight = Color(0xFFFFE08A)
val OnWarningContainerLight = Color(0xFF3D2E00)
val WarningContainerDark = Color(0xFF4D3A00)
val OnWarningContainerDark = Color(0xFFFFE08A)

// The home hero keeps dark colours in both themes: its text is always white.
val HeroTop = Sky40
val HeroBottom = Forest40
val OnHero = Color(0xFFFFFFFF)
