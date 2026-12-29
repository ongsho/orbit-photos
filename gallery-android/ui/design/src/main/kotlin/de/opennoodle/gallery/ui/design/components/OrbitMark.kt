package de.opennoodle.gallery.ui.design.components

import androidx.compose.foundation.Canvas
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate

@Composable
fun OrbitMark(modifier: Modifier = Modifier) {
  val ink = MaterialTheme.colorScheme.onSurface
  val background = MaterialTheme.colorScheme.surface
  Canvas(modifier) {
    val unit = size.minDimension / 64f
    rotate(-38f) {
      drawOval(ink, Offset(5 * unit, 21 * unit), Size(54 * unit, 22 * unit), style = Stroke(3 * unit))
      drawCircle(ink, 13 * unit)
      drawCircle(background, 6 * unit, Offset(51 * unit, 24 * unit))
      drawCircle(ink, 4 * unit, Offset(51 * unit, 24 * unit))
    }
  }
}
