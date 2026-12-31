package de.opennoodle.gallery.app

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleResumeEffect
import de.opennoodle.gallery.core.http.ApiRequest
import de.opennoodle.gallery.ui.design.components.OrbitMark
import de.opennoodle.gallery.ui.design.components.StatusIcons
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.math.BigDecimal

internal data class OrbitOffer(
  val code: String, val name: String, val months: Int, val capacity: Long, val amount: Long, val currency: String,
) {
  val storage get() = BigDecimal.valueOf(capacity, 9).stripTrailingZeros().toPlainString() + " GB"
  val price get() = (if (currency == "BDT") "৳" else "$currency ") + BigDecimal.valueOf(amount, 2).stripTrailingZeros().toPlainString()
  val checkoutPath get() = "/account/subscription?plan=$code&months=$months&provider=eps"
}

private data class Catalog(val current: String, val active: Boolean, val eps: Boolean, val offers: List<OrbitOffer>)

/** Paid accounts keep their backup controls and can compare packages from their profile. */
@Composable
internal fun OrbitBackupAccess(core: AppCore, leave: (() -> Unit)? = null): Boolean {
  val session = core.session ?: return false
  var refresh by remember { mutableIntStateOf(0) }
  var message by remember { mutableIntStateOf(0) }
  LifecycleResumeEffect(session) {
    refresh++
    onPauseOrDispose { }
  }
  val data by produceState<Catalog?>(null, session, refresh) {
    try {
      val http = core.connection.transport(session)
      suspend fun get(route: String) = JSONObject(http.execute(ApiRequest("GET", listOf("orbit", route))))
      val account = get("entitlements")
      val current = account.getJSONObject("plan").getString("code")
      if (refresh > 1) core.account.refresh()
      if (leave != null && account.getJSONObject("features").getBoolean("cloudSync")) {
        value = Catalog(current, true, false, emptyList())
        return@produceState
      }
      val catalog = get("plans")
      val gateways = catalog.getJSONArray("gateways")
      val eps = (0 until gateways.length()).any { gateways.getJSONObject(it).getString("provider") == "eps" }
      val plans = catalog.getJSONArray("plans")
      val offers = List(plans.length()) {
        val p = plans.getJSONObject(it)
        OrbitOffer(p.getString("code"), p.getString("name"), p.getInt("months"), p.getLong("capacity"),
          p.getLong("amount"), p.getString("currency"))
      }
      value = Catalog(current, false, eps, offers)
    } catch (e: CancellationException) {
      throw e
    } catch (_: Exception) {
      value = Catalog("", false, false, emptyList())
    }
  }
  if (leave != null && data?.active == true) return true
  val scope = rememberCoroutineScope()
  var busy by remember { mutableStateOf(false) }
  val layout = if (leave == null) Modifier.fillMaxWidth()
    else Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(20.dp)
  Column(layout, verticalArrangement = Arrangement.spacedBy(14.dp)) {
    if (leave != null) {
      Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        OrbitMark(Modifier.size(42.dp))
        Text(stringResource(R.string.orbit_plans), style = MaterialTheme.typography.headlineSmall, modifier = Modifier.weight(1f))
        TextButton(onClick = leave) { Text(stringResource(R.string.orbit_back)) }
      }
      Text(stringResource(R.string.orbit_intro), color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
    val catalog = data
    when {
      catalog == null -> CircularProgressIndicator()
      catalog.offers.isEmpty() -> {
        Text(stringResource(R.string.orbit_unavailable))
        OutlinedButton(onClick = { refresh++ }) { Text(stringResource(R.string.orbit_retry_plan)) }
      }
      else -> {
        OfferCards(catalog)
        if (BuildConfig.DIRECT_APK) {
          var token by remember(session) { mutableStateOf("") }
          HorizontalDivider()
          Text(stringResource(R.string.orbit_hint), style = MaterialTheme.typography.bodyMedium)
          OutlinedTextField(value = token, onValueChange = { token = it.take(64); message = 0 },
            label = { Text(stringResource(R.string.orbit_code)) }, singleLine = true, enabled = !busy,
            leadingIcon = { Icon(StatusIcons.Key, null) }, modifier = Modifier.fillMaxWidth())
          if (message != 0) Text(stringResource(message), color = if (message == R.string.orbit_failed)
            MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.primary)
          OutlinedButton(modifier = Modifier.fillMaxWidth(), enabled = token.isNotBlank() && !busy, onClick = {
            busy = true
            scope.launch {
              try {
                val body = JSONObject().put("token", token.trim()).toString()
                val result = core.connection.transport(session).execute(ApiRequest("POST", listOf("orbit", "redeem"), body = body))
                check(JSONObject(result).getBoolean("activated"))
                token = ""
                message = R.string.orbit_success
                refresh++
              } catch (e: CancellationException) {
                throw e
              } catch (_: Exception) {
                message = R.string.orbit_failed
              } finally {
                busy = false
              }
            }
          }) {
            if (busy) CircularProgressIndicator(Modifier.size(20.dp)) else Text(stringResource(R.string.orbit_apply))
          }
        }
      }
    }
  }
  return false
}

@Composable
private fun OfferCards(data: Catalog) {
  val colors = MaterialTheme.colorScheme
  val typography = MaterialTheme.typography
  var months by rememberSaveable { mutableIntStateOf(1) }
  var choice by rememberSaveable { mutableStateOf(data.current) }
  val options = data.offers.filter { it.months == months }
  val selected = options.firstOrNull { it.code == choice && it.amount > 0 } ?: options.firstOrNull { it.amount > 0 }
  val periods = listOf(1 to R.string.orbit_month, 3 to R.string.orbit_quarter, 12 to R.string.orbit_year)
  Surface(shape = MaterialTheme.shapes.extraLarge, color = colors.surfaceContainerHigh) {
    Row(Modifier.fillMaxWidth().padding(4.dp).selectableGroup()) {
      for ((term, label) in periods) {
        val on = months == term
        Surface(color = if (on) colors.primary else colors.surfaceContainerHigh, shape = MaterialTheme.shapes.extraLarge,
          modifier = Modifier.weight(1f).selectable(on, role = Role.Tab) { months = term }) {
          Box(Modifier.heightIn(min = 48.dp).padding(4.dp), contentAlignment = Alignment.Center) {
            Text(stringResource(label), style = typography.labelLarge)
          }
        }
      }
    }
  }
  Column(Modifier.selectableGroup(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
    for (plan in options) {
      val paid = plan.amount > 0
      val on = plan == selected
      val touch = if (paid) Modifier.selectable(on, role = Role.RadioButton) { choice = plan.code } else Modifier
      Surface(shape = MaterialTheme.shapes.extraLarge, color = if (on) colors.primaryContainer else colors.surfaceContainerLow,
        border = BorderStroke(if (on) 2.dp else 1.dp, if (on) colors.primary else colors.outlineVariant)) {
        Row(Modifier.fillMaxWidth().then(touch).padding(16.dp), verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(12.dp)) {
          Surface(shape = CircleShape, color = if (on) colors.primary else colors.surfaceContainerHigh) {
            Icon(if (paid) StatusIcons.CloudDone else StatusIcons.Phone, null, Modifier.padding(10.dp).size(22.dp))
          }
          Column(Modifier.weight(1f)) {
            Text(plan.name, style = typography.titleMedium)
            Text(if (paid) plan.storage else stringResource(R.string.orbit_local_only), style = typography.bodyMedium)
            if (plan.code == data.current) Text(stringResource(R.string.orbit_current_plan), style = typography.labelMedium, color = colors.primary)
          }
          if (paid) {
            Text(plan.price, fontWeight = FontWeight.SemiBold, style = typography.titleLarge)
            RadioButton(selected = on, onClick = null)
          }
        }
      }
    }
  }
  if (BuildConfig.DIRECT_APK && selected != null) {
    val browser = LocalUriHandler.current
    var failed by remember { mutableStateOf(false) }
    Button(modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp), onClick = {
      failed = runCatching { browser.openUri(BuildConfig.ORBIT_URL.trimEnd('/') + selected.checkoutPath) }.isFailure
    }) {
      Text(stringResource(if (data.eps) R.string.orbit_pay else R.string.orbit_web_plans) + " · " + selected.name)
    }
    if (failed) Text(stringResource(R.string.orbit_browser), color = colors.error)
    if (!data.eps) Text(stringResource(R.string.orbit_pending), style = typography.bodySmall, color = colors.onSurfaceVariant)
  }
}
