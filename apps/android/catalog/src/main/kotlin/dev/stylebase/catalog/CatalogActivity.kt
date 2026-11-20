package dev.stylebase.catalog

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.stylebase.AgentAvatar
import dev.stylebase.Avatar
import dev.stylebase.AvatarGroup
import dev.stylebase.AvatarPerson
import dev.stylebase.AvatarSpec
import dev.stylebase.Badge
import dev.stylebase.SegmentOption
import dev.stylebase.SegmentedControl
import dev.stylebase.SegmentedControlSpec
import dev.stylebase.TextArea
import dev.stylebase.NumberTicker
import dev.stylebase.OtpInput
import dev.stylebase.OtpInputSpec
import dev.stylebase.ShimmerText
import dev.stylebase.TagInput
import dev.stylebase.TextReveal
import dev.stylebase.TextRevealSpec
import dev.stylebase.BadgeSpec
import dev.stylebase.Button
import dev.stylebase.ButtonSpec
import dev.stylebase.Checkbox
import dev.stylebase.CheckboxSpec
import dev.stylebase.IconButton
import dev.stylebase.IconButtonSpec
import dev.stylebase.Skeleton
import dev.stylebase.Spinner
import dev.stylebase.SBIcons
import dev.stylebase.SBText
import dev.stylebase.StylebaseTheme
import dev.stylebase.Switch
import dev.stylebase.SwitchSpec
import dev.stylebase.TextField
import dev.stylebase.TextFieldSpec
import dev.stylebase.ChangeSummary
import dev.stylebase.ChangeSummarySpec
import dev.stylebase.EmptyState
import dev.stylebase.MetricChange
import dev.stylebase.ProgressStep
import dev.stylebase.ProgressTracker
import dev.stylebase.Reaction
import dev.stylebase.ReactionBar
import dev.stylebase.ReactionState
import dev.stylebase.ThinkingLoader
import dev.stylebase.ThinkingLoaderSpec
import dev.stylebase.ThinkingPhases
import dev.stylebase.CommentThread
import dev.stylebase.Decision
import dev.stylebase.EmailDraft
import dev.stylebase.MessageAction
import dev.stylebase.MessageActions
import dev.stylebase.Recommendation
import dev.stylebase.SmartRecommendation
import dev.stylebase.ToolCallCard
import dev.stylebase.ToolCallStatus
import dev.stylebase.DropdownMenu
import dev.stylebase.MenuItem
import dev.stylebase.Select
import dev.stylebase.Combobox
import dev.stylebase.ComboboxOption
import dev.stylebase.SelectOption
import dev.stylebase.SelectSpec
import dev.stylebase.DecisionInbox
import dev.stylebase.Notice
import dev.stylebase.NoticeAction
import dev.stylebase.NotificationStack
import dev.stylebase.NotificationStackSpec
import dev.stylebase.ThreadAuthor
import dev.stylebase.ThreadMessage
import dev.stylebase.Tip
import dev.stylebase.TipsPanel
import dev.stylebase.style
import dev.stylebase.AlertDialog
import dev.stylebase.Dialog
import dev.stylebase.FilterGroup
import dev.stylebase.FilterMenu
import dev.stylebase.FilterOption
import dev.stylebase.Popover
import dev.stylebase.PopoverSpec
import dev.stylebase.ProfileMenu
import dev.stylebase.ProfileMenuItem
import dev.stylebase.ProfileSetup
import dev.stylebase.DefaultProfileMenuItems
import kotlinx.coroutines.delay
import org.json.JSONObject

/** Every state of every component, read from the shared specs/<name>.states.json (copied into assets at build time) */
class CatalogActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()
    val sections = listOf(
      "Button" to "button",
      "Icon Button" to "icon-button",
      "Text Field" to "text-field",
      "Switch" to "switch",
      "Checkbox" to "checkbox",
      "Badge" to "badge",
      "Spinner" to "spinner",
      "Skeleton" to "skeleton",
      "Avatar" to "avatar",
      "Text Area" to "text-area",
      "Segmented Control" to "segmented-control",
      "OTP Input" to "otp-input",
      "Tag Input" to "tag-input",
      "Number Ticker" to "number-ticker",
      "Shimmer Loader" to "shimmer-loader",
      "Text Reveal" to "text-reveal",
      "Empty State" to "empty-state",
      "Change Summary" to "change-summary",
      "Reaction Bar" to "reaction-bar",
      "Progress Tracker" to "progress-tracker",
      "Thinking Loader" to "thinking-loader",
      "Comment Thread" to "comment-thread",
      "Notification Stack" to "notification-stack",
      "Decision Inbox" to "decision-inbox",
      "Tips Panel" to "tips-panel",
      "Select" to "select",
      "Combobox" to "combobox",
      "Dropdown Menu" to "dropdown-menu",
      "Message Actions" to "message-actions",
      "Tool Call Card" to "tool-call-card",
      "Email Draft" to "email-draft",
      "Smart Recommendation" to "smart-recommendation",
      "Filter Menu" to "filter-menu",
      "Profile Menu" to "profile-menu",
      "Dialog" to "dialog",
      "Popover" to "popover",
    ).map { (title, file) ->
      val json = JSONObject(assets.open("specs/$file.states.json").bufferedReader().use { it.readText() })
      val states = json.getJSONArray("states")
      Section(title, file, List(states.length()) { i -> states.getJSONObject(i).let { it.getString("name") to it.getJSONObject("props") } })
    }
    setContent { Catalog(sections) }
  }
}

private class Section(val title: String, val file: String, val states: List<Pair<String, JSONObject>>)

@Composable
private fun Catalog(sections: List<Section>) {
  val system = isSystemInDarkTheme()
  var dark by rememberSaveable { mutableStateOf(system) }
  StylebaseTheme(dark = dark) {
    val t = StylebaseTheme.current
    val ink = t.colors.main.resolve(dark)
    val muted = t.colors.muted.resolve(dark)
    LazyColumn(
      Modifier.fillMaxSize().background(t.colors.background.resolve(dark)).safeDrawingPadding().imePadding(),
      contentPadding = PaddingValues(20.dp),
      verticalArrangement = Arrangement.spacedBy(20.dp),
    ) {
      item { Switch(checked = dark, onCheckedChange = { dark = it }, label = "Dark mode", placement = SwitchSpec.Placement.End) }
      for (section in sections) {
        item(key = section.file) {
          BasicText(
            section.title,
            Modifier.padding(top = 12.dp).semantics { heading() },
            style = SBText.Body.style(t, ink, FontWeight.SemiBold),
          )
        }
        items(section.states, key = { "${section.file}/${it.first}" }) { (name, props) ->
          Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            BasicText(name, style = SBText.Caption.style(t, muted))
            when (section.file) {
              "button" -> ButtonState(props)
              "icon-button" -> IconButtonState(props)
              "text-field" -> TextFieldState(props)
              "checkbox" -> CheckboxState(props)
              "badge" -> BadgeState(props)
              "skeleton" -> Skeleton(
                width = if (props.has("width")) props.getInt("width").dp else Dp.Unspecified,
                height = props.optInt("height", 12).dp,
                radius = if (props.has("radius")) props.getInt("radius").dp else null,
                line = props.str("line")?.let { l -> SBText.entries.first { it.name.equals(l, ignoreCase = true) } },
              )
              "avatar" -> AvatarState(props)
              "text-area" -> TextAreaState(props)
              "segmented-control" -> SegmentedControlState(props)
              "spinner" -> Spinner(size = props.optInt("diameter", 14).dp, label = props.str("label"))
              "otp-input" -> OtpInputState(props)
              "tag-input" -> TagInputState(props)
              "number-ticker" -> NumberTickerState(props)
              "shimmer-loader" -> ShimmerText(props.str("label") ?: "", style = props.textStyle())
              "text-reveal" -> TextReveal(props.str("label") ?: "", by = props.enum("by", TextRevealSpec.By.Word), style = props.textStyle())
              "empty-state" -> EmptyStateState(props)
              "change-summary" -> ChangeSummaryState(props)
              "reaction-bar" -> ReactionBarState(props)
              "progress-tracker" -> ProgressTrackerState(props)
              "thinking-loader" -> ThinkingLoaderState(props)
              "comment-thread" -> CommentThreadState(props)
              "notification-stack" -> NotificationStackState(props)
              "decision-inbox" -> DecisionInboxState(props)
              "tips-panel" -> TipsPanelState(props)
              "select" -> SelectState(props)
              "combobox" -> ComboboxState(props)
              "dropdown-menu" -> DropdownMenuState(props)
              "message-actions" -> MessageActionsState(props)
              "tool-call-card" -> ToolCallCardState(props)
              "email-draft" -> EmailDraft(
                reference = props.str("reference") ?: "SUB-1182",
                account = props.str("account") ?: "Northwind Logistics",
                amount = props.str("amount") ?: "\$8,900",
                status = props.str("status") ?: "Renews in 5 days",
                agent = props.str("agent") ?: "Renewal agent",
                attachment = if (props.has("attachment")) props.str("attachment") else "Renewal-quote.pdf",
              )
              "smart-recommendation" -> SmartRecommendation(
                props.getJSONArray("options").let { a ->
                  List(a.length()) { i -> a.getJSONObject(i).let { Recommendation(it.getString("id"), it.getString("label"), it.getString("reason"), it.getInt("signal")) } }
                },
                title = props.str("title") ?: "Smart recommendation",
                defaultOpen = props.optBoolean("defaultOpen", true),
              )
              "filter-menu" -> FilterMenuState(props)
              "profile-menu" -> ProfileMenuState(props)
              "dialog" -> DialogState(props)
              "popover" -> PopoverState(props)
              else -> SwitchState(props)
            }
          }
        }
      }
    }
  }
}

private fun JSONObject.str(key: String): String? = if (has(key) && !isNull(key)) getString(key) else null
private fun JSONObject.bool(key: String): Boolean = optBoolean(key, false)
private fun JSONObject.textStyle(): SBText = enum("text", SBText.Body)
private inline fun <reified E : Enum<E>> JSONObject.enum(key: String, default: E): E =
  str(key)?.let { v -> enumValues<E>().firstOrNull { it.name.equals(v, ignoreCase = true) } } ?: default

/** A tap shows the loading state for a moment, so the press, the spinner and the width glide can be tried */
@Composable
private fun ButtonState(p: JSONObject) {
  var busy by remember { mutableStateOf(false) }
  LaunchedEffect(busy) { if (busy) { delay(1600); busy = false } }
  Button(
    onClick = { busy = true },
    label = if (busy && p.str("label") != null) "Working" else p.str("label"),
    variant = p.enum("variant", ButtonSpec.Variant.Primary),
    size = p.enum("size", ButtonSpec.Size.Md),
    icon = when (p.str("icon")) {
      "plus" -> SBIcons.Plus
      "ellipsis" -> SBIcons.Ellipsis
      else -> null
    },
    contentDescription = p.str("accessibilityLabel"),
    loading = p.bool("loading") || busy,
    enabled = !p.bool("disabled"),
  )
}

@Composable
private fun TextFieldState(p: JSONObject) {
  var value by rememberSaveable { mutableStateOf(p.str("value") ?: "") }
  TextField(
    value = value,
    onValueChange = { value = it },
    label = p.str("label") ?: "",
    modifier = Modifier.fillMaxWidth(),
    placeholder = p.str("placeholder"),
    hint = p.str("hint"),
    // The error state clears once the value looks like an email, and comes back (with its nudge) when it doesn't
    error = p.str("error")?.takeUnless { value.matches(Regex(".+@.+\\..+")) },
    optional = p.bool("optional"),
    counter = p.bool("counter"),
    maxLength = if (p.has("maxLength")) p.getInt("maxLength") else null,
    size = p.enum("size", TextFieldSpec.Size.Md),
    enabled = !p.bool("disabled"),
  )
}

@Composable
private fun SwitchState(p: JSONObject) {
  var checked by rememberSaveable { mutableStateOf(p.bool("checked")) }
  Switch(
    checked = checked,
    onCheckedChange = { checked = it },
    label = p.str("label"),
    description = p.str("description"),
    placement = p.enum("placement", SwitchSpec.Placement.Start),
    size = p.enum("size", SwitchSpec.Size.Md),
    enabled = !p.bool("disabled"),
  )
}

private fun icon(name: String?) = when (name) {
  "plus" -> SBIcons.Plus
  "ellipsis" -> SBIcons.Ellipsis
  else -> null
}

/** A toggle when the state has pressed; a tap flips it */
@Composable
private fun IconButtonState(p: JSONObject) {
  var pressed by rememberSaveable { mutableStateOf(p.bool("pressed")) }
  IconButton(
    onClick = { pressed = !pressed },
    icon = icon(p.str("icon")) ?: SBIcons.Ellipsis,
    contentDescription = p.str("label") ?: "",
    variant = p.enum("variant", IconButtonSpec.Variant.Ghost),
    size = p.enum("size", IconButtonSpec.Size.Md),
    pressed = if (p.has("pressed")) pressed else null,
    enabled = !p.bool("disabled"),
  )
}

/** A tap toggles it; the dash clears on the first tap, as on the web */
@Composable
private fun CheckboxState(p: JSONObject) {
  var checked by rememberSaveable { mutableStateOf(p.bool("checked")) }
  var mixed by rememberSaveable { mutableStateOf(p.bool("indeterminate")) }
  Checkbox(
    checked = checked,
    onCheckedChange = {
      checked = it
      mixed = false
    },
    label = p.str("label"),
    description = p.str("description"),
    indeterminate = mixed,
    error = p.str("error")?.takeUnless { checked },
    variant = p.enum("variant", CheckboxSpec.Variant.Plain),
    enabled = !p.bool("disabled"),
  )
}

@Composable
private fun BadgeState(p: JSONObject) {
  val tone = p.enum("tone", BadgeSpec.Tone.Neutral)
  val size = p.enum("size", BadgeSpec.Size.Sm)
  if (p.has("count")) Badge(p.getInt("count"), max = p.optInt("max", 99), tone = tone, size = size)
  else Badge(p.str("label") ?: "", tone = tone, size = size, dot = p.bool("dot"), live = p.bool("live"), icon = icon(p.str("icon")))
}

@Composable
private fun AvatarState(p: JSONObject) {
  // size is a string in the states file, as on every platform
  val size = p.str("size")?.toInt()?.let { px -> AvatarSpec.Size.entries.first { it.value == px } } ?: AvatarSpec.Size.Size32
  val shape = p.str("shape")?.let { s -> AvatarSpec.Shape.entries.first { it.name.equals(s, ignoreCase = true) } }
  val status = p.str("status")?.let { s -> AvatarSpec.Status.entries.first { it.name.equals(s, ignoreCase = true) } }
  val names = p.optJSONArray("names")?.let { a -> List(a.length()) { a.getString(it) } }
  when {
    names != null -> AvatarGroup(names.map { AvatarPerson(it) }, size = size, max = p.optInt("max", 4), total = if (p.has("total")) p.getInt("total") else null)
    // Tap an agent to start or stop its twinkle
    p.str("kind") == "agent" -> {
      var working by remember { mutableStateOf(false) }
      AgentAvatar(
        p.str("seed") ?: "agent",
        androidx.compose.ui.Modifier.clickable { working = !working },
        name = p.str("label"),
        size = size,
        shape = shape,
        status = status,
        working = working,
      )
    }
    else -> Avatar(p.str("label"), size = size, shape = shape, status = status, seed = p.str("seed"))
  }
}

@Composable
private fun TextAreaState(p: JSONObject) {
  var text by rememberSaveable { mutableStateOf(p.str("value") ?: "") }
  TextArea(
    value = text,
    onValueChange = { text = it },
    label = p.str("label") ?: "",
    placeholder = p.str("placeholder"),
    hint = p.str("hint"),
    error = p.str("error"),
    optional = p.bool("optional"),
    counter = p.bool("counter"),
    maxLength = if (p.has("maxLength")) p.getInt("maxLength") else null,
    minRows = p.optInt("minRows", 3),
    expandable = p.bool("expandable"),
    enabled = !p.bool("disabled"),
  )
}

@Composable
private fun SegmentedControlState(p: JSONObject) {
  val labels = p.getJSONArray("options").let { a -> List(a.length()) { a.getString(it) } }
  val counts = p.optJSONArray("counts")
  val badges = p.optJSONArray("badges")
  val options = labels.mapIndexed { i, label ->
    SegmentOption(
      label,
      label,
      count = counts?.takeIf { i < it.length() && !it.isNull(i) }?.getInt(i),
      badge = badges?.takeIf { i < it.length() && !it.isNull(i) }?.getString(i),
    )
  }
  var selected by rememberSaveable { mutableStateOf(p.str("value") ?: labels.first()) }
  SegmentedControl(
    label = "Options",
    selected = selected,
    onSelect = { selected = it },
    options = options,
    variant = p.enum("variant", SegmentedControlSpec.Variant.Buttons),
    size = p.enum("size", SegmentedControlSpec.Size.Md),
    enabled = !p.bool("disabled"),
  )
}

/** Typing all six digits checks the code: 000000 fails, any other code passes; a tap on the field starts over */
@Composable
private fun OtpInputState(p: JSONObject) {
  var code by rememberSaveable { mutableStateOf(p.str("value") ?: "") }
  var status by remember { mutableStateOf(p.enum("status", OtpInputSpec.Status.Idle)) }
  LaunchedEffect(status) {
    if (status == OtpInputSpec.Status.Verifying && p.str("status") == null) {
      delay(1200)
      status = if (code.all { it == '0' }) OtpInputSpec.Status.Error else OtpInputSpec.Status.Success
    }
  }
  OtpInput(
    value = code,
    onValueChange = { code = it; if (status == OtpInputSpec.Status.Error) status = OtpInputSpec.Status.Idle },
    length = p.optInt("length", 6),
    separator = p.bool("separator"),
    numeric = p.optBoolean("numeric", true),
    status = status,
    errorMessage = p.str("errorMessage") ?: "That code didn't work. Check it and try again.",
    onResend = if (p.bool("resend")) ({}) else null,
    enabled = !p.bool("disabled"),
    onComplete = { status = OtpInputSpec.Status.Verifying },
  )
}

@Composable
private fun TagInputState(p: JSONObject) {
  var tags by rememberSaveable {
    mutableStateOf(p.optJSONArray("tags")?.let { a -> List(a.length()) { a.getString(it) } } ?: emptyList())
  }
  TagInput(
    tags = tags,
    onTagsChange = { tags = it },
    label = p.str("label") ?: "",
    placeholder = p.str("placeholder") ?: "Add…",
    hint = p.str("hint"),
    error = p.str("error"),
    optional = p.bool("optional"),
    max = if (p.has("max")) p.getInt("max") else null,
    avatar = p.bool("avatar"),
    enabled = !p.bool("disabled"),
    validate = if (p.bool("avatar") || p.str("label") == "Invite") ({ v -> if ('@' in v && '.' in v.substringAfter('@')) null else "Enter a full email address" }) else null,
  )
}

/** A tap rolls to a new number */
@Composable
private fun NumberTickerState(p: JSONObject) {
  val start = if (p.has("number")) p.getDouble("number") else Double.NaN
  var value by remember { mutableStateOf(start) }
  val format = when (p.str("format")) {
    "currency" -> java.text.NumberFormat.getCurrencyInstance(java.util.Locale.US).apply { currency = java.util.Currency.getInstance(p.str("currency") ?: "USD") }
    "percent" -> java.text.NumberFormat.getPercentInstance(java.util.Locale.US).apply { maximumFractionDigits = 2 }
    else -> java.text.NumberFormat.getNumberInstance(java.util.Locale.US)
  }
  NumberTicker(
    value,
    Modifier.clickable(enabled = !start.isNaN(), onClickLabel = "Change the number") { value = start * (0.6 + Math.random() * 0.8) },
    format = format,
    style = p.textStyle(),
  )
}

/** A tap on an action shows that the buttons respond; the frame stays */
@Composable
private fun EmptyStateState(p: JSONObject) {
  val actions = p.optJSONArray("actions")?.let { a -> List(a.length()) { a.getString(it) } }
  var tapped by remember { mutableStateOf<String?>(null) }
  EmptyState(
    title = p.str("title") ?: "",
    text = tapped?.let { "You tapped $it." } ?: p.str("text"),
    icon = if (p.has("icon") && !p.optBoolean("icon", true)) null else dev.stylebase.SBIcons.File,
    bare = p.bool("bare"),
    tall = p.bool("tall"),
    actions = if (actions != null) ({ actions.forEach { a -> Button(onClick = { tapped = a }, label = a, variant = ButtonSpec.Variant.Secondary, size = ButtonSpec.Size.Sm) } }) else null,
  )
}

/** A tap replays the staggered entrance */
@Composable
private fun ChangeSummaryState(p: JSONObject) {
  val changes = p.optJSONArray("changes")?.let { a ->
    List(a.length()) { i ->
      val o = a.getJSONObject(i)
      MetricChange(
        o.getString("label"),
        o.getString("change"),
        tone = o.enum("tone", ChangeSummarySpec.Tone.Neutral),
        direction = o.str("direction")?.let { d -> ChangeSummarySpec.Direction.entries.first { it.name.equals(d, ignoreCase = true) } },
      )
    }
  } ?: emptyList()
  var run by remember { mutableStateOf(0) }
  androidx.compose.runtime.key(run) {
    ChangeSummary(
      changes,
      Modifier.clickable(onClickLabel = "Replay") { run++ },
      title = p.str("title") ?: "What's changed",
      period = p.str("period"),
    )
  }
}

@Composable
private fun ReactionBarState(p: JSONObject) {
  val r = p.optJSONObject("reactions")
  ReactionBar(
    reactions = Reaction.entries.mapNotNull { k ->
      r?.optJSONObject(k.name.lowercase())?.let { o -> k to ReactionState(o.optInt("count", 0), o.optBoolean("active", false)) }
    }.toMap(),
    actions = p.optJSONArray("actions")?.let { a -> List(a.length()) { i -> Reaction.entries.first { it.name.equals(a.getString(i), ignoreCase = true) } } } ?: Reaction.entries,
  )
}

/** Steps tick off with a tap; the first state plays itself until touched */
@Composable
private fun ProgressTrackerState(p: JSONObject) {
  val steps = p.getJSONArray("steps").let { a ->
    List(a.length()) { i -> a.getJSONObject(i).let { ProgressStep(it.getString("id"), it.getString("label"), done = it.optBoolean("done", false)) } }
  }
  ProgressTracker(steps, title = p.str("title") ?: "Getting started", autoPlay = p.str("title") == null && steps.size == 4)
}

/** Phases advance on their own; a tap finishes it, another starts it over */
@Composable
private fun ThinkingLoaderState(p: JSONObject) {
  var done by remember { mutableStateOf(p.bool("done")) }
  val phases = p.optJSONArray("phases")?.let { a -> List(a.length()) { a.getString(it) } } ?: ThinkingPhases
  ThinkingLoader(
    Modifier.clickable(onClickLabel = if (done) "Start over" else "Finish") { done = !done },
    phases = phases,
    loop = true,
    done = done,
    size = p.enum("size", ThinkingLoaderSpec.Size.Md),
    variant = p.enum("variant", ThinkingLoaderSpec.Variant.Pill),
  )
}

private fun JSONObject.author() = ThreadAuthor(getString("name"), assistant = optBoolean("assistant", false))

/** Replies post; with an assistant, it thinks for a moment and answers */
@Composable
private fun CommentThreadState(p: JSONObject) {
  val now = remember { System.currentTimeMillis() }
  val messages = p.getJSONArray("messages").let { a ->
    List(a.length()) { i ->
      val o = a.getJSONObject(i)
      ThreadMessage(
        o.getString("id"),
        o.getJSONObject("author").author(),
        now - o.optLong("minutesAgo", 0) * 60_000L,
        o.optString("text"),
        status = o.str("status"),
        details = o.optJSONArray("details")?.let { d -> List(d.length()) { d.getString(it) } } ?: emptyList(),
      )
    }
  }
  val assistant = p.optJSONObject("assistant")?.author()
  var closed by remember { mutableStateOf(false) }
  if (closed) {
    BasicText("Closed – tap to open again", Modifier.clickable { closed = false }, style = SBText.Footnote.style(StylebaseTheme.current, StylebaseTheme.current.colors.muted.current))
    return
  }
  CommentThread(
    messages,
    currentUser = p.getJSONObject("currentUser").author(),
    title = p.str("title") ?: "Comment",
    assistant = assistant,
    onReply = if (assistant != null) ({ text: String ->
      delay(1500)
      ThreadMessage("a-${System.currentTimeMillis()}", assistant, System.currentTimeMillis(), "", status = "Edit completed", details = listOf("Looked at “$text”", "Changed nothing – this is the catalog"))
    }) else null,
    onClose = if (p.bool("close")) ({ closed = true }) else null,
  )
}

/** Dismissing brings the next notice up; the last one dismissed starts the stack over */
@Composable
private fun NotificationStackState(p: JSONObject) {
  val notices = p.getJSONArray("notices").let { a ->
    List(a.length()) { i ->
      val o = a.getJSONObject(i)
      Notice(
        o.getString("id"),
        o.getString("title"),
        o.getString("text"),
        badge = o.str("badge"),
        action = o.optJSONObject("action")?.let { NoticeAction(it.getString("label"), external = it.optBoolean("external", false)) },
        pattern = o.enum("pattern", NotificationStackSpec.Pattern.Orbit),
      )
    }
  }
  var round by remember { mutableStateOf(0) }
  var left by remember { mutableStateOf(notices.size) }
  androidx.compose.runtime.key(round) {
    NotificationStack(notices, onDismiss = { if (--left == 0) { left = notices.size; round++ } })
  }
}

@Composable
private fun DecisionInboxState(p: JSONObject) {
  val decisions = p.getJSONArray("decisions").let { a ->
    List(a.length()) { i ->
      val o = a.getJSONObject(i)
      Decision(o.getString("id"), o.getString("title"), o.getString("primary"), o.getString("secondary"), detail = o.str("detail"), collapsed = o.bool("collapsed"))
    }
  }
  DecisionInbox(decisions)
}

/** Actions turn into their done text; Close hides the panel until tapped */
@Composable
private fun TipsPanelState(p: JSONObject) {
  val tips = p.getJSONArray("tips").let { a ->
    List(a.length()) { i ->
      val o = a.getJSONObject(i)
      Tip(o.getString("id"), o.getString("title"), o.getString("description"), o.getString("action"), doneLabel = o.str("doneLabel"), primary = o.bool("primary"))
    }
  }
  var closed by remember { mutableStateOf(false) }
  if (closed) {
    BasicText("Closed – tap to open again", Modifier.clickable { closed = false }, style = SBText.Footnote.style(StylebaseTheme.current, StylebaseTheme.current.colors.muted.current))
    return
  }
  TipsPanel(tips, title = p.str("title") ?: "Tips", onClose = if (p.bool("close")) ({ closed = true }) else null)
}

/** A working select: picking an option changes the value */
@Composable
private fun SelectState(p: JSONObject) {
  val options = p.getJSONArray("options").let { a ->
    List(a.length()) { i -> a.getJSONObject(i).let { SelectOption(it.getString("value"), it.getString("label"), description = it.str("description"), disabled = it.bool("disabled")) } }
  }
  var value by rememberSaveable { mutableStateOf(p.str("value")) }
  Select(
    options,
    value = value,
    onChange = { value = it },
    label = p.str("label"),
    hint = p.str("hint"),
    error = if (value == null) p.str("error") else null,
    optional = p.bool("optional"),
    size = p.enum("size", SelectSpec.Size.Md),
    enabled = !p.bool("disabled"),
  )
}

/** A working combobox: typing filters, picking sets the value (or adds and removes chips) */
@Composable
private fun ComboboxState(p: JSONObject) {
  val options = p.getJSONArray("options").let { a ->
    List(a.length()) { i -> a.getJSONObject(i).let { ComboboxOption(it.getString("value"), it.getString("label"), group = it.str("group"), disabled = it.bool("disabled")) } }
  }
  if (p.bool("multiple")) {
    var values by rememberSaveable {
      mutableStateOf(p.optJSONArray("values")?.let { a -> List(a.length()) { a.getString(it) } } ?: emptyList())
    }
    Combobox(
      options,
      values = values,
      onChange = { values = it },
      label = p.str("label"),
      placeholder = p.str("placeholder") ?: "Add",
      hint = p.str("hint"),
      error = if (values.isEmpty()) p.str("error") else null,
      optional = p.bool("optional"),
      enabled = !p.bool("disabled"),
      accessibilityLabel = p.str("accessibilityLabel"),
    )
  } else {
    var value by rememberSaveable { mutableStateOf(p.str("value")) }
    Combobox(
      options,
      value = value,
      onChange = { value = it },
      label = p.str("label"),
      placeholder = p.str("placeholder") ?: "Search…",
      hint = p.str("hint"),
      error = if (value == null) p.str("error") else null,
      optional = p.bool("optional"),
      clearable = p.bool("clearable"),
      enabled = !p.bool("disabled"),
      accessibilityLabel = p.str("accessibilityLabel"),
    )
  }
}

private fun menuIcon(name: String?) = when (name) {
  "pencil" -> SBIcons.Pencil
  "copy" -> SBIcons.Copy
  "share" -> SBIcons.Share
  "trash" -> SBIcons.Trash
  "external" -> SBIcons.ExternalLink
  "folder" -> SBIcons.Folder
  "archive" -> SBIcons.Archive
  else -> null
}

/** An Options button that opens the real menu; a choice moves the check, the other picks just close it */
@Composable
private fun DropdownMenuState(p: JSONObject) {
  var open by remember { mutableStateOf(false) }
  var pick by rememberSaveable { mutableStateOf<String?>(null) }
  fun items(a: org.json.JSONArray?): List<MenuItem> = if (a == null) emptyList() else List(a.length()) { i ->
    val o = a.getJSONObject(i)
    val label = o.getString("label")
    MenuItem(
      label,
      onClick = { if (o.has("checked")) pick = label },
      description = o.str("description"),
      icon = menuIcon(o.str("icon")),
      checked = if (o.has("checked")) (pick?.let { it == label } ?: o.getBoolean("checked")) else null,
      danger = o.bool("danger"),
      shortcut = o.str("shortcut"),
      divider = o.bool("divider"),
      disabled = o.bool("disabled"),
      submenu = items(o.optJSONArray("submenu")),
    )
  }
  androidx.compose.foundation.layout.Box {
    Button(onClick = { open = !open }, label = "Options", variant = ButtonSpec.Variant.Secondary, size = ButtonSpec.Size.Sm)
    DropdownMenu(
      items(p.optJSONArray("items")),
      expanded = open,
      onDismissRequest = { open = false },
      title = p.str("title"),
      empty = p.str("empty"),
    )
  }
}

/** Regenerate writes for a moment, then adds a version and the switcher jumps to it */
@Composable
private fun MessageActionsState(p: JSONObject) {
  var versions by remember { mutableStateOf(p.optInt("versions", 1)) }
  var writing by remember { mutableStateOf(p.bool("regenerating")) }
  LaunchedEffect(writing) {
    if (writing) {
      delay(1500)
      writing = false
      versions++
    }
  }
  MessageActions(
    text = p.str("text"),
    actions = p.optJSONArray("actions")?.let { a -> List(a.length()) { i -> MessageAction.entries.first { it.name.equals(a.getString(i), ignoreCase = true) } } } ?: MessageAction.entries,
    versions = versions,
    defaultVersion = if (p.has("version")) p.getInt("version") else null,
    regenerating = writing,
    onRegenerate = { writing = true },
  )
}

/** A running call finishes after a few seconds; Retry runs a failed one again, and it succeeds */
@Composable
private fun ToolCallCardState(p: JSONObject) {
  var status by remember { mutableStateOf(ToolCallStatus.entries.first { it.name.equals(p.getString("status"), ignoreCase = true) }) }
  var started by remember { mutableStateOf(System.currentTimeMillis() - p.optLong("duration")) }
  var took by remember { mutableStateOf(if (status == ToolCallStatus.Running) null else p.optLong("duration")) }
  LaunchedEffect(status) {
    if (status == ToolCallStatus.Running) {
      delay(2500)
      took = System.currentTimeMillis() - started
      status = ToolCallStatus.Success
    }
  }
  ToolCallCard(
    p.getString("name"),
    status,
    summary = p.str("summary"),
    icon = when (p.str("icon")) { "search" -> SBIcons.Search; "page" -> SBIcons.FileText; "deals" -> SBIcons.Briefcase; else -> null },
    args = p.optJSONObject("args")?.toString(),
    result = p.optJSONObject("result")?.toString(),
    error = p.str("error"),
    startedAt = started,
    duration = took,
    defaultOpen = p.bool("open"),
    onRetry = if (p.bool("retry")) ({
      started = System.currentTimeMillis()
      took = null
      status = ToolCallStatus.Running
    }) else null,
  )
}

private fun JSONObject.strings(key: String): List<String>? = optJSONArray(key)?.let { a -> List(a.length()) { a.getString(it) } }

/** The filters you pick stay picked */
@Composable
private fun FilterMenuState(p: JSONObject) {
  val groups = p.getJSONArray("groups").let { a ->
    List(a.length()) { i ->
      val g = a.getJSONObject(i)
      val o = g.getJSONArray("options")
      FilterGroup(g.getString("id"), g.getString("label"), List(o.length()) { j -> o.getJSONObject(j).let { FilterOption(it.getString("id"), it.getString("label")) } }, g.str("chipPrefix"))
    }
  }
  var value by remember { mutableStateOf(p.optJSONObject("value")?.let { v -> v.keys().asSequence().associateWith { v.strings(it).orEmpty() } } ?: emptyMap()) }
  FilterMenu(groups, value, onChange = { value = it }, title = p.str("title") ?: "Filters", defaultOpen = p.strings("defaultOpen"))
}

/** Continue finishes a step */
@Composable
private fun ProfileMenuState(p: JSONObject) {
  val setup = p.optJSONObject("setup")
  var done by remember { mutableStateOf(setup?.optInt("done") ?: 0) }
  ProfileMenu(
    p.getString("name"),
    p.getString("email"),
    items = p.optJSONArray("items")?.let { a ->
      List(a.length()) { i ->
        val o = a.getJSONObject(i)
        ProfileMenuItem(o.getString("id"), o.getString("label"), icon = when (o.str("icon")) { "settings" -> SBIcons.Settings; "docs" -> SBIcons.Docs; "apps" -> SBIcons.Apps; "logout" -> SBIcons.Logout; else -> null }, badge = o.str("badge"))
      }
    } ?: DefaultProfileMenuItems,
    setup = setup?.let { ProfileSetup(done, it.getInt("total"), it.str("next"), onContinue = { done++ }) },
  )
}

/** A button that opens the real dialog; an alert's confirm takes a moment */
@Composable
private fun DialogState(p: JSONObject) {
  var open by remember { mutableStateOf(false) }
  val t = StylebaseTheme.current
  val body: (@Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit)? = p.str("body")?.let { text ->
    { BasicText(text, style = SBText.Footnote.style(t, t.colors.main.resolve(t.isDark))) }
  }
  Button(onClick = { open = true }, label = "Open ${p.getString("title")}", variant = ButtonSpec.Variant.Secondary, size = ButtonSpec.Size.Sm)
  if (p.bool("alert")) {
    AlertDialog(
      open,
      onDismissRequest = { open = false },
      title = p.getString("title"),
      onConfirm = { delay(1200) },
      description = p.str("description"),
      confirmLabel = p.str("confirmLabel") ?: "Confirm",
      cancelLabel = p.str("cancelLabel") ?: "Cancel",
      danger = p.bool("danger"),
      content = body,
    )
  } else {
    val actions = p.optJSONArray("actions")
    Dialog(
      open,
      onDismissRequest = { open = false },
      title = p.getString("title"),
      description = p.str("description"),
      footer = actions?.let { a ->
        {
          for (i in 0 until a.length()) {
            val o = a.getJSONObject(i)
            Button(onClick = { open = false }, label = o.getString("label"), variant = if (o.str("variant") == "secondary") ButtonSpec.Variant.Secondary else ButtonSpec.Variant.Primary)
          }
        }
      },
      content = body,
    )
  }
}

/** A button with the real popover: titled opens under it, text above it at the end, fit beside it (on a phone: under or over) */
@Composable
private fun PopoverState(p: JSONObject) {
  var open by remember { mutableStateOf(false) }
  val t = StylebaseTheme.current
  val name = p.str("title") ?: "Details"
  val (side, align) = when {
    p.has("width") && p.has("title") -> PopoverSpec.Side.Bottom to PopoverSpec.Align.Start
    p.has("width") -> PopoverSpec.Side.Top to PopoverSpec.Align.End
    else -> PopoverSpec.Side.Right to PopoverSpec.Align.Center
  }
  androidx.compose.foundation.layout.Box {
    Button(onClick = { open = !open }, label = name, variant = ButtonSpec.Variant.Secondary, size = ButtonSpec.Size.Sm)
    Popover(
      open,
      onDismissRequest = { open = false },
      title = p.str("title"),
      description = p.str("description"),
      side = side,
      align = align,
      width = if (p.has("width")) p.getInt("width").dp else null,
    ) {
      BasicText(p.getString("body"), style = SBText.Subheadline.style(t, t.colors.main.resolve(t.isDark)))
    }
  }
}
