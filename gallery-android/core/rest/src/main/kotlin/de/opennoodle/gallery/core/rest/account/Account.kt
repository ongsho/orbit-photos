package de.opennoodle.gallery.core.rest.account

import de.opennoodle.gallery.core.model.AppError
import kotlinx.coroutines.flow.StateFlow
import kotlinx.serialization.Serializable
import java.util.Locale

/** `GET /users/me`, leniently: an older server lacks fields the current one always sends. */
@Serializable
data class AccountUser(
  val name: String = "",
  val email: String = "",
  val isAdmin: Boolean = false,
  val avatarColor: String = "primary",
  /** Empty without a picture. */
  val profileImagePath: String = "",
  val profileChangedAt: String = "",
  val quotaSizeInBytes: Long? = null,
  val quotaUsageInBytes: Long? = null,
)

/** The signed-in account's Orbit plan. A missing response never implies unlimited space. */
@Serializable
data class OrbitPlan(val code: String, val name: String)

@Serializable
data class OrbitStorage(val usedBytes: Long, val limitBytes: Long, val reservedBytes: Long = 0, val availableBytes: Long? = null)

@Serializable
data class OrbitSubscription(val status: String, val expiresAt: String? = null)

@Serializable
data class OrbitEntitlements(val plan: OrbitPlan, val storage: OrbitStorage, val subscription: OrbitSubscription? = null)

@Serializable
data class AccountFacts(val user: AccountUser? = null, val storage: OrbitEntitlements? = null) {
  val usage: Usage?
    get() = storage?.let {
      val (used, limit) = it.storage
      if (used < 0 || limit < 0) return null
      Usage(cloudSize(used), cloudSize(limit), if (limit == 0L) 0f else used.toFloat() / limit, it.plan.name,
        cloudSize(it.storage.reservedBytes), it.storage.availableBytes?.let(::cloudSize), it.subscription,
      )
    }
}

private fun cloudSize(bytes: Long): String {
  val scale = when {
    bytes == 0L || bytes >= 1_000_000_000L -> 9
    bytes >= 1_000_000L -> 6
    bytes >= 1_000L -> 3
    else -> 0
  }
  val value = java.math.BigDecimal.valueOf(bytes, scale).setScale(3, java.math.RoundingMode.HALF_UP).stripTrailingZeros()
  return value.toPlainString() + when (scale) { 9 -> " GB"; 6 -> " MB"; 3 -> " KB"; else -> " B" }
}

data class Usage(val used: String, val total: String, private val part: Float, val plan: String = "",
  val reserved: String = "0 GB", val available: String? = null, val subscription: OrbitSubscription? = null,
) {
  /** More than everything is a full bar. */
  val fraction: Float get() = if (part.isNaN()) 0f else part.coerceIn(0f, 1f)
}

/** As the server writes sizes (`bytes_units.dart`), so a quota reads like the disk. */
fun formatBytes(bytes: Long): String {
  var value = bytes.toDouble()
  var unit = 0
  while (value >= 1024 && unit < UNITS.size - 1) {
    value /= 1024
    unit++
  }
  return String.format(Locale.ROOT, if (unit == 0) "%.0f %s" else "%.1f %s", value, UNITS[unit])
}

private val UNITS = listOf("B", "KiB", "MiB", "GiB", "TiB", "PiB", "EiB")

/** Keeps one picture per account across restarts. Called from any thread. */
interface PictureStore {
  /** Null when there is none of [version]. */
  fun read(version: String): ByteArray?

  /** The newest one kept, when its version is not known. */
  fun newest(): ByteArray?

  fun write(version: String, bytes: ByteArray)

  fun clear()
}

/** The signed-in user, as last known. */
interface Account {
  val facts: StateFlow<AccountFacts>

  /** The profile picture's file. Null without one. */
  val picture: StateFlow<ByteArray?>

  /** What is shown stays when the server cannot be reached. */
  suspend fun refresh()

  /** Null when the server has the picture now. */
  suspend fun setPicture(jpeg: ByteArray): AppError?
}
