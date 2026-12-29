package de.opennoodle.gallery.app

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import de.opennoodle.gallery.core.http.ApiRequest
import kotlinx.coroutines.CancellationException
import org.json.JSONObject

private data class Access(val active: Boolean, val plans: List<String>)

/** Read-only account information. No external purchase intents in either distribution. */
@Composable
internal fun OrbitBackupAccess(core: AppCore, leave: () -> Unit): Boolean {
  val session = core.session ?: return false
  val access by produceState<Access?>(null, session) {
    value = null
    try {
      val transport = core.connection.transport(session)
      suspend fun get(path: String) = JSONObject(transport.execute(ApiRequest("GET", listOf("orbit", path))))
      val account = get("entitlements")
      if (account.getJSONObject("features").getBoolean("cloudSync")) {
        value = Access(true, emptyList())
      } else {
        val plans = get("plans").getJSONArray("plans")
        value = Access(false, buildList {
          for (i in 0 until plans.length()) {
            val plan = plans.getJSONObject(i)
            if (plan.getInt("months") == 1) {
              val gb = java.math.BigDecimal.valueOf(plan.getLong("capacity"), 9).stripTrailingZeros().toPlainString()
              add(plan.getString("name") + " · " + gb + " GB")
            }
          }
        })
      }
    } catch (e: CancellationException) {
      throw e
    } catch (_: Exception) {
      value = Access(false, emptyList())
    }
  }
  if (access?.active == true) return true
  Column(
    Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(24.dp),
    verticalArrangement = Arrangement.spacedBy(16.dp),
  ) {
    Text(stringResource(R.string.orbit_memories), style = MaterialTheme.typography.headlineMedium)
    when {
      access == null -> CircularProgressIndicator()
      access?.plans.isNullOrEmpty() -> Text(stringResource(R.string.orbit_unavailable))
      else -> {
        Text(stringResource(R.string.orbit_backup))
        access?.plans?.forEach { Text(it, style = MaterialTheme.typography.titleMedium) }
      }
    }
    Button(onClick = leave) { Text(stringResource(R.string.orbit_back)) }
  }
  return false
}
