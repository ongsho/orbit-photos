package de.opennoodle.gallery.feature.connect

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.view.View
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config

@RunWith(AndroidJUnit4::class)
@Config(qualifiers = "w1300dp-h1300dp-mdpi")
class OrbitLoginTest {
  @get:Rule val compose = createComposeRule()

  @Test
  fun `login stays monochrome in both themes with a solid black background`() {
    var dark by mutableStateOf(false)
    lateinit var view: View
    val actions = Actions()
    compose.setContent {
      view = LocalView.current
      Window(DpSize(412.dp, 915.dp), dark, 1f, "en") { ConnectScreen(frame, state(login()), actions) }
    }
    for (mode in listOf(false, true)) {
      dark = mode
      compose.waitForIdle()
      val image = Bitmap.createBitmap(412, 915, Bitmap.Config.ARGB_8888)
      compose.runOnIdle { view.draw(Canvas(image)) }
      assertEquals(Color.BLACK, image.getPixel(8, 100))
      for (x in 0 until image.width step 4) for (y in 0 until image.height step 4) {
        val pixel = image.getPixel(x, y)
        assertEquals(Color.red(pixel), Color.green(pixel))
        assertEquals(Color.green(pixel), Color.blue(pixel))
      }
      val button = compose.onNodeWithTag("login").fetchSemanticsNode().boundsInRoot
      val link = compose.onNodeWithTag("website").fetchSemanticsNode().boundsInRoot
      assertTrue(link.top >= button.bottom)
    }
  }
}
