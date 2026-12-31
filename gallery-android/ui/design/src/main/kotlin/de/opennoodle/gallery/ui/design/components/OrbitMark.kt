package de.opennoodle.gallery.ui.design.components

import androidx.compose.foundation.Canvas
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.Color
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate

@Composable
fun OrbitMark(modifier: Modifier = Modifier) {
  Canvas(modifier) {
    val unit = size.minDimension / 64f
    drawRoundRect(Color(0xFF123667), cornerRadius = CornerRadius(17 * unit))
    rotate(-38f) {
      drawOval(Color(0xFF71CEFF), Offset(5 * unit, 21 * unit), Size(54 * unit, 22 * unit), style = Stroke(4 * unit))
      drawCircle(Color.White, 13 * unit)
      drawCircle(Color(0xFFFFB332), 5 * unit, Offset(51 * unit, 24 * unit))
    }
  }
}
