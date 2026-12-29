package de.opennoodle.gallery.ui.design.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.unit.dp
import de.opennoodle.gallery.ui.design.components.MainColors

/** Sign-in uses solid, monochrome surfaces even when the system theme is light. */
object Brand {
  val ink = Color.Black
  val fieldFill = Color(0xFF141414)
  val fieldFocused = Color(0xFF202020)
  val hairline = Color(0xFF616161)
  val fieldShape = RoundedCornerShape(14.dp)

  /** The logo's five petals, in the order of [de.opennoodle.gallery.ui.design.components.Logo]. */
  val petals = listOf(Color(0xFF4E82F3), Color(0xFF6FC154), Color(0xFFECB32A), Color(0xFFD72D26), Color(0xFFB17DFF))

  val button = MainColors(SolidColor(Color.White), Color.Black)

  val colors = darkColorScheme(
    primary = Color.White,
    onPrimary = ink,
    primaryContainer = fieldFocused,
    onPrimaryContainer = Color.White,
    secondaryContainer = fieldFocused,
    onSecondaryContainer = Color.White,
    background = ink,
    onBackground = Color.White,
    surface = ink,
    onSurface = Color.White,
    onSurfaceVariant = Color(0xFFBDBDBD),
    surfaceContainerLowest = ink,
    surfaceContainerLow = fieldFill,
    surfaceContainer = fieldFill,
    surfaceContainerHigh = fieldFocused,
    surfaceContainerHighest = Color(0xFF303030),
    outline = hairline,
    outlineVariant = Color(0xFF363636),
    inverseSurface = Color.White,
    inverseOnSurface = ink,
    inversePrimary = ink,
    error = Color.White,
    onError = ink,
    errorContainer = fieldFocused,
    onErrorContainer = Color.White,
  )
}

/** The brand's page: [Brand.colors] whatever the theme, the app's shapes and type. */
@Composable
fun BrandTheme(content: @Composable () -> Unit) =
  MaterialTheme(colorScheme = Brand.colors, shapes = GalleryShapes, typography = GalleryTypography, content = content)
