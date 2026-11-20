package dev.stylebase

import androidx.compose.runtime.Composable
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.dp
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.ParameterizedRobolectricTestRunner
import org.robolectric.ParameterizedRobolectricTestRunner.Parameters
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

// Each test renders one state of specs/<component>.states.json in light and dark, at font scale 1 and 2.
// Record: ./gradlew :stylebase:recordRoborazziDebug · compare: ./gradlew :stylebase:verifyRoborazziDebug

@Composable
internal fun ButtonState(p: JsonObject) {
  Button(
    onClick = {},
    label = p.str("label"),
    variant = ButtonSpec.Variant.entries.first { it.name.equals(p.str("variant") ?: "primary", ignoreCase = true) },
    size = ButtonSpec.Size.entries.first { it.name.equals(p.str("size") ?: "md", ignoreCase = true) },
    icon = when (p.str("icon")) {
      "plus" -> SBIcons.Plus
      "ellipsis" -> SBIcons.Ellipsis
      else -> null
    },
    contentDescription = p.str("accessibilityLabel"),
    loading = p.bool("loading"),
    enabled = !p.bool("disabled"),
  )
}

@Composable
internal fun TextFieldState(p: JsonObject) {
  TextField(
    value = p.str("value") ?: "",
    onValueChange = {},
    label = p.str("label") ?: "",
    placeholder = p.str("placeholder"),
    hint = p.str("hint"),
    error = p.str("error"),
    optional = p.bool("optional"),
    counter = p.bool("counter"),
    maxLength = p.int("maxLength"),
    size = TextFieldSpec.Size.entries.first { it.name.equals(p.str("size") ?: "md", ignoreCase = true) },
    enabled = !p.bool("disabled"),
  )
}

@Composable
internal fun SwitchState(p: JsonObject) {
  Switch(
    checked = p.bool("checked"),
    onCheckedChange = {},
    label = p.str("label"),
    description = p.str("description"),
    placement = SwitchSpec.Placement.entries.first { it.name.equals(p.str("placement") ?: "start", ignoreCase = true) },
    size = SwitchSpec.Size.entries.first { it.name.equals(p.str("size") ?: "md", ignoreCase = true) },
    enabled = !p.bool("disabled"),
  )
}

private fun icon(name: String?) = when (name) {
  "plus" -> SBIcons.Plus
  "ellipsis" -> SBIcons.Ellipsis
  else -> null
}

@Composable
internal fun IconButtonState(p: JsonObject) {
  IconButton(
    onClick = {},
    icon = icon(p.str("icon"))!!,
    contentDescription = p.str("label")!!,
    variant = IconButtonSpec.Variant.entries.first { it.name.equals(p.str("variant") ?: "ghost", ignoreCase = true) },
    size = IconButtonSpec.Size.entries.first { it.name.equals(p.str("size") ?: "md", ignoreCase = true) },
    pressed = if (p.containsKey("pressed")) p.bool("pressed") else null,
    enabled = !p.bool("disabled"),
  )
}

@Composable
internal fun CheckboxState(p: JsonObject) {
  Checkbox(
    checked = p.bool("checked"),
    onCheckedChange = {},
    label = p.str("label"),
    description = p.str("description"),
    indeterminate = p.bool("indeterminate"),
    error = p.str("error"),
    variant = CheckboxSpec.Variant.entries.first { it.name.equals(p.str("variant") ?: "plain", ignoreCase = true) },
    enabled = !p.bool("disabled"),
  )
}

@Composable
internal fun BadgeState(p: JsonObject) {
  val tone = BadgeSpec.Tone.entries.first { it.name.equals(p.str("tone") ?: "neutral", ignoreCase = true) }
  val size = BadgeSpec.Size.entries.first { it.name.equals(p.str("size") ?: "sm", ignoreCase = true) }
  val count = p.int("count")
  if (count != null) Badge(count, max = p.int("max") ?: 99, tone = tone, size = size)
  else Badge(p.str("label") ?: "", tone = tone, size = size, dot = p.bool("dot"), live = p.bool("live"), icon = icon(p.str("icon")))
}

@Composable
internal fun SkeletonState(p: JsonObject) {
  Skeleton(
    width = p.int("width")?.dp ?: androidx.compose.ui.unit.Dp.Unspecified,
    height = (p.int("height") ?: 12).dp,
    radius = p.int("radius")?.dp,
    line = p.str("line")?.let { l -> SBText.entries.first { it.name.equals(l, ignoreCase = true) } },
  )
}

@Composable
internal fun AvatarState(p: JsonObject) {
  // size is a string in the states file, as on every platform
  val size = p.str("size")?.toInt()?.let { px -> AvatarSpec.Size.entries.first { it.value == px } } ?: AvatarSpec.Size.Size32
  val shape = p.str("shape")?.let { s -> AvatarSpec.Shape.entries.first { it.name.equals(s, ignoreCase = true) } }
  val status = p.str("status")?.let { s -> AvatarSpec.Status.entries.first { it.name.equals(s, ignoreCase = true) } }
  val names = p["names"]?.jsonArray?.map { it.jsonPrimitive.content }
  when {
    names != null -> AvatarGroup(names.map { AvatarPerson(it) }, size = size, max = p.int("max") ?: 4, total = p.int("total"))
    p.str("kind") == "agent" -> AgentAvatar(p.str("seed") ?: "agent", name = p.str("label"), size = size, shape = shape, status = status)
    else -> Avatar(p.str("label"), size = size, shape = shape, status = status, seed = p.str("seed"))
  }
}

@Composable
internal fun TextAreaState(p: JsonObject) {
  TextArea(
    value = p.str("value") ?: "",
    onValueChange = {},
    label = p.str("label") ?: "",
    placeholder = p.str("placeholder"),
    hint = p.str("hint"),
    error = p.str("error"),
    optional = p.bool("optional"),
    counter = p.bool("counter"),
    maxLength = p.int("maxLength"),
    minRows = p.int("minRows") ?: 3,
    expandable = p.bool("expandable"),
    enabled = !p.bool("disabled"),
  )
}

@Composable
internal fun SegmentedControlState(p: JsonObject) {
  val labels = p["options"]!!.jsonArray.map { it.jsonPrimitive.content }
  val counts = p["counts"]?.jsonArray
  val badges = p["badges"]?.jsonArray
  val options = labels.mapIndexed { i, label ->
    SegmentOption(
      label,
      label,
      count = counts?.getOrNull(i)?.jsonPrimitive?.intOrNull,
      badge = badges?.getOrNull(i)?.jsonPrimitive?.takeIf { it.isString }?.content,
    )
  }
  SegmentedControl(
    label = "Options",
    selected = p.str("value") ?: labels.first(),
    onSelect = {},
    options = options,
    variant = SegmentedControlSpec.Variant.entries.first { it.name.equals(p.str("variant") ?: "buttons", ignoreCase = true) },
    size = SegmentedControlSpec.Size.entries.first { it.name.equals(p.str("size") ?: "md", ignoreCase = true) },
    enabled = !p.bool("disabled"),
  )
}

@Composable
internal fun SpinnerState(p: JsonObject) {
  Spinner(size = (p.int("diameter") ?: 14).dp, label = p.str("label"))
}

private fun JsonObject.textStyle() = str("text")?.let { n -> SBText.entries.first { it.name.equals(n, ignoreCase = true) } } ?: SBText.Body

@Composable
internal fun NumberTickerState(p: JsonObject) {
  val format = when (p.str("format")) {
    "currency" -> java.text.NumberFormat.getCurrencyInstance(java.util.Locale.US).apply { currency = java.util.Currency.getInstance(p.str("currency") ?: "USD") }
    "percent" -> java.text.NumberFormat.getPercentInstance(java.util.Locale.US).apply { maximumFractionDigits = 2 }
    else -> java.text.NumberFormat.getNumberInstance(java.util.Locale.US)
  }
  NumberTicker((p["number"] as? kotlinx.serialization.json.JsonPrimitive)?.content?.toDouble() ?: Double.NaN, format = format, style = p.textStyle())
}

@Composable
internal fun ShimmerTextState(p: JsonObject) {
  ShimmerText(p.str("label") ?: "", style = p.textStyle())
}

@Composable
internal fun TextRevealState(p: JsonObject) {
  TextReveal(
    p.str("label") ?: "",
    by = p.str("by")?.let { b -> TextRevealSpec.By.entries.first { it.name.equals(b, ignoreCase = true) } } ?: TextRevealSpec.By.Word,
    style = p.textStyle(),
  )
}

@Composable
internal fun OtpInputState(p: JsonObject) {
  OtpInput(
    value = p.str("value") ?: "",
    onValueChange = {},
    length = p.int("length") ?: 6,
    separator = p.bool("separator"),
    numeric = (p["numeric"] as? kotlinx.serialization.json.JsonPrimitive)?.content?.toBooleanStrictOrNull() ?: true,
    status = p.str("status")?.let { s -> OtpInputSpec.Status.entries.first { it.name.equals(s, ignoreCase = true) } } ?: OtpInputSpec.Status.Idle,
    errorMessage = p.str("errorMessage"),
    clearOnError = false,
    onResend = if (p.bool("resend")) ({}) else null,
    enabled = !p.bool("disabled"),
  )
}

@Composable
internal fun TagInputState(p: JsonObject) {
  TagInput(
    tags = p["tags"]?.jsonArray?.map { it.jsonPrimitive.content } ?: emptyList(),
    onTagsChange = {},
    label = p.str("label") ?: "",
    placeholder = p.str("placeholder") ?: "Add…",
    hint = p.str("hint"),
    error = p.str("error"),
    optional = p.bool("optional"),
    max = p.int("max"),
    avatar = p.bool("avatar"),
    enabled = !p.bool("disabled"),
  )
}

@Composable
internal fun EmptyStateState(p: JsonObject) {
  val actions = p["actions"]?.jsonArray?.map { it.jsonPrimitive.content }
  EmptyState(
    title = p.str("title") ?: "",
    text = p.str("text"),
    // icon false shows no tile
    icon = if ((p["icon"] as? kotlinx.serialization.json.JsonPrimitive)?.content == "false") null else SBIcons.File,
    bare = p.bool("bare"),
    tall = p.bool("tall"),
    actions = if (actions != null) ({ actions.forEach { Button(onClick = {}, label = it, variant = ButtonSpec.Variant.Secondary, size = ButtonSpec.Size.Sm) } }) else null,
  )
}

@Composable
internal fun ChangeSummaryState(p: JsonObject) {
  ChangeSummary(
    changes = p["changes"]?.jsonArray?.map { e ->
      val o = e.jsonObject
      MetricChange(
        o.str("label") ?: "",
        o.str("change") ?: "",
        tone = o.str("tone")?.let { s -> ChangeSummarySpec.Tone.entries.first { it.name.equals(s, ignoreCase = true) } } ?: ChangeSummarySpec.Tone.Neutral,
        direction = o.str("direction")?.let { s -> ChangeSummarySpec.Direction.entries.first { it.name.equals(s, ignoreCase = true) } },
      )
    } ?: emptyList(),
    title = p.str("title") ?: "What's changed",
    period = p.str("period"),
  )
}

@Composable
internal fun ReactionBarState(p: JsonObject) {
  val r = p["reactions"]?.jsonObject
  ReactionBar(
    reactions = Reaction.entries.mapNotNull { k ->
      r?.get(k.name.lowercase())?.jsonObject?.let { o -> k to ReactionState(o.int("count") ?: 0, o.bool("active")) }
    }.toMap(),
    actions = p["actions"]?.jsonArray?.map { a -> Reaction.entries.first { it.name.equals(a.jsonPrimitive.content, ignoreCase = true) } } ?: Reaction.entries,
  )
}

@Composable
internal fun ProgressTrackerState(p: JsonObject) {
  ProgressTracker(
    steps = p["steps"]?.jsonArray?.map { e ->
      val o = e.jsonObject
      ProgressStep(o.str("id") ?: "", o.str("label") ?: "", done = o.bool("done"))
    } ?: emptyList(),
    title = p.str("title") ?: "Getting started",
  )
}

@Composable
internal fun ThinkingLoaderState(p: JsonObject) {
  val doneLabel = p.str("doneLabel")
  ThinkingLoader(
    phases = p["phases"]?.jsonArray?.map { it.jsonPrimitive.content } ?: ThinkingPhases,
    phase = p.int("phase"),
    done = p.bool("done"),
    // Fixed here so snapshots stay stable
    doneLabel = { s -> doneLabel ?: "Thought for ${thinkingTook(s)}" },
    size = p.str("size")?.let { v -> ThinkingLoaderSpec.Size.entries.first { it.name.equals(v, ignoreCase = true) } } ?: ThinkingLoaderSpec.Size.Md,
    variant = p.str("variant")?.let { v -> ThinkingLoaderSpec.Variant.entries.first { it.name.equals(v, ignoreCase = true) } } ?: ThinkingLoaderSpec.Variant.Pill,
  )
}

private fun JsonObject.author(): ThreadAuthor = ThreadAuthor(str("name") ?: "", assistant = bool("assistant"))

/** minutesAgo becomes createdAt, so "3min ago" reads the same on every run */
@Composable
internal fun CommentThreadState(p: JsonObject) {
  val now = androidx.compose.runtime.remember { System.currentTimeMillis() }
  CommentThread(
    messages = p["messages"]?.jsonArray?.map { e ->
      val o = e.jsonObject
      ThreadMessage(
        o.str("id") ?: "",
        o.getValue("author").jsonObject.author(),
        now - (o.int("minutesAgo") ?: 0) * 60_000L,
        o.str("text") ?: "",
        status = o.str("status"),
        details = o["details"]?.jsonArray?.map { it.jsonPrimitive.content } ?: emptyList(),
      )
    } ?: emptyList(),
    currentUser = p.getValue("currentUser").jsonObject.author(),
    title = p.str("title") ?: "Comment",
    assistant = p["assistant"]?.jsonObject?.author(),
    onClose = if (p.bool("close")) ({}) else null,
  )
}

@Composable
internal fun NotificationStackState(p: JsonObject) {
  NotificationStack(
    p["notices"]?.jsonArray?.map { e ->
      val o = e.jsonObject
      Notice(
        o.str("id") ?: "",
        o.str("title") ?: "",
        o.str("text") ?: "",
        badge = o.str("badge"),
        action = o["action"]?.jsonObject?.let { a -> NoticeAction(a.str("label") ?: "", external = a.bool("external")) },
        pattern = o.str("pattern")?.let { v -> NotificationStackSpec.Pattern.entries.first { it.name.equals(v, ignoreCase = true) } } ?: NotificationStackSpec.Pattern.Orbit,
      )
    } ?: emptyList(),
  )
}

@Composable
internal fun DecisionInboxState(p: JsonObject) {
  DecisionInbox(
    p["decisions"]?.jsonArray?.map { e ->
      val o = e.jsonObject
      Decision(o.str("id") ?: "", o.str("title") ?: "", o.str("primary") ?: "", o.str("secondary") ?: "", detail = o.str("detail"), collapsed = o.bool("collapsed"))
    } ?: emptyList(),
  )
}

@Composable
internal fun TipsPanelState(p: JsonObject) {
  TipsPanel(
    p["tips"]?.jsonArray?.map { e ->
      val o = e.jsonObject
      Tip(o.str("id") ?: "", o.str("title") ?: "", o.str("description") ?: "", o.str("action") ?: "", doneLabel = o.str("doneLabel"), primary = o.bool("primary"))
    } ?: emptyList(),
    title = p.str("title") ?: "Tips",
    onClose = if (p.bool("close")) ({}) else null,
  )
}

internal fun selectOptions(p: JsonObject): List<SelectOption> =
  p["options"]?.jsonArray?.map { e ->
    val o = e.jsonObject
    SelectOption(o.str("value") ?: "", o.str("label") ?: "", description = o.str("description"), disabled = o.bool("disabled"))
  } ?: emptyList()

@Composable
internal fun SelectState(p: JsonObject) {
  Select(
    selectOptions(p),
    value = p.str("value"),
    onChange = {},
    label = p.str("label"),
    hint = p.str("hint"),
    error = p.str("error"),
    optional = p.bool("optional"),
    size = when (p.str("size")) { "sm" -> SelectSpec.Size.Sm; "lg" -> SelectSpec.Size.Lg; else -> SelectSpec.Size.Md },
    enabled = !p.bool("disabled"),
    accessibilityLabel = p.str("accessibilityLabel"),
  )
}

internal fun comboboxOptions(p: JsonObject): List<ComboboxOption> =
  p["options"]?.jsonArray?.map { e ->
    val o = e.jsonObject
    ComboboxOption(o.str("value") ?: "", o.str("label") ?: "", group = o.str("group"), disabled = o.bool("disabled"))
  } ?: emptyList()

@Composable
internal fun ComboboxState(p: JsonObject) {
  if (p.bool("multiple")) {
    Combobox(
      comboboxOptions(p),
      values = p["values"]?.jsonArray?.map { it.jsonPrimitive.content } ?: emptyList(),
      onChange = {},
      label = p.str("label"),
      placeholder = p.str("placeholder") ?: "Add",
      hint = p.str("hint"),
      error = p.str("error"),
      optional = p.bool("optional"),
      enabled = !p.bool("disabled"),
      accessibilityLabel = p.str("accessibilityLabel"),
    )
  } else {
    Combobox(
      comboboxOptions(p),
      value = p.str("value"),
      onChange = {},
      label = p.str("label"),
      placeholder = p.str("placeholder") ?: "Search…",
      hint = p.str("hint"),
      error = p.str("error"),
      optional = p.bool("optional"),
      clearable = p.bool("clearable"),
      enabled = !p.bool("disabled"),
      accessibilityLabel = p.str("accessibilityLabel"),
    )
  }
}

/** The glyphs Dropdown Menu's states name */
internal fun menuIcon(name: String?): androidx.compose.ui.graphics.vector.ImageVector? = when (name) {
  "pencil" -> SBIcons.Pencil
  "copy" -> SBIcons.Copy
  "share" -> SBIcons.Share
  "trash" -> SBIcons.Trash
  "external" -> SBIcons.ExternalLink
  "folder" -> SBIcons.Folder
  "archive" -> SBIcons.Archive
  else -> null
}

internal fun menuItems(list: kotlinx.serialization.json.JsonArray?): List<MenuItem> =
  list?.map { e ->
    val o = e.jsonObject
    MenuItem(
      o.str("label") ?: "",
      description = o.str("description"),
      icon = menuIcon(o.str("icon")),
      checked = (o["checked"] as? JsonPrimitive)?.boolean,
      danger = o.bool("danger"),
      shortcut = o.str("shortcut"),
      divider = o.bool("divider"),
      disabled = o.bool("disabled"),
      keepOpen = o.bool("keepOpen"),
      submenu = menuItems(o["submenu"]?.jsonArray),
    )
  } ?: emptyList()

/** The open panel, drawn in place as the gallery does: a popup isn't in the capture */
@Composable
internal fun DropdownMenuState(p: JsonObject) {
  DropdownMenuPanel(menuItems(p["items"]?.jsonArray), title = p.str("title"), empty = p.str("empty") ?: "Nothing here yet", onPick = {})
}

@Composable
internal fun MessageActionsState(p: JsonObject) {
  MessageActions(
    text = p.str("text"),
    actions = p["actions"]?.jsonArray?.map { a -> MessageAction.entries.first { it.name.equals(a.jsonPrimitive.content, ignoreCase = true) } } ?: MessageAction.entries,
    versions = p.int("versions") ?: 1,
    defaultVersion = p.int("version"),
    regenerating = p.bool("regenerating"),
  )
}

@Composable
internal fun ToolCallCardState(p: JsonObject) {
  val status = ToolCallStatus.entries.first { it.name.equals(p.str("status"), ignoreCase = true) }
  val duration = (p["duration"] as? JsonPrimitive)?.content?.toLong()
  // A running card started duration ago, so its timer (held still without motion) reads that time
  val started = androidx.compose.runtime.remember { System.currentTimeMillis() }
  ToolCallCard(
    p.str("name") ?: "",
    status,
    summary = p.str("summary"),
    icon = when (p.str("icon")) { "search" -> SBIcons.Search; "page" -> SBIcons.FileText; "deals" -> SBIcons.Briefcase; else -> null },
    args = p["args"]?.toString(),
    result = p["result"]?.toString(),
    error = p.str("error"),
    startedAt = if (status == ToolCallStatus.Running && duration != null) started - duration else null,
    duration = if (status == ToolCallStatus.Running) null else duration,
    defaultOpen = p.bool("open"),
    onRetry = if (p.bool("retry")) ({}) else null,
  )
}

@Composable
internal fun EmailDraftState(p: JsonObject) {
  EmailDraft(
    reference = p.str("reference") ?: "SUB-1182",
    account = p.str("account") ?: "Northwind Logistics",
    amount = p.str("amount") ?: "\$8,900",
    status = p.str("status") ?: "Renews in 5 days",
    agent = p.str("agent") ?: "Renewal agent",
    attachment = if (p.containsKey("attachment")) p.str("attachment") else "Renewal-quote.pdf",
  )
}

@Composable
internal fun SmartRecommendationState(p: JsonObject) {
  SmartRecommendation(
    p["options"]?.jsonArray?.map { e ->
      val o = e.jsonObject
      Recommendation(o.str("id") ?: "", o.str("label") ?: "", o.str("reason") ?: "", o.int("signal") ?: 0)
    } ?: emptyList(),
    title = p.str("title") ?: "Smart recommendation",
    defaultOpen = (p["defaultOpen"] as? JsonPrimitive)?.boolean ?: true,
  )
}

internal fun filterGroups(p: JsonObject): List<FilterGroup> =
  p["groups"]?.jsonArray?.map { e ->
    val g = e.jsonObject
    FilterGroup(
      g.str("id") ?: "",
      g.str("label") ?: "",
      g["options"]?.jsonArray?.map { o -> FilterOption(o.jsonObject.str("id") ?: "", o.jsonObject.str("label") ?: "") } ?: emptyList(),
      chipPrefix = g.str("chipPrefix"),
    )
  } ?: emptyList()

@Composable
internal fun FilterMenuState(p: JsonObject) {
  FilterMenu(
    filterGroups(p),
    value = p["value"]?.jsonObject?.mapValues { (_, v) -> v.jsonArray.map { it.jsonPrimitive.content } } ?: emptyMap(),
    onChange = {},
    title = p.str("title") ?: "Filters",
    defaultOpen = p["defaultOpen"]?.jsonArray?.map { it.jsonPrimitive.content },
  )
}

/** Profile Menu's own glyphs, by the names its states use */
internal fun profileIcon(name: String?) = when (name) {
  "settings" -> SBIcons.Settings
  "docs" -> SBIcons.Docs
  "apps" -> SBIcons.Apps
  "logout" -> SBIcons.Logout
  else -> null
}

@Composable
internal fun ProfileMenuState(p: JsonObject) {
  val setup = p["setup"]?.jsonObject
  ProfileMenu(
    p.str("name") ?: "",
    p.str("email") ?: "",
    items = p["items"]?.jsonArray?.map { e ->
      val o = e.jsonObject
      ProfileMenuItem(o.str("id") ?: "", o.str("label") ?: "", icon = profileIcon(o.str("icon")), badge = o.str("badge"))
    } ?: DefaultProfileMenuItems,
    setup = setup?.let { ProfileSetup(it.int("done") ?: 0, it.int("total") ?: 0, it.str("next")) },
  )
}

/** The open card as a phone shows it – a sheet, square at the bottom – drawn in place, as the gallery does: the dialog's window isn't in the capture */
@Composable
internal fun DialogState(p: JsonObject) {
  val body = p.str("body")
  if (p.bool("alert")) {
    AlertPanel(
      p.str("title") ?: "",
      p.str("description"),
      p.str("confirmLabel") ?: "Confirm",
      p.str("cancelLabel") ?: "Cancel",
      p.bool("danger"),
      busy = false,
      sheet = true,
      bottom = 16.dp,
      content = body?.let { { DialogText(it) } },
    )
  } else {
    val actions = p["actions"]?.jsonArray?.map { it.jsonObject }
    DialogPanel(
      p.str("title") ?: "",
      p.str("description"),
      alert = false,
      onClose = {},
      closeLabel = "Close",
      sheet = true,
      bottom = 16.dp,
      footer = actions?.let {
        {
          for (a in it) {
            Button(
              onClick = {},
              label = a.str("label"),
              variant = if (a.str("variant") == "secondary") ButtonSpec.Variant.Secondary else ButtonSpec.Variant.Primary,
            )
          }
        }
      },
      content = body?.let { { DialogText(it) } },
    )
  }
}

/** The open card alone, drawn in place as the gallery does: a popup isn't in the capture */
@Composable
internal fun PopoverState(p: JsonObject) {
  PopoverCard(p.str("title"), p.str("description"), p.int("width")?.dp) {
    p.str("body")?.let { PopoverText(it) }
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class ButtonSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("button", case) { ButtonState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("button")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class TextFieldSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("text-field", case) { TextFieldState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("text-field")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class SwitchSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("switch", case) { SwitchState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("switch")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class IconButtonSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("icon-button", case) { IconButtonState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("icon-button")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class CheckboxSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("checkbox", case) { CheckboxState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("checkbox")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class BadgeSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("badge", case) { BadgeState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("badge")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class SpinnerSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("spinner", case) { SpinnerState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("spinner")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class SkeletonSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("skeleton", case) { SkeletonState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("skeleton")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class AvatarSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("avatar", case) { AvatarState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("avatar")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class TextAreaSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("text-area", case) { TextAreaState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("text-area")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class SegmentedControlSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("segmented-control", case) { SegmentedControlState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("segmented-control")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class NumberTickerSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("number-ticker", case) { NumberTickerState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("number-ticker")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class ShimmerLoaderSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("shimmer-loader", case) { ShimmerTextState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("shimmer-loader")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class TextRevealSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("text-reveal", case) { TextRevealState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("text-reveal")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class OtpInputSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("otp-input", case) { OtpInputState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("otp-input")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class TagInputSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("tag-input", case) { TagInputState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("tag-input")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class EmptyStateSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("empty-state", case) { EmptyStateState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("empty-state")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class ChangeSummarySnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("change-summary", case) { ChangeSummaryState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("change-summary")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class ReactionBarSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("reaction-bar", case) { ReactionBarState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("reaction-bar")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class ProgressTrackerSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("progress-tracker", case) { ProgressTrackerState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("progress-tracker")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class ThinkingLoaderSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("thinking-loader", case) { ThinkingLoaderState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("thinking-loader")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class CommentThreadSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("comment-thread", case) { CommentThreadState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("comment-thread")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class NotificationStackSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("notification-stack", case) { NotificationStackState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("notification-stack")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class DecisionInboxSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("decision-inbox", case) { DecisionInboxState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("decision-inbox")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class TipsPanelSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("tips-panel", case) { TipsPanelState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("tips-panel")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class SelectSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("select", case) { SelectState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("select")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class ComboboxSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("combobox", case) { ComboboxState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("combobox")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class DropdownMenuSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("dropdown-menu", case) { DropdownMenuState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("dropdown-menu")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class MessageActionsSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("message-actions", case) { MessageActionsState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("message-actions")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class ToolCallCardSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("tool-call-card", case) { ToolCallCardState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("tool-call-card")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class EmailDraftSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("email-draft", case) { EmailDraftState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("email-draft")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class SmartRecommendationSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("smart-recommendation", case) { SmartRecommendationState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("smart-recommendation")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class FilterMenuSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("filter-menu", case) { FilterMenuState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("filter-menu")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class ProfileMenuSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("profile-menu", case) { ProfileMenuState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("profile-menu")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class DialogSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("dialog", case) { DialogState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("dialog")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class PopoverSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("popover", case) { PopoverState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("popover")
  }
}

/** A few states right to left, to check the mirroring: icon before the label, the thumb's side, the counter's side */
@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class RtlSnapshotTest(private val component: String, private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("rtl", case.copy(state = "$component-${case.state}")) {
    when (component) {
      "button" -> ButtonState(case.props)
      "text-field" -> TextFieldState(case.props)
      "checkbox" -> CheckboxState(case.props)
      "badge" -> BadgeState(case.props)
      "avatar" -> AvatarState(case.props)
      "text-area" -> TextAreaState(case.props)
      "segmented-control" -> SegmentedControlState(case.props)
      "otp-input" -> OtpInputState(case.props)
      "tag-input" -> TagInputState(case.props)
      "switch" -> SwitchState(case.props)
      "change-summary" -> ChangeSummaryState(case.props)
      "reaction-bar" -> ReactionBarState(case.props)
      "comment-thread" -> CommentThreadState(case.props)
      "decision-inbox" -> DecisionInboxState(case.props)
      "select" -> SelectState(case.props)
      "combobox" -> ComboboxState(case.props)
      "dropdown-menu" -> DropdownMenuState(case.props)
      "message-actions" -> MessageActionsState(case.props)
      "smart-recommendation" -> SmartRecommendationState(case.props)
      "filter-menu" -> FilterMenuState(case.props)
      "dialog" -> DialogState(case.props)
      else -> error("No RTL state for $component")
    }
  }

  companion object {
    @JvmStatic @Parameters(name = "{0}-{1}")
    fun cases() = listOf("button" to "icon", "text-field" to "counter", "switch" to "on", "switch" to "end", "checkbox" to "error", "badge" to "info", "avatar" to "online", "text-area" to "expandable", "segmented-control" to "counts", "otp-input" to "separator", "tag-input" to "tags", "change-summary" to "default", "reaction-bar" to "liked", "comment-thread" to "default", "decision-inbox" to "default", "select" to "chosen", "combobox" to "chosen", "combobox" to "multiple-wrap", "dropdown-menu" to "actions", "message-actions" to "versions", "smart-recommendation" to "default", "filter-menu" to "picked", "dialog" to "default").map { (c, s) ->
      arrayOf<Any>(c, Case(s, states(c).first { it.first == s }.second, dark = false, large = false, rtl = true))
    }
  }
}
