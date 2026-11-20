package dev.stylebase

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.waitForUpOrCancellation
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.ime
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.layout
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.PopupPositionProvider
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.text.Normalizer
import java.util.Locale
import kotlin.math.max
import kotlin.math.min

/** One choice of a [Combobox]: the [label] it shows and is found by, the [group] heading it sits under; a [disabled] one shows but can't be picked */
data class ComboboxOption(
  val value: String,
  val label: String,
  val group: String? = null,
  val disabled: Boolean = false,
)

/**
 * Pick one option by typing to find it: a text field in the Text Field's look – a [label] above (\"Optional\" beside it
 * when [optional]), a [hint] under it or the [error] in its place with a red edge – that shows the chosen option's
 * label. Tapping it opens the list under it (above when there is no room); typing filters the list by label, ignoring
 * case and accents, and erasing the text clears the value. Picking an option sets it and closes the list; Back or a tap
 * outside closes it and puts the chosen label back (and a value cleared by erasing). [clearable] adds an × that clears
 * the value. Options with a [ComboboxOption.group] sit under its heading; [emptyText] shows when nothing matches.
 *
 * TalkBack reads the field as an edit box named by its label (or [accessibilityLabel], which wins and names it when
 * there is no visible label), with its expanded state; the options are selectable, in a group, under headings.
 */
@Composable
fun Combobox(
  options: List<ComboboxOption>,
  value: String?,
  onChange: (String?) -> Unit,
  modifier: Modifier = Modifier,
  label: String? = null,
  placeholder: String = "Search…",
  hint: String? = null,
  error: String? = null,
  optional: Boolean = false,
  clearable: Boolean = false,
  emptyText: String = "No results",
  enabled: Boolean = true,
  accessibilityLabel: String? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val chosen = options.firstOrNull { it.value == value }
  val invalid = !error.isNullOrEmpty()
  val name = accessibilityLabel ?: label
  var open by remember { mutableStateOf(false) }
  if (!enabled && open) open = false
  var text by remember { mutableStateOf(TextFieldValue(chosen?.label ?: "")) }
  // The value erasing cleared, back when the list closes without a pick
  var restore by remember { mutableStateOf<String?>(null) }
  val gate = remember { TapGate() }
  val focus = remember { FocusRequester() }
  val keyboard = LocalSoftwareKeyboardController.current
  val source = remember { MutableInteractionSource() }
  val focused by source.collectIsFocusedAsState()

  fun show(l: String) = TextFieldValue(l, TextRange(l.length))
  fun close() {
    if (!open) return
    open = false
    val back = restore?.let { r -> options.firstOrNull { it.value == r } }
    restore = null
    if (back != null) onChange(back.value)
    text = show((back ?: chosen)?.label ?: "")
  }
  // A value set from outside shows in the closed field
  LaunchedEffect(chosen?.label) { if (!open) text = show(chosen?.label ?: "") }
  LaunchedEffect(focused) { if (focused) open = true else close() }

  val shape = RoundedCornerShape(t.shape.radius)
  val ink = t.colors.main.resolve(dark)
  val shadow = when {
    invalid -> listOf(SBShadow(0f, 0f, 0f, 1f, t.colors.danger.resolve(dark).opacity(0.55f)))
    focused -> t.shadows.cardFocus.resolve(dark)
    else -> t.shadows.card.resolve(dark)
  }
  val turn by animateFloatAsState(if (open) 180f else 0f, if (motion) tween(150, easing = TurnEase) else snap(), label = "chevron")

  ComboboxFrame(
    modifier, label, optional, hint, error, enabled, open, name, gate,
    onTap = {
      focus.requestFocus()
      keyboard?.show()
      open = true
    },
    onClose = { close() },
    options = options,
    // While the text is still the chosen label, the whole list shows
    query = if (chosen != null && text.text == chosen.label) "" else text.text,
    isChosen = { it.value == value },
    highlight = value,
    emptyText = emptyText,
    onPick = { o ->
      restore = null
      if (o.value != value) onChange(o.value)
      text = show(o.label)
      open = false
    },
  ) { frame ->
    Row(
      frame
        .fillMaxWidth()
        .sbShadow(shadow, shape, hollow = !enabled)
        .background((if (enabled) t.colors.surface else t.colors.subtle).resolve(dark), shape)
        .heightIn(min = 38.dp)
        .padding(start = 10.dp, end = 4.dp),
      horizontalArrangement = Arrangement.spacedBy(2.dp),
      verticalAlignment = Alignment.CenterVertically,
    ) {
      BasicTextField(
        value = text,
        onValueChange = { v ->
          val typed = v.text != text.text
          text = v
          if (typed) {
            open = true
            if (v.text.isEmpty() && value != null) {
              restore = value
              onChange(null)
            }
          }
        },
        modifier = Modifier
          .weight(1f)
          .touchHeight(38.dp)
          .focusRequester(focus)
          .onPreviewKeyEvent { e ->
            if (e.key == Key.Back && open) {
              if (e.type == KeyEventType.KeyUp) close()
              true
            } else false
          }
          .semantics {
            name?.let { contentDescription = it }
            stateDescription = if (open) "Expanded" else "Collapsed"
            if (invalid) error(error!!)
            if (enabled) {
              if (open) collapse { close(); true } else expand { focus.requestFocus(); open = true; true }
            }
          },
        enabled = enabled,
        textStyle = SBText.Callout.style(t, ink),
        singleLine = true,
        interactionSource = source,
        cursorBrush = SolidColor(ink),
        decorationBox = { input ->
          Box(contentAlignment = Alignment.CenterStart) {
            if (text.text.isEmpty()) {
              BasicText(placeholder, style = SBText.Callout.style(t, t.colors.placeholder.resolve(dark)), maxLines = 1, softWrap = false, overflow = TextOverflow.Ellipsis)
            }
            input()
          }
        },
      )
      if (clearable && value != null) {
        // The text stops where the ×'s 48dp touch area starts, so the two targets don't overlap
        Spacer(Modifier.width(8.dp))
        IconTarget(24.dp, 5.dp, XIcon, 16.dp, "Clear", enabled, gate) {
          restore = null
          onChange(null)
          text = show("")
        }
      }
      // Decorative: a tap on it opens the list like the rest of the field
      Box(Modifier.size(24.dp).clearAndSetSemantics {}, contentAlignment = Alignment.Center) {
        Image(
          rememberVectorPainter(ChevronIcon),
          contentDescription = null,
          Modifier.size(16.dp).graphicsLayer { rotationZ = turn },
          colorFilter = ColorFilter.tint(t.colors.muted.resolve(dark)),
        )
      }
    }
  }
}

/**
 * Pick several options by typing to find them, each shown as a chip with an × in the order they were picked, and an
 * input after the chips that shows [placeholder] while it's empty. Picking an option adds it (or removes it when it's
 * already chosen: chosen options show a check) and keeps the list open for the next; Backspace in the empty input
 * removes the last chip. The rest is as the one-value [Combobox].
 *
 * TalkBack reads the input as an edit box named by the label (or [accessibilityLabel]) with its expanded state, each
 * chip's label, and its × as \"Remove <label>\".
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun Combobox(
  options: List<ComboboxOption>,
  values: List<String>,
  onChange: (List<String>) -> Unit,
  modifier: Modifier = Modifier,
  label: String? = null,
  placeholder: String = "Add",
  hint: String? = null,
  error: String? = null,
  optional: Boolean = false,
  emptyText: String = "No results",
  enabled: Boolean = true,
  accessibilityLabel: String? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val invalid = !error.isNullOrEmpty()
  val name = accessibilityLabel ?: label
  var open by remember { mutableStateOf(false) }
  if (!enabled && open) open = false
  var text by remember { mutableStateOf(TextFieldValue("")) }
  val gate = remember { TapGate() }
  val focus = remember { FocusRequester() }
  val keyboard = LocalSoftwareKeyboardController.current
  val source = remember { MutableInteractionSource() }
  val focused by source.collectIsFocusedAsState()

  fun close() {
    if (!open) return
    open = false
    text = TextFieldValue("")
  }
  LaunchedEffect(focused) { if (focused) open = true else close() }

  val shape = RoundedCornerShape(t.shape.radius)
  val ink = t.colors.main.resolve(dark)
  val shadow = when {
    invalid -> listOf(SBShadow(0f, 0f, 0f, 1f, t.colors.danger.resolve(dark).opacity(0.55f)))
    focused -> t.shadows.cardFocus.resolve(dark)
    else -> t.shadows.card.resolve(dark)
  }

  ComboboxFrame(
    modifier, label, optional, hint, error, enabled, open, name, gate,
    onTap = {
      focus.requestFocus()
      keyboard?.show()
      open = true
    },
    onClose = { close() },
    options = options,
    query = text.text,
    isChosen = { it.value in values },
    highlight = null,
    emptyText = emptyText,
    onPick = { o ->
      onChange(if (o.value in values) values - o.value else values + o.value)
      text = TextFieldValue("")
    },
  ) { frame ->
    FlowRow(
      frame
        .fillMaxWidth()
        .sbShadow(shadow, shape, hollow = !enabled)
        .background((if (enabled) t.colors.surface else t.colors.subtle).resolve(dark), shape)
        .heightIn(min = 38.dp)
        .padding(horizontal = 4.dp, vertical = 3.dp),
      horizontalArrangement = Arrangement.spacedBy(8.dp),
      verticalArrangement = Arrangement.spacedBy(16.dp, Alignment.CenterVertically),
      itemVerticalAlignment = Alignment.CenterVertically,
    ) {
      values.forEach { v ->
        key(v) {
          val chipLabel = options.firstOrNull { it.value == v }?.label ?: v
          ComboboxChip(chipLabel, enabled, gate) { onChange(values - v) }
        }
      }
      BasicTextField(
        value = text,
        onValueChange = { v ->
          if (v.text != text.text) open = true
          text = v
        },
        modifier = Modifier
          .weight(1f)
          .widthIn(min = 64.dp)
          .touchHeight(32.dp)
          .focusRequester(focus)
          .onPreviewKeyEvent { e ->
            when {
              e.key == Key.Back && open -> {
                if (e.type == KeyEventType.KeyUp) close()
                true
              }
              e.key == Key.Backspace && e.type == KeyEventType.KeyDown && text.text.isEmpty() && values.isNotEmpty() -> {
                onChange(values.dropLast(1))
                true
              }
              else -> false
            }
          }
          .semantics {
            name?.let { contentDescription = it }
            stateDescription = if (open) "Expanded" else "Collapsed"
            if (invalid) error(error!!)
            if (enabled) {
              if (open) collapse { close(); true } else expand { focus.requestFocus(); open = true; true }
            }
          },
        enabled = enabled,
        textStyle = SBText.Callout.style(t, ink),
        singleLine = true,
        interactionSource = source,
        cursorBrush = SolidColor(ink),
        decorationBox = { input ->
          Box(Modifier.padding(horizontal = 6.dp), contentAlignment = Alignment.CenterStart) {
            if (text.text.isEmpty()) {
              BasicText(placeholder, style = SBText.Callout.style(t, t.colors.placeholder.resolve(dark)), maxLines = 1, softWrap = false, overflow = TextOverflow.Ellipsis)
            }
            input()
          }
        },
      )
    }
  }
}

/** Where the last press on the field came down, and whether one of its × buttons took it, so the field doesn't open for it */
private class TapGate {
  var lastDown = 0L
  var skip = false
}

/**
 * What both comboboxes share: the label, the field (drawn by [field], which gets a modifier for its surface), the
 * message under it and the list in a popup under the field.
 */
@Composable
private fun ComboboxFrame(
  modifier: Modifier,
  label: String?,
  optional: Boolean,
  hint: String?,
  error: String?,
  enabled: Boolean,
  open: Boolean,
  name: String?,
  gate: TapGate,
  onTap: () -> Unit,
  onClose: () -> Unit,
  options: List<ComboboxOption>,
  query: String,
  isChosen: (ComboboxOption) -> Boolean,
  highlight: String?,
  emptyText: String,
  onPick: (ComboboxOption) -> Unit,
  field: @Composable (Modifier) -> Unit,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val density = LocalDensity.current
  val scope = rememberCoroutineScope()
  val invalid = !error.isNullOrEmpty()
  val message = if (invalid) error else hint?.takeIf { it.isNotEmpty() }
  val muted = t.colors.muted.resolve(dark)
  val tap by rememberUpdatedState(onTap)
  val close by rememberUpdatedState(onClose)
  var fieldWidth by remember { mutableIntStateOf(0) }

  // The list stays in its popup while it fades out
  val p = remember { Animatable(0f) }
  var mounted by remember { mutableStateOf(false) }
  var entering by remember { mutableStateOf(true) }
  LaunchedEffect(open) {
    if (open) {
      mounted = true
      entering = true
      if (motion) p.animateTo(1f, tween(150, easing = SBMotion.EaseStandard)) else p.snapTo(1f)
    } else if (mounted) {
      entering = false
      if (motion) p.animateTo(0f, tween(150, easing = SBMotion.EaseStandard)) else p.snapTo(0f)
      mounted = false
    }
  }
  // The list leaves the keyboard with the field, so Back comes to the field (or here), not to the popup
  SBBackHandler(open) { close() }

  Column(modifier.graphicsLayer { alpha = if (enabled) 1f else 0.55f }, verticalArrangement = Arrangement.spacedBy(6.dp)) {
    if (label != null) {
      Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        BasicText(
          label,
          // The input says its label; this is only what you see
          Modifier.weight(1f, fill = false).alignByBaseline().clearAndSetSemantics {},
          style = SBText.Footnote.style(t, t.colors.main.resolve(dark), FontWeight.Medium),
        )
        if (optional) BasicText("Optional", Modifier.alignByBaseline(), style = SBText.Caption.style(t, muted))
      }
    }
    Box {
      field(
        Modifier
          .onPlaced { fieldWidth = it.size.width }
          .pointerInput(enabled) {
            if (!enabled) return@pointerInput
            // Watches without taking the touch: a tap anywhere on the field (the input keeps its own taps) opens the
            // list, except one an × took
            awaitEachGesture {
              val down = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
              gate.lastDown = System.nanoTime()
              gate.skip = false
              val up = waitForUpOrCancellation(PointerEventPass.Initial)
              if (up != null && (up.position - down.position).getDistance() < viewConfiguration.touchSlop) {
                scope.launch { if (!gate.skip) tap() }
              }
            }
          },
      )
      if (mounted) {
        val placement = remember { MenuPlacement().apply { originX = 0.5f } }
        // In an edge-to-edge window the keyboard sits inside the window, so its height comes off the room below
        val keyboardHeight = WindowInsets.ime.getBottom(density)
        val provider = remember(density, keyboardHeight) { ComboboxPosition(density, placement, keyboardHeight) }
        MenuPopup(
          provider,
          placement,
          // A tap on the field itself also reaches the popup as a tap outside: it keeps the list open
          onDismissRequest = {
            scope.launch {
              delay(60)
              if (System.nanoTime() - gate.lastDown > 300_000_000L) close()
            }
          },
          focusable = false,
          dismissOnClickOutside = true,
          anchorRoom = 6.dp,
        ) { outside ->
          ComboboxList(
            options,
            query,
            isChosen,
            highlight,
            emptyText,
            name,
            onPick,
            outside
              .width(with(density) { fieldWidth.toDp() }.coerceAtLeast(144.dp))
              .heightIn(max = placement.maxHeight ?: 288.dp)
              .graphicsLayer {
                val v = p.value
                alpha = v
                val s = 0.95f + 0.05f * v
                scaleX = s
                scaleY = s
                translationY = if (entering) 4.dp.toPx() * (1f - v) * (if (placement.up) 1f else -1f) else 0f
                transformOrigin = TransformOrigin(0.5f, if (placement.up) 1f else 0f)
              },
          )
        }
      }
    }
    if (message != null) {
      BasicText(
        message,
        // An error is announced once, as the input's error, not again as text
        Modifier.fillMaxWidth().messageIn(if (invalid) "error" else "hint").then(if (invalid) Modifier.clearAndSetSemantics {} else Modifier),
        style = SBText.Caption.style(t, if (invalid) t.colors.danger.resolve(dark) else muted),
      )
    }
  }
}

/** The open list: the options whose label holds the query, under their group headings, or [emptyText] */
@Composable
private fun ComboboxList(
  options: List<ComboboxOption>,
  query: String,
  isChosen: (ComboboxOption) -> Boolean,
  highlight: String?,
  emptyText: String,
  name: String?,
  onPick: (ComboboxOption) -> Unit,
  modifier: Modifier,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val shape = RoundedCornerShape(t.shape.radiusLg)
  val rowShape = RoundedCornerShape(5.6.dp)
  val muted = t.colors.muted.resolve(dark)
  val shown = remember(options, query) {
    val q = fold(query.trim())
    if (q.isEmpty()) options else options.filter { fold(it.label).contains(q) }
  }
  val glow = remember { MenuGlow() }
  // The chosen option is highlighted while the whole list shows; typing drops the highlight until a press
  LaunchedEffect(shown) {
    glow.rows.keys.filter { it >= shown.size }.forEach { glow.rows.remove(it) }
    glow.at = shown.indexOfFirst { it.value == highlight && !it.disabled }.takeIf { it >= 0 && query.isEmpty() }
  }

  Column(
    modifier
      .sbShadow(t.shadows.popover.resolve(dark), shape)
      .background(t.colors.overlay.resolve(dark), shape)
      .clip(shape)
      .semantics { paneTitle = name?.let { "$it options" } ?: "Options" },
  ) {
    if (shown.isEmpty()) {
      BasicText(
        emptyText,
        Modifier.fillMaxWidth().padding(vertical = 10.dp),
        style = SBText.Footnote.style(t, muted).copy(textAlign = TextAlign.Center),
      )
    } else {
      Column(
        Modifier
          .verticalScroll(rememberScrollState())
          .padding(4.dp)
          .menuGlow(glow, t.colors.main.resolve(dark).opacity(0.05f), 5.6.dp)
          .selectableGroup(),
      ) {
        var group: String? = null
        shown.forEachIndexed { i, o ->
          if (o.group != null && o.group != group) {
            BasicText(
              o.group,
              Modifier.fillMaxWidth().padding(start = 8.dp, top = 6.dp, end = 8.dp, bottom = 4.dp).semantics { heading() },
              style = SBText.Caption.style(t, muted),
            )
          }
          group = o.group
          key(o.value) {
            OptionRow(o.label, isChosen(o), o.disabled, i, glow, rowShape, lineHeight = 22.5.sp, tick = CheckTick, tickSize = 16.dp) { onPick(o) }
          }
        }
      }
    }
  }
}

/** A chip: the label and an × that removes it */
@Composable
private fun ComboboxChip(label: String, enabled: Boolean, gate: TapGate, onRemove: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val shape = RoundedCornerShape(t.shape.radiusSm)
  Row(
    Modifier
      .heightIn(min = 32.dp)
      .background(t.colors.main.resolve(dark).opacity(0.045f), shape)
      .border(0.5.dp, t.colors.border.resolve(dark), shape)
      .padding(start = 8.dp, end = 3.dp),
    horizontalArrangement = Arrangement.spacedBy(4.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    BasicText(
      label,
      Modifier.weight(1f, fill = false),
      style = SBText.Caption.style(t, t.colors.main.resolve(dark)).copy(fontSize = 12.5.sp),
      maxLines = 1,
      softWrap = false,
      overflow = TextOverflow.Ellipsis,
    )
    IconTarget(26.dp, 4.dp, XIcon, 12.dp, "Remove $label", enabled, gate, onRemove)
  }
}

/** A [size] square button with an icon whose touch area is 48dp around it; it doesn't take more room than [size] */
@Composable
private fun IconTarget(size: Dp, radius: Dp, icon: ImageVector, iconSize: Dp, description: String, enabled: Boolean, gate: TapGate, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val fill by animateColorAsState(if (pressed) t.colors.subtle.resolve(dark) else Color.Transparent, tween(SBMotion.Fast), label = "fill")
  val ink by animateColorAsState((if (pressed) t.colors.main else t.colors.muted).resolve(dark), tween(SBMotion.Fast), label = "ink")
  Box(
    Modifier
      .layout { measurable, _ ->
        val side = SBMotion.HitTarget.roundToPx()
        val placeable = measurable.measure(Constraints.fixed(side, side))
        val own = size.roundToPx()
        layout(own, own) { placeable.place((own - side) / 2, (own - side) / 2) }
      }
      .clickable(source, indication = null, enabled = enabled, role = Role.Button) {
        gate.skip = true
        onClick()
      }
      .semantics { contentDescription = description },
    contentAlignment = Alignment.Center,
  ) {
    Box(Modifier.size(size).background(fill, RoundedCornerShape(radius)), contentAlignment = Alignment.Center) {
      Image(rememberVectorPainter(icon), contentDescription = null, Modifier.size(iconSize), colorFilter = ColorFilter.tint(ink))
    }
  }
}

/**
 * The input keeps its [visible] height in the field (or its text's, when that's taller) but takes touches, and is a
 * TalkBack target, 48dp high, reaching past the field's edges evenly
 */
private fun Modifier.touchHeight(visible: Dp): Modifier = layout { measurable, constraints ->
  val own = max(measurable.minIntrinsicHeight(constraints.maxWidth), visible.roundToPx())
  val full = max(own, SBMotion.HitTarget.roundToPx())
  val placeable = measurable.measure(constraints.copy(minHeight = full, maxHeight = full))
  layout(placeable.width, own) { placeable.place(0, (own - full) / 2) }
}

/** Lowercase without accents, so "sao" finds "São Paulo" */
private fun fold(s: String): String = Normalizer.normalize(s, Normalizer.Form.NFD).replace(Marks, "").lowercase(Locale.getDefault())

private val Marks = Regex("\\p{Mn}+")

/**
 * Under the field, 6 below it, or above it when the room below (over the [keyboard], in px) is short and there is more
 * above; as wide as the field, at most 288 tall
 */
private class ComboboxPosition(val density: Density, val placement: MenuPlacement, val keyboard: Int) : PopupPositionProvider {
  override fun calculatePosition(anchorBounds: IntRect, windowSize: IntSize, layoutDirection: LayoutDirection, popupContentSize: IntSize): IntOffset =
    with(density) {
      val rx = placement.roomX
      val gap = 6.dp.roundToPx()
      val edge = 8.dp.roundToPx()
      val w = popupContentSize.width - 2 * rx
      val h = popupContentSize.height - placement.roomTop - placement.roomBottom
      val below = windowSize.height - keyboard - anchorBounds.bottom - gap - edge
      val above = anchorBounds.top - gap - edge
      val up = below < min(h, 160.dp.roundToPx()) && above > below
      val d = max(96.dp.roundToPx(), min(288.dp.roundToPx(), if (up) above else below)).toDp()
      if (placement.maxHeight != d) placement.maxHeight = d
      placement.up = up
      val start = if (layoutDirection == LayoutDirection.Ltr) anchorBounds.left else anchorBounds.right - w
      val x = start.coerceIn(edge, max(edge, windowSize.width - w - edge))
      val y = if (up) anchorBounds.top - gap - h else anchorBounds.bottom + gap
      IntOffset(x - rx, y - placement.roomTop)
    }
}

private val TurnEase = CubicBezierEasing(0.4f, 0f, 0.2f, 1f)

// Lucide's glyphs (ISC, © Lucide Contributors), stroked at 2 as the web draws them
private val ChevronIcon = svgIcon("ComboboxChevron", 24f, listOf("m6 9 6 6 6-6"), width = 2f)
private val XIcon = svgIcon("ComboboxX", 24f, listOf("M18 6 6 18", "m6 6 12 12"), width = 2f)
private val CheckTick = listOf(Offset(4f, 12f), Offset(9f, 17f), Offset(20f, 6f))
