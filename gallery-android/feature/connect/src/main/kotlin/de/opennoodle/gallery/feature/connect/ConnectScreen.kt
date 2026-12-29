package de.opennoodle.gallery.feature.connect

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalAutofillManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.dp
import de.opennoodle.gallery.core.model.Route
import de.opennoodle.gallery.core.rest.connect.FindResult
import de.opennoodle.gallery.ui.design.components.AnswerCard
import de.opennoodle.gallery.ui.design.components.Appearing
import de.opennoodle.gallery.ui.design.components.Confirm
import de.opennoodle.gallery.ui.design.components.Icons
import de.opennoodle.gallery.ui.design.components.MainButton
import de.opennoodle.gallery.ui.design.components.OrbitMark
import de.opennoodle.gallery.ui.design.components.Problem as SaidProblem
import de.opennoodle.gallery.ui.design.components.QuietButton
import de.opennoodle.gallery.ui.design.components.RoundButton
import de.opennoodle.gallery.ui.design.components.SecondButton
import de.opennoodle.gallery.ui.design.components.StatusIcons
import de.opennoodle.gallery.ui.design.components.StepColumn
import de.opennoodle.gallery.ui.design.components.StepTitle
import de.opennoodle.gallery.ui.design.shell.LightBarIcons
import de.opennoodle.gallery.ui.design.strings.S
import de.opennoodle.gallery.ui.design.strings.tr
import de.opennoodle.gallery.ui.design.theme.Brand
import de.opennoodle.gallery.ui.design.theme.BrandTheme
import de.opennoodle.gallery.ui.motion.Haptic
import de.opennoodle.gallery.ui.motion.LocalHaptics

/**
 * [pending] is where a link wanted to go before there was a session; [expired] when the server ended the last one. [offline]: this
 * phone has no network.
 */
data class ConnectFrame(val appName: String, val version: String, val pending: Route? = null, val expired: Boolean = false, val offline: Boolean = false)

interface ConnectActions {
  fun setAddress(text: String)
  fun find()
  fun setEmail(text: String)
  fun password(password: String)
  fun oauth()
  fun demo()
  fun retryOptions()
  fun changePassword(current: String, new: String)
  fun answer(yes: Boolean)
  fun dismiss()
  fun back()
  fun openSettings()
  fun website()

  /** Has Android ask for the local network; its answer goes to the model. */
  fun askLocalNetwork()
}

/** A fixed destination. Discovery never needs an address from the user. */
@Composable
fun ConnectScreen(frame: ConnectFrame, state: ConnectState, actions: ConnectActions, modifier: Modifier = Modifier) {
  val haptics = LocalHaptics.current
  LaunchedEffect(state.problem) { if (state.problem != null) haptics.play(Haptic.Reject) }
  LightBarIcons(navigation = true)
  BrandTheme {
    CompositionLocalProvider(LocalContentColor provides MaterialTheme.colorScheme.onSurface) {
      Box(modifier.fillMaxSize().background(Brand.ink)) {
        StepColumn(0.dp) {
          OrbitHeader(frame.appName)
          when (val step = state.step) {
            Step.Address -> Address(frame, state, actions)
            is Step.Login -> Login(frame, state, step, actions)
            is Step.ChangePassword -> ChangePassword(state, step, actions)
          }
        }
        if (state.step is Step.ChangePassword) {
          Box(Modifier.windowInsetsPadding(WindowInsets.safeDrawing).padding(6.dp)) {
            RoundButton(Icons.Back, tr(S.back), "back", onClick = actions::back)
          }
        }
      }
      Questions(state, actions)
    }
  }
}

@Composable
private fun OrbitHeader(name: String) {
  Column(Modifier.fillMaxWidth().padding(bottom = 36.dp), horizontalAlignment = Alignment.CenterHorizontally) {
    OrbitMark(Modifier.size(66.dp).testTag("mark"))
    Text(name, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
  }
}

@Composable
private fun Website(frame: ConnectFrame, actions: ConnectActions) {
  Row(Modifier.fillMaxWidth().padding(top = 12.dp), horizontalArrangement = Arrangement.Center) {
    Text(
      frame.appName + "  ↗",
      Modifier.testTag("website").clickable(role = Role.Button, onClick = actions::website).padding(16.dp),
      style = MaterialTheme.typography.bodyLarge,
      textDecoration = TextDecoration.Underline,
    )
  }
}

@Composable
private fun Questions(state: ConnectState, actions: ConnectActions) {
  when (val question = state.question) {
    is Question.Redirect -> Confirm(
      tr(S.warning), tr(S.connect_redirect, "from" to question.from, "to" to question.to), tr(S.`continue`),
      { actions.answer(true) }, actions::dismiss,
    )
    is Question.SameServer -> Confirm(
      tr(S.connect_same_server), tr(S.connect_same_server_text, "user" to question.user, "address" to question.address),
      tr(S.connect_same_server_yes), { actions.answer(true) }, actions::dismiss,
      tr(S.connect_same_server_no), { actions.answer(false) },
    )
    Question.LocalNetwork -> Confirm(
      tr(S.connect_local_network_title), tr(S.connect_local_network_ask), tr(S.`continue`), actions::askLocalNetwork, actions::dismiss,
    )
    // The same question, and the same answers, as in the networking settings.
    is Question.PlainHttp -> {
      val title = tr(S.connect_http_title)
      val text = tr(S.connect_http_warning, "server" to question.server)
      if (state.step == Step.Address) {
        Confirm(title, text, tr(S.connect_go_anyway), { actions.answer(true) }, actions::dismiss, tr(S.connect_try_https), {
          actions.dismiss()
          actions.setAddress("https://" + state.address.trim().removePrefix("http://"))
          actions.find()
        })
      } else {
        Confirm(title, text, tr(S.connect_go_anyway), { actions.answer(true) }, actions::dismiss)
      }
    }
    null -> Unit
  }
}

@Composable
private fun Address(frame: ConnectFrame, state: ConnectState, actions: ConnectActions) {
  Pending(frame)
  if (frame.offline) {
    AnswerCard(Icons.CloudOff, MaterialTheme.colorScheme.onSurfaceVariant, tr(S.connect_offline), tr(S.connect_offline_text), Modifier.padding(bottom = 12.dp).testTag("offline"))
  }
  Problem(state, actions)
  if (state.busy == Busy.Find) {
    Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
      CircularProgressIndicator(color = Color.White)
    }
  } else {
    MainButton(tr(S.retry), actions::find, Modifier.heightIn(min = 56.dp).testTag("next"), state.busy == null, colors = Brand.button)
  }
}

@Composable
private fun Pending(frame: ConnectFrame) {
  frame.pending?.let { Text(tr(S.to_login), Modifier.padding(bottom = 12.dp).testTag("pending:$it"), style = MaterialTheme.typography.titleMedium) }
}

@Composable
private fun Login(frame: ConnectFrame, state: ConnectState, step: Step.Login, actions: ConnectActions) {
  Text(
    tr(if (frame.expired) S.connect_again else S.connect_sign_in),
    Modifier.padding(bottom = 18.dp), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold,
  )
  Pending(frame)
  if (state.passwordChanged) AnswerCard(Icons.Check, MaterialTheme.colorScheme.onSurface, tr(S.login_password_changed_success), null, Modifier.padding(bottom = 12.dp))
  step.message?.let { Text(it, Modifier.padding(bottom = 12.dp), style = MaterialTheme.typography.bodyLarge) }
  if (step.unknown) AnswerCard(StatusIcons.Info, MaterialTheme.colorScheme.onSurface, tr(S.connect_sign_in_options_unknown), null, Modifier.padding(bottom = 12.dp)) {
    QuietButton(tr(S.retry), "retry", enabled = state.busy == null, onClick = actions::retryOptions)
  }
  // Its own wording, and before the password: whoever has it will want it.
  step.oauth?.let { MainButton(it, actions::oauth, Modifier.heightIn(min = 56.dp).testTag("oauth"), state.busy == null, state.busy == Busy.OAuth, icon = StatusIcons.Key, colors = Brand.button) }
  if (step.password && step.oauth != null) Row(Modifier.padding(vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
    HorizontalDivider(Modifier.weight(1f))
    Text(tr(S.connect_or_password), Modifier.padding(horizontal = 12.dp), color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodyMedium)
    HorizontalDivider(Modifier.weight(1f))
  }
  if (step.password) {
    PasswordForm(state, step, actions)
  } else {
    Problem(state, actions)
  }
  Website(frame, actions)
  if (!step.password && step.oauth == null) AnswerCard(StatusIcons.Lock, MaterialTheme.colorScheme.onSurface, tr(S.login_disabled), null, Modifier.testTag("disabled"))
}

@Composable
private fun PasswordForm(state: ConnectState, step: Step.Login, actions: ConnectActions) {
  var password by remember { mutableStateOf("") }
  val autofill = LocalAutofillManager.current
  val problem = when (ConnectModel.emailError(state.email)) {
    InvalidEmail.TrailingSpace -> tr(S.login_form_err_trailing_whitespace)
    InvalidEmail.LeadingSpace -> tr(S.login_form_err_leading_whitespace)
    InvalidEmail.NoEmail -> tr(S.login_form_err_invalid_email)
    null -> null
  }
  val submit = {
    autofill?.commit()
    actions.password(password)
  }
  Field(
    state.email, actions::setEmail, tr(S.email), StatusIcons.At, "email", placeholder = tr(S.login_form_email_hint), problem = problem,
    type = KeyboardType.Email, content = ContentType.EmailAddress + ContentType.Username,
  )
  Password(password, { password = it }, tr(S.password), "password", ContentType.Password, ImeAction.Go, submit)
  Problem(state, actions)
  if (step.oauth != null) SecondButton(tr(S.login), submit, Modifier.testTag("login"), state.busy == null && problem == null, state.busy == Busy.Password)
  else MainButton(tr(S.login), submit, Modifier.heightIn(min = 56.dp).testTag("login"), state.busy == null && problem == null, state.busy == Busy.Password, colors = Brand.button)
}

@Composable
private fun ChangePassword(state: ConnectState, step: Step.ChangePassword, actions: ConnectActions) {
  var current by remember { mutableStateOf("") }
  var new by remember { mutableStateOf("") }
  var again by remember { mutableStateOf("") }
  val mismatch = if (again.isNotEmpty() && again != new) tr(S.change_password_form_password_mismatch) else null
  StepTitle(tr(S.change_password), tr(S.change_password_form_description, "name" to step.name))
  Password(current, { current = it }, tr(S.password), "current", ContentType.Password)
  Password(new, { new = it }, tr(S.change_password_form_new_password), "new", ContentType.NewPassword)
  val ready = state.busy == null && new.isNotEmpty() && again == new
  val submit = { if (ready) actions.changePassword(current, new) }
  Password(again, { again = it }, tr(S.change_password_form_confirm_password), "again", ContentType.NewPassword, ImeAction.Go, submit, mismatch)
  Problem(state, actions)
  MainButton(tr(S.change_password), submit, Modifier.heightIn(min = 56.dp).testTag("change"), ready, state.busy == Busy.ChangePassword, colors = Brand.button)
}

/** What went wrong, in the place where it did. */
@Composable
private fun Problem(state: ConnectState, actions: ConnectActions) {
  val colors = MaterialTheme.colorScheme
  Appearing(state.problem) { problem ->
    val place = Modifier.padding(bottom = 12.dp).testTag("problem")
    val reason = (problem as? Problem.Find)?.reason
    val text = words(problem)
    when {
      reason == FindResult.Reason.Unreachable || problem == Problem.Unreachable ->
        AnswerCard(Icons.CloudOff, colors.error, tr(S.login_form_server_error), tr(S.connect_no_answer_text), place)
      problem == Problem.LocalNetwork -> AnswerCard(Icons.CloudOff, colors.error, tr(S.login_form_server_error), text, place)
      reason == FindResult.Reason.Handshake -> AnswerCard(StatusIcons.Lock, MaterialTheme.colorScheme.onSurface, tr(S.connect_handshake_title), tr(S.connect_handshake), place) {
        QuietButton(tr(S.connect_certificate), "certificate", onClick = actions::openSettings)
      }
      reason == FindResult.Reason.NotAServer -> AnswerCard(Icons.Server, colors.error, tr(S.connect_not_a_server), null, place)
      else -> SaidProblem(text, place.fillMaxWidth())
    }
  }
}

@Composable
private fun words(problem: Problem): String = when (problem) {
  Problem.EmptyAddress -> tr(S.login_form_server_empty)
  is Problem.Find -> when (problem.reason) {
    FindResult.Reason.InvalidAddress -> tr(S.login_form_err_invalid_url)
    FindResult.Reason.Unreachable -> tr(S.login_form_server_error)
    FindResult.Reason.Handshake -> tr(S.connect_handshake)
    FindResult.Reason.NotAServer -> tr(S.connect_not_a_server)
  }
  is Problem.Refused -> problem.message ?: tr(S.login_form_failed_login)
  Problem.Unreachable -> tr(S.login_form_server_error)
  Problem.LocalNetwork -> tr(S.connect_local_network)
  Problem.WrongPassword -> tr(S.login_form_failed_login)
  Problem.Demo -> tr(S.login_form_failed_demo_login)
  Problem.OAuthOff -> tr(S.login_form_failed_get_oauth_server_disable)
  Problem.OAuthUnreachable -> tr(S.login_form_failed_get_oauth_server_config)
  is Problem.OAuth -> problem.message ?: tr(S.connect_oauth_failed)
  Problem.NoBrowser -> tr(S.connect_no_browser)
  Problem.NotSaved -> tr(S.connect_sign_in_not_saved)
  is Problem.PasswordNotChanged -> problem.message ?: tr(S.login_password_changed_error)
}

@Composable
private fun Password(
  value: String,
  onChange: (String) -> Unit,
  label: String,
  tag: String,
  content: ContentType,
  action: ImeAction = ImeAction.Next,
  onAction: (() -> Unit)? = null,
  problem: String? = null,
) {
  var shown by remember { mutableStateOf(false) }
  Field(
    value, onChange, label, StatusIcons.Password, tag, problem = problem, type = KeyboardType.Password, action = action, onAction = onAction, content = content,
    transformation = if (shown) VisualTransformation.None else PasswordVisualTransformation(),
  ) {
    IconButton({ shown = !shown }) {
      Icon(if (shown) Icons.Hide else Icons.Show, tr(if (shown) S.hide_password else S.show_password))
    }
  }
}

@Composable
private fun Field(
  value: String,
  onChange: (String) -> Unit,
  label: String,
  icon: ImageVector,
  tag: String,
  placeholder: String? = null,
  problem: String? = null,
  type: KeyboardType = KeyboardType.Text,
  action: ImeAction = ImeAction.Next,
  onAction: (() -> Unit)? = null,
  content: ContentType? = null,
  transformation: VisualTransformation = VisualTransformation.None,
  trailing: (@Composable () -> Unit)? = null,
) {
  val colors = MaterialTheme.colorScheme
  TextField(
    value, onChange,
    Modifier.fillMaxWidth().border(1.dp, Brand.hairline, Brand.fieldShape).testTag(tag).semantics {
      content?.let { contentType = it }
      problem?.let { error(it) }
    },
    label = { Text(label) },
    placeholder = placeholder?.let { { Text(it) } },
    supportingText = problem?.let { { Text(it) } },
    isError = problem != null,
    leadingIcon = { Icon(icon, null) },
    trailingIcon = trailing,
    // Addresses, names and passwords are left to right in every language.
    textStyle = MaterialTheme.typography.bodyLarge.copy(textDirection = TextDirection.Ltr),
    singleLine = true,
    shape = Brand.fieldShape,
    visualTransformation = transformation,
    keyboardOptions = KeyboardOptions(KeyboardCapitalization.None, autoCorrectEnabled = false, keyboardType = type, imeAction = action),
    keyboardActions = if (onAction == null) KeyboardActions.Default else KeyboardActions { onAction() },
    colors = TextFieldDefaults.colors(
      focusedIndicatorColor = Color.Transparent, unfocusedIndicatorColor = Color.Transparent, errorIndicatorColor = Color.Transparent, disabledIndicatorColor = Color.Transparent,
      focusedContainerColor = Brand.fieldFocused, unfocusedContainerColor = Brand.fieldFill, errorContainerColor = colors.errorContainer,
      unfocusedLabelColor = colors.onSurfaceVariant, focusedLabelColor = colors.onSurface, cursorColor = colors.onSurface,
    ),
  )
  Spacer(Modifier.height(10.dp))
}
