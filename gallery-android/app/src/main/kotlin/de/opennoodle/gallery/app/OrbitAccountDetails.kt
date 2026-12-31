package de.opennoodle.gallery.app

import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.res.stringResource
import de.opennoodle.gallery.core.http.ApiRequest
import de.opennoodle.gallery.feature.shell.account.AccountSection
import de.opennoodle.gallery.ui.design.components.Icons
import de.opennoodle.gallery.ui.design.components.StatusIcons
import kotlinx.coroutines.CancellationException
import org.json.JSONArray
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle

@Composable
internal fun OrbitAccountDetails(core: AppCore) {
  val session = core.session ?: return
  key(session.account) {
    AccountSection(StatusIcons.Storage, stringResource(R.string.orbit_plans), stringResource(R.string.orbit_compare), "plans") {
      OrbitBackupAccess(core)
    }
    AccountSection(Icons.History, stringResource(R.string.orbit_billing), stringResource(R.string.orbit_receipts), "billing") {
      AccountRecords {
        val data = core.connection.transport(session).execute(ApiRequest("GET", listOf("orbit", "receipts")))
        val receipts = JSONArray(data)
        List(receipts.length()) {
          val row = receipts.getJSONObject(it)
          val amount = row.getString("amount").toBigDecimal().movePointLeft(2).toPlainString()
          val title = row.getString("plan") + " · " + amount + " " + row.getString("currency")
          title to (localDate(row.getString("paid_at")) + " · " + row.getString("reference"))
        }
      }
    }
    AccountSection(StatusIcons.Phone, stringResource(R.string.orbit_devices), stringResource(R.string.orbit_sessions), "devices") {
      val current = stringResource(R.string.orbit_current)
      AccountRecords {
        val sessions = JSONArray(core.connection.transport(session).execute(ApiRequest("GET", listOf("sessions"))))
        List(sessions.length()) {
          val row = sessions.getJSONObject(it)
          val device = listOf(row.optString("deviceType"), row.optString("deviceOS")).filter { it.isNotBlank() }.joinToString(" · ")
          device to if (row.optBoolean("current")) current else localDate(row.getString("updatedAt"))
        }
      }
    }
  }
}

private fun localDate(value: String) = Instant.parse(value).atZone(ZoneId.systemDefault())
  .format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM))

/** Load only while expanded. Never save receipt or session data to the activity state. */
@Composable
private fun AccountRecords(load: suspend () -> List<Pair<String, String>>) {
  var attempt by remember { mutableIntStateOf(0) }
  val result by produceState<Result<List<Pair<String, String>>>?>(null, attempt) {
    value = null
    value = try {
      Result.success(load())
    } catch (cancel: CancellationException) {
      throw cancel
    } catch (error: Exception) {
      Result.failure(error)
    }
  }
  val rows = result?.getOrNull()
  when {
    result == null -> CircularProgressIndicator()
    rows == null -> TextButton(onClick = { attempt++ }) { Text(stringResource(R.string.orbit_retry)) }
    rows.isEmpty() -> Text(stringResource(R.string.orbit_empty))
    else -> for ((title, detail) in rows) {
      Text(title, style = MaterialTheme.typography.titleMedium)
      Text(detail, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
  }
}
