package de.opennoodle.gallery.app

import org.junit.Assert.assertEquals
import org.junit.Test

class OrbitPlansTest {
  @Test
  fun pricesAndCapacityAreExact() {
    val plan = OrbitOffer("lite", "Lite", 3, 10000000000, 7525, "BDT")
    assertEquals("10 GB", plan.storage)
    assertEquals("৳75.25", plan.price)
    assertEquals("/account/subscription?plan=lite&months=3&provider=eps", plan.checkoutPath)
    assertEquals("৳75", plan.copy(amount = 7500).price)
  }
}
