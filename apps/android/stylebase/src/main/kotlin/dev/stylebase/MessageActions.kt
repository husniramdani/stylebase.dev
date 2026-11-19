package dev.stylebase

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.Crossfade
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.keyframes
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlurEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.max
import kotlin.math.min

/** The actions [MessageActions] can show, in the order given */
enum class MessageAction { Copy, Regenerate, Feedback, Speak }

/** A thumbs up or down on a message */
enum class Feedback { Up, Down }

/**
 * The small bar under an AI chat message: ghost icon buttons that take the selected-tab look while pressed.
 *  · Copy puts [text] on the clipboard; the icon turns into a green check and "Copied" shows above it
 *  · Regenerate spins once (and keeps spinning while [regenerating]); with more than one of [versions] a
 *    "‹ 2 / 3 ›" switcher unfolds next to it
 *  · Thumbs up and down fill with a little pop; thumbs down unfolds a feedback row with [reasons] ("Other" opens a
 *    text field) and Send
 *  · Read aloud turns into a small equalizer for the time it takes to read [text] (an estimate); the caller plays the
 *    speech from [onSpeak]
 * [onFeedback] gets Up or Down when a thumb is pressed, null when it is taken back, and Down with the reason when the
 * feedback row is sent. Changes are announced politely to TalkBack.
 */
@Composable
fun MessageActions(
  modifier: Modifier = Modifier,
  text: String? = null,
  actions: List<MessageAction> = MessageAction.entries,
  versions: Int = 1,
  defaultVersion: Int? = null,
  regenerating: Boolean = false,
  reasons: List<String> = DefaultReasons,
  onVersionChange: ((Int) -> Unit)? = null,
  onCopy: ((String?) -> Unit)? = null,
  onRegenerate: (() -> Unit)? = null,
  onFeedback: ((Feedback?, String?) -> Unit)? = null,
  onSpeak: ((Boolean) -> Unit)? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val m = MessageActionsSpec.metrics(t.shape)
  val shown = actions.distinct()
  val count = max(1, versions)

  var index by remember { mutableIntStateOf((defaultVersion ?: (count - 1)).coerceIn(0, count - 1)) }
  var seenCount by remember { mutableIntStateOf(count) }
  var vote by remember { mutableStateOf<Feedback?>(null) }
  var panel by remember { mutableStateOf(false) }
  var reason by remember { mutableStateOf<String?>(null) }
  var other by remember { mutableStateOf("") }
  var sent by remember { mutableStateOf(false) }
  // The feedback row folding away hands TalkBack's focus to the thumbs down, as the web does
  val downFocus = rememberSBFocusTarget()
  if (seenCount != count) {
    // A new version arrived: show it, and its vote starts fresh
    if (count > seenCount) {
      index = count - 1
      vote = null
      panel = false
    }
    seenCount = count
  }
  index = index.coerceIn(0, count - 1)

  // The line TalkBack reads out politely; the same text again gets a space so it is read again
  var status by remember { mutableStateOf("") }
  fun announce(s: String) {
    status = if (status == s) "$s\u00a0" else s
  }
  // Cleared once read, so swiping through the bar later doesn't stop on a stale "Copied"
  LaunchedEffect(status) {
    if (status.isNotEmpty()) {
      delay(5000)
      status = ""
    }
  }

  @Suppress("DEPRECATION")
  val clipboard = LocalClipboardManager.current
  var copied by remember { mutableLongStateOf(0L) }
  LaunchedEffect(copied) {
    if (copied != 0L) {
      delay(1600)
      copied = 0L
    }
  }
  var spins by remember { mutableIntStateOf(0) }

  var playing by remember { mutableStateOf(false) }
  val words = text?.trim()?.split(Regex("\\s+"))?.count { it.isNotEmpty() } ?: 0
  val duration = max(2600L, words * 380L)
  LaunchedEffect(playing) {
    if (playing) {
      delay(duration)
      playing = false
      onSpeak?.invoke(false)
      announce("Finished reading")
    }
  }
  LaunchedEffect(sent) {
    if (sent) {
      delay(if (motion) 1500 else 1200)
      panel = false
      downFocus.request()
    }
  }

  fun goTo(i: Int) {
    val next = i.coerceIn(0, count - 1)
    if (next == index) return
    index = next
    onVersionChange?.invoke(next)
    announce("Version ${next + 1} of $count")
  }

  Column(modifier.fillMaxWidth()) {
    FlowRow(
      Modifier.semantics { isTraversalGroup = true }.heightIn(min = 28.dp),
      horizontalArrangement = Arrangement.spacedBy(m.gap),
      verticalArrangement = Arrangement.spacedBy(m.gap),
      itemVerticalAlignment = Alignment.CenterVertically,
    ) {
      for (key in shown) when (key) {
        MessageAction.Copy -> Box {
          MacButton(
            label = if (copied != 0L) "Copied" else "Copy message",
            tint = if (copied != 0L) MessageActionsSpec.ok(t).resolve(dark) else null,
            onClick = {
              text?.let { clipboard.setText(AnnotatedString(it)) }
              onCopy?.invoke(text)
              copied = System.currentTimeMillis()
              announce("Copied")
            },
          ) { ink ->
            Morph(copied != 0L, { Glyph(CopyGlyph, ink) }, { Glyph(CheckGlyph, ink) })
          }
          Tip(if (copied != 0L) "Copied" else "Copy", copied != 0L)
        }
        MessageAction.Regenerate -> Row(verticalAlignment = Alignment.CenterVertically) {
          MacButton(
            label = "Regenerate response",
            tint = if (regenerating) MessageActionsSpec.ink(t).resolve(dark) else null,
            onClick = {
              spins++
              onRegenerate?.invoke()
              announce("Regenerating")
            },
          ) { ink -> Spin(spins, regenerating) { Glyph(RedoGlyph, ink) } }
          Versions(count, index, onStep = ::goTo)
        }
        MessageAction.Feedback -> {
          MacButton(
            label = "Good response",
            pressed = vote == Feedback.Up,
            onClick = {
              if (vote == Feedback.Up) {
                vote = null
                onFeedback?.invoke(null, null)
              } else {
                vote = Feedback.Up
                panel = false
                onFeedback?.invoke(Feedback.Up, null)
                announce("Marked as good response")
              }
            },
          ) { ink -> Pop(vote == Feedback.Up) { Glyph(ThumbGlyph, ink) } }
          MacButton(
            label = "Bad response",
            pressed = vote == Feedback.Down,
            focus = downFocus,
            onClick = {
              if (vote == Feedback.Down) {
                vote = null
                panel = false
                onFeedback?.invoke(null, null)
              } else {
                vote = Feedback.Down
                panel = true
                sent = false
                reason = null
                other = ""
                onFeedback?.invoke(Feedback.Down, null)
                announce("Marked as bad response. Tell us what went wrong below")
              }
            },
          ) { ink -> Pop(vote == Feedback.Down) { Glyph(ThumbGlyph, ink, Modifier.graphicsLayer { scaleY = -1f }) } }
        }
        MessageAction.Speak -> MacButton(
          label = if (playing) "Stop reading" else "Read aloud",
          pressed = playing,
          onClick = {
            playing = !playing
            onSpeak?.invoke(playing)
            announce(if (playing) "Reading aloud" else "Stopped reading")
          },
        ) { ink -> Morph(playing, { Speaker(ink) }, { Equalizer(playing) }) }
      }
    }

    if (MessageAction.Feedback in shown) {
      Fold(panel) {
        FeedbackPanel(
          reasons = reasons,
          reason = reason,
          other = other,
          sent = sent,
          onReason = { reason = it },
          onOther = { other = it },
          onClose = {
            panel = false
            downFocus.request()
          },
          onSend = {
            val r = reason
            if (r != null && !sent) {
              onFeedback?.invoke(Feedback.Down, if (r == "Other") other.trim().ifEmpty { "Other" } else r)
              sent = true
              announce("Thanks for the feedback")
            }
          },
        )
      }
    }

    // What the bar just did, for TalkBack
    // Takes no room but is 1px itself: Compose leaves zero-size nodes out of the accessibility tree, so a 0dp live region is never spoken
    Box(
      Modifier
        .layout { m, _ -> val p = m.measure(Constraints.fixed(1, 1)); layout(0, 0) { p.place(0, 0) } }
        .semantics {
          liveRegion = LiveRegionMode.Polite
          contentDescription = status
          // Nothing to say: out of TalkBack's way (and not an unlabelled node)
          if (status.isEmpty()) hideFromAccessibility()
        },
    )
  }
}

/** The quick reasons the feedback row offers; "Other" opens a small text field */
private val DefaultReasons: List<String> = listOf("Not accurate", "Too long", "Didn't follow instructions", "Other")

/** A ghost icon button, 36 square on touch; [pressed] makes it a toggle with the selected-tab look */
@Composable
private fun MacButton(
  label: String,
  onClick: () -> Unit,
  pressed: Boolean? = null,
  tint: Color? = null,
  focus: SBFocusTarget? = null,
  icon: @Composable (Color) -> Unit,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = MessageActionsSpec.metrics(t.shape)
  val source = remember { MutableInteractionSource() }
  val down by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radiusSm + 1.dp
  val shape = RoundedCornerShape(radius)
  val on = pressed == true
  // On touch there is no hover, so a press shows the web's hover look
  val fill by animateColorAsState(
    when {
      on -> MessageActionsSpec.fill(t).resolve(dark)
      down -> MessageActionsSpec.wash(t).resolve(dark)
      else -> Color.Transparent
    },
    tween(160),
    label = "fill",
  )
  val ink by animateColorAsState(
    tint ?: (if (on || down) MessageActionsSpec.ink(t) else MessageActionsSpec.icon(t)).resolve(dark),
    tween(160),
    label = "ink",
  )
  val squeeze by animateFloatAsState(if (down) 0.9f else 1f, tween(160, easing = MessageActionsSpec.Ease), label = "squeeze")
  val line = MessageActionsSpec.line(t).resolve(dark)
  Box(
    Modifier
      .then(
        if (pressed != null) Modifier.toggleable(on, source, indication = null, role = Role.Button) { onClick() }
        else Modifier.clickable(source, indication = null, role = Role.Button, onClick = onClick),
      )
      .semantics { contentDescription = label }
      .then(if (focus != null) Modifier.sbFocusTarget(focus) else Modifier)
      .then(if (focused) Modifier.focusRing(MessageActionsSpec.focus(t).resolve(dark), radius) else Modifier)
      .background(fill, shape)
      .then(if (on) Modifier.insideHairline(line, radius) else Modifier)
      .size(m.button),
    contentAlignment = Alignment.Center,
  ) {
    Box(Modifier.size(16.dp).graphicsLayer { scaleX = squeeze; scaleY = squeeze }, contentAlignment = Alignment.Center) { icon(ink) }
  }
}

/** "‹ 2 / 3 ›": unfolds next to Regenerate once there are two versions (2 wide while folded, as the web's padding) */
@Composable
private fun Versions(count: Int, index: Int, onStep: (Int) -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val open = count > 1
  val unfold by animateFloatAsState(if (open) 1f else 0f, if (motion) tween(420, easing = MessageActionsSpec.Ease) else snap(), label = "unfold")
  val alpha by animateFloatAsState(
    if (open) 1f else 0f,
    if (!motion) snap() else if (open) tween(320, 100) else tween(220),
    label = "alpha",
  )
  Row(
    Modifier
      .clipToBounds()
      .layout { measurable, constraints ->
        val p = measurable.measure(Constraints())
        val w = 2.dp.roundToPx() + ((p.width - 2.dp.roundToPx()) * unfold).toInt()
        layout(w, p.height) { p.placeRelative(0, 0) }
      }
      .graphicsLayer { this.alpha = alpha }
      .then(if (open) Modifier else Modifier.clearAndSetSemantics {})
      .padding(end = 2.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    // 12 before the first step, as the web's touch CSS: keeps Regenerate's 48 target clear of it
    Box(Modifier.padding(start = 12.dp)) { Step(prev = true, enabled = open && index > 0) { onStep(index - 1) } }
    val faint = MessageActionsSpec.faint(t).resolve(dark)
    // "2 / 3" reads left to right in any language
    androidx.compose.runtime.CompositionLocalProvider(androidx.compose.ui.platform.LocalLayoutDirection provides LayoutDirection.Ltr) {
    Row(
      Modifier
        .clearAndSetSemantics { contentDescription = "Version ${index + 1} of $count" }
        .padding(horizontal = 2.dp),
      horizontalArrangement = Arrangement.spacedBy(2.dp),
      verticalAlignment = Alignment.CenterVertically,
    ) {
      val style = SBText.Caption.style(t, faint).copy(fontFeatureSettings = "tnum")
      Crossfade(index, animationSpec = if (motion) tween(300) else snap(), label = "now") {
        BasicText("${it + 1}", style = style.copy(color = MessageActionsSpec.ink(t).resolve(dark), fontWeight = FontWeight.Medium))
      }
      BasicText("/", style = style.copy(color = StylebaseTheme.current.colors.placeholder.resolve(dark)))
      Crossfade(count, animationSpec = if (motion) tween(300) else snap(), label = "count") {
        BasicText("$it", style = style.copy(color = MessageActionsSpec.muted(t).resolve(dark)))
      }
    }
    }
    Step(prev = false, enabled = open && index < count - 1) { onStep(index + 1) }
  }
}

/** A version step: 36 square, the arrow faded while there is nowhere to go */
@Composable
private fun Step(prev: Boolean, enabled: Boolean, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val source = remember { MutableInteractionSource() }
  val down by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radiusSm + 1.dp
  val wash by animateColorAsState(if (down && enabled) MessageActionsSpec.wash(t).resolve(dark) else Color.Transparent, tween(160), label = "wash")
  val ink by animateColorAsState((if (down && enabled) MessageActionsSpec.ink(t) else MessageActionsSpec.icon(t)).resolve(dark), tween(160), label = "ink")
  val alpha by animateFloatAsState(if (enabled) 1f else 0.45f, tween(160), label = "alpha")
  // ‹ points to the start: it turns round in right-to-left, so it always points where the earlier version is
  val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
  Box(
    Modifier
      .clickable(source, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
      .semantics { contentDescription = if (prev) "Previous version" else "Next version" }
      .then(if (focused) Modifier.focusRing(MessageActionsSpec.focus(t).resolve(dark), radius) else Modifier)
      .background(wash, RoundedCornerShape(radius))
      .size(MessageActionsSpec.metrics(t.shape).step)
      .graphicsLayer { this.alpha = alpha },
    contentAlignment = Alignment.Center,
  ) {
    Glyph(NextGlyph, ink, Modifier.graphicsLayer { scaleX = if (prev != rtl) -1f else 1f })
  }
}

/** The feedback row: "What went wrong?", the reasons as tab buttons, Send, and a text field for "Other" */
@Composable
private fun FeedbackPanel(
  reasons: List<String>,
  reason: String?,
  other: String,
  sent: Boolean,
  onReason: (String?) -> Unit,
  onOther: (String) -> Unit,
  onClose: () -> Unit,
  onSend: () -> Unit,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = MessageActionsSpec.metrics(t.shape)
  Column(Modifier.fillMaxWidth().semantics { isTraversalGroup = true }.padding(start = 8.dp, end = 8.dp, top = 10.dp, bottom = 8.dp)) {
    Row(Modifier.fillMaxWidth().heightIn(min = 24.dp), verticalAlignment = Alignment.CenterVertically) {
      BasicText(
        "What went wrong?",
        Modifier.weight(1f),
        style = SBText.Footnote.style(t, MessageActionsSpec.strong(t).resolve(dark), FontWeight.Medium),
      )
      CloseButton(onClose)
    }
    EndFlow(Modifier.fillMaxWidth().padding(top = 8.dp), gap = m.chipGap) {
      reasons.forEach { r -> Chip(r, selected = reason == r, enabled = !sent) { onReason(if (it) r else null) } }
      SendButton(enabled = reason != null, sent = sent, onClick = onSend)
    }
    if ("Other" in reasons) {
      Fold(reason == "Other" && !sent) {
        OtherField(other, onOther, onSend)
      }
    }
  }
}

/** Close: a 32 ghost button reaching 4 into the row's padding */
@Composable
private fun CloseButton(onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val source = remember { MutableInteractionSource() }
  val down by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radiusSm + 1.dp
  val wash by animateColorAsState(if (down) MessageActionsSpec.wash(t).resolve(dark) else Color.Transparent, tween(160), label = "wash")
  val ink by animateColorAsState((if (down) MessageActionsSpec.ink(t) else MessageActionsSpec.icon(t)).resolve(dark), tween(160), label = "ink")
  Box(
    Modifier
      .offset(x = 4.dp)
      .clickable(source, indication = null, role = Role.Button, onClick = onClick)
      .semantics { contentDescription = "Close feedback" }
      .then(if (focused) Modifier.focusRing(MessageActionsSpec.focus(t).resolve(dark), radius) else Modifier)
      .background(wash, RoundedCornerShape(radius))
      .size(32.dp),
    contentAlignment = Alignment.Center,
  ) {
    Glyph(CloseGlyph, ink)
  }
}

/** A reason: the tab-button look – a hairline and gray text; the picked one gets the gray fill */
@Composable
private fun Chip(label: String, selected: Boolean, enabled: Boolean, onToggle: (Boolean) -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val source = remember { MutableInteractionSource() }
  val down by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radiusSm + 1.dp
  val fill by animateColorAsState(
    when {
      selected -> MessageActionsSpec.fill(t).resolve(dark)
      down && enabled -> MessageActionsSpec.wash(t).resolve(dark)
      else -> Color.Transparent
    },
    tween(140),
    label = "fill",
  )
  val ink by animateColorAsState((if (selected || (down && enabled)) MessageActionsSpec.ink(t) else MessageActionsSpec.text(t)).resolve(dark), tween(140), label = "ink")
  val alpha by animateFloatAsState(if (!enabled && !selected) 0.45f else 1f, tween(200), label = "alpha")
  BasicText(
    label,
    Modifier
      .toggleable(selected, source, indication = null, enabled = enabled, role = Role.Button, onValueChange = onToggle)
      .graphicsLayer { this.alpha = alpha }
      .then(if (focused) Modifier.focusRing(MessageActionsSpec.focus(t).resolve(dark), radius) else Modifier)
      .background(fill, RoundedCornerShape(radius))
      .insideHairline(MessageActionsSpec.line(t).resolve(dark), radius)
      .heightIn(min = MessageActionsSpec.metrics(t.shape).chip)
      .padding(horizontal = 10.dp, vertical = 7.dp),
    style = SBText.Footnote.style(t, ink, FontWeight.Medium).copy(textDirection = TextDirection.Content),
    maxLines = 1,
    softWrap = false,
    overflow = TextOverflow.Ellipsis,
  )
}

/** Send: the dark chip, faint until a reason is picked; once sent a soft green "✓ Thanks!" */
@Composable
private fun SendButton(enabled: Boolean, sent: Boolean, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val source = remember { MutableInteractionSource() }
  val down by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radiusSm + 1.dp
  val fill by animateColorAsState(
    when {
      sent -> MessageActionsSpec.okBg(t)
      down && enabled -> MessageActionsSpec.solidHover(t)
      else -> MessageActionsSpec.solid(t)
    }.resolve(dark),
    tween(220),
    label = "fill",
  )
  val ink by animateColorAsState((if (sent) MessageActionsSpec.ok(t) else MessageActionsSpec.onSolid(t)).resolve(dark), tween(220), label = "ink")
  val alpha by animateFloatAsState(if (enabled || sent) 1f else 0.3f, tween(200), label = "alpha")
  Box(
    Modifier
      .clickable(source, indication = null, enabled = enabled && !sent, role = Role.Button, onClick = onClick)
      .graphicsLayer { this.alpha = alpha }
      .then(if (focused) Modifier.focusRing(MessageActionsSpec.focus(t).resolve(dark), radius) else Modifier)
      .background(fill, RoundedCornerShape(radius))
      .heightIn(min = MessageActionsSpec.metrics(t.shape).chip)
      .widthIn(min = 60.dp)
      .padding(horizontal = 10.dp),
    contentAlignment = Alignment.Center,
  ) {
    Crossfade(sent, animationSpec = if (motion) tween(300) else snap(), label = "send") { done ->
      Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
        if (done) Image(rememberVectorPainter(TickGlyph), null, Modifier.size(14.dp), colorFilter = ColorFilter.tint(ink))
        BasicText(if (done) "Thanks!" else "Send", style = SBText.Footnote.style(t, ink, FontWeight.Medium), maxLines = 1, softWrap = false)
      }
    }
  }
}

/** "Other": a small white field, 38 tall, Enter sends */
@Composable
private fun OtherField(value: String, onChange: (String) -> Unit, onSend: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val shape = RoundedCornerShape(t.shape.radius - 1.dp)
  val ink = MessageActionsSpec.ink(t).resolve(dark)
  val style = SBText.Footnote.style(t, ink).copy(textDirection = TextDirection.Content)
  BasicTextField(
    value,
    onChange,
    Modifier
      .padding(top = 8.dp)
      .fillMaxWidth()
      .semantics { contentDescription = "What went wrong, in your words" },
    textStyle = style,
    singleLine = true,
    cursorBrush = SolidColor(ink),
    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
    keyboardActions = KeyboardActions(onSend = { onSend() }),
    decorationBox = { input ->
      Box(
        Modifier
          .sbShadow(MessageActionsSpec.shadow(t).resolve(dark), shape)
          .background(MessageActionsSpec.card(t).resolve(dark), shape)
          .heightIn(min = MessageActionsSpec.metrics(t.shape).input)
          .padding(horizontal = 10.dp),
        contentAlignment = Alignment.CenterStart,
      ) {
        if (value.isEmpty()) BasicText("Tell us more (optional)", style = style.copy(color = t.colors.placeholder.resolve(dark)), maxLines = 1)
        input()
      }
    },
  )
}

/** A part that unfolds below (420ms) and fades in after 80ms, and folds away again – the web's grid-rows fold */
@Composable
private fun Fold(open: Boolean, content: @Composable () -> Unit) {
  val motion = LocalStylebaseMotion.current
  val state = remember { MutableTransitionState(open) }.apply { targetState = open }
  AnimatedVisibility(
    state,
    enter = if (motion) expandVertically(tween(420, easing = MessageActionsSpec.Ease), expandFrom = Alignment.Top) + fadeIn(tween(320, 80)) else EnterTransition.None,
    exit = if (motion) shrinkVertically(tween(420, easing = MessageActionsSpec.Ease), shrinkTowards = Alignment.Top) + fadeOut(tween(220)) else ExitTransition.None,
  ) { content() }
}

/** Two icons on top of each other: one shrinks and blurs away while the other comes in */
@Composable
private fun Morph(second: Boolean, a: @Composable () -> Unit, b: @Composable () -> Unit) {
  val motion = LocalStylebaseMotion.current
  val p by animateFloatAsState(if (second) 1f else 0f, if (motion) tween(300, easing = MessageActionsSpec.Ease) else snap(), label = "morph")
  val fade by animateFloatAsState(if (second) 1f else 0f, if (motion) tween(200) else snap(), label = "fade")
  Box(contentAlignment = Alignment.Center) {
    Box(Modifier.layer(1f - p, 1f - fade), contentAlignment = Alignment.Center) { a() }
    Box(Modifier.layer(p, fade), contentAlignment = Alignment.Center) { b() }
  }
}

private fun Modifier.layer(grow: Float, alpha: Float): Modifier = graphicsLayer {
  this.alpha = alpha
  val s = 0.6f + 0.4f * grow
  scaleX = s
  scaleY = s
  val blur = 2.dp.toPx() * (1f - alpha)
  renderEffect = if (blur > 0.01f) BlurEffect(blur, blur) else null
}

/** Regenerate's arrow: once round per press (640ms), and round and round (900ms a turn) while [busy] */
@Composable
private fun Spin(spins: Int, busy: Boolean, content: @Composable () -> Unit) {
  val motion = LocalStylebaseMotion.current
  val turn = remember { Animatable(0f) }
  LaunchedEffect(spins, busy, motion) {
    if (!motion) return@LaunchedEffect turn.snapTo(0f)
    if (busy) {
      while (true) {
        turn.snapTo(turn.value % 360f)
        turn.animateTo(turn.value + 360f, tween(900, easing = LinearEasing))
      }
    } else if (spins > 0) {
      turn.snapTo(0f)
      turn.animateTo(360f, tween(640, easing = MessageActionsSpec.Ease))
    }
  }
  Box(Modifier.graphicsLayer { rotationZ = turn.value }) { content() }
}

/** A thumb that was just voted gives a little pop: up to 1.22 and turned 8° at 40 %, back by 420ms */
@Composable
private fun Pop(on: Boolean, content: @Composable () -> Unit) {
  val motion = LocalStylebaseMotion.current
  val scale = remember { Animatable(1f) }
  val turn = remember { Animatable(0f) }
  val was = remember { booleanArrayOf(on) }
  LaunchedEffect(on) {
    if (on && !was[0] && motion) {
      launch {
        scale.animateTo(1f, keyframes {
          durationMillis = 420
          1.22f at 168 using MessageActionsSpec.Ease
        })
      }
      turn.animateTo(0f, keyframes {
        durationMillis = 420
        -8f at 168 using MessageActionsSpec.Ease
      })
    }
    was[0] = on
  }
  Box(Modifier.graphicsLayer { scaleX = scale.value; scaleY = scale.value; rotationZ = turn.value }) { content() }
}

/** The speaker: a solid body with two thin sound waves */
@Composable
private fun Speaker(ink: Color) {
  Box {
    Glyph(SpeakerBody, ink)
    Glyph(SpeakerWaves, ink)
  }
}

/** Read aloud playing: four 2-wide bars in the accent blue that bounce (held at 0.8 / 0.5 without motion) */
@Composable
private fun Equalizer(playing: Boolean) {
  val t = StylebaseTheme.current
  val motion = LocalStylebaseMotion.current
  val accent = MessageActionsSpec.accent(t).resolve(t.isDark)
  // Each bar's period and how far into it it starts, as the web's animation-duration and negative delay
  val bars = listOf(900 to 0, 760 to 300, 1000 to 520, 820 to 140)
  val heights = if (motion && playing) {
    val loop = rememberInfiniteTransition(label = "eq")
    bars.map { (period, ahead) ->
      loop.animateFloat(
        0.3f,
        1f,
        infiniteRepeatable(tween(period / 2, easing = androidx.compose.animation.core.FastOutSlowInEasing), RepeatMode.Reverse, androidx.compose.animation.core.StartOffset(ahead)),
        label = "bar",
      ).value
    }
  } else if (playing) listOf(0.8f, 0.5f, 0.8f, 0.5f) else List(4) { 0.3f }
  Canvas(Modifier.size(16.dp)) {
    val w = 2.dp.toPx()
    val gap = 2.dp.toPx()
    val full = 11.dp.toPx()
    val left = (size.width - (4 * w + 3 * gap)) / 2
    heights.forEachIndexed { i, s ->
      val h = full * s
      drawRoundRect(accent, Offset(left + i * (w + gap), (size.height - h) / 2), Size(w, h), CornerRadius(1.dp.toPx()))
    }
  }
}

/**
 * The tooltip: a small white popover 6 above its button, centred on it. On touch there is no hover, so it only shows
 * briefly after Copy ([shown]); TalkBack hears the button's own label instead.
 */
@Composable
private fun Tip(label: String, shown: Boolean) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val p by animateFloatAsState(if (shown) 1f else 0f, if (motion) tween(200, easing = MessageActionsSpec.Ease) else snap(), label = "tip")
  if (p == 0f) return
  val shape = RoundedCornerShape(6.dp)
  BasicText(
    label,
    Modifier
      .clearAndSetSemantics {}
      .layout { measurable, _ ->
        val tip = measurable.measure(Constraints())
        val button = MessageActionsSpec.metrics(t.shape).button.roundToPx()
        layout(0, 0) { tip.place((button - tip.width) / 2, -tip.height - 6.dp.roundToPx()) }
      }
      .graphicsLayer {
        alpha = p
        translationY = (1f - p) * 3.dp.toPx()
      }
      .sbShadow(MessageActionsSpec.shadowPop(t).resolve(dark), shape)
      .background(t.colors.overlay.resolve(dark), shape)
      .padding(horizontal = 8.dp, vertical = 2.dp),
    style = SBText.Caption.style(t, MessageActionsSpec.ink(t).resolve(dark), FontWeight.Medium).copy(lineHeight = 20.sp),
    maxLines = 1,
    softWrap = false,
  )
}

/**
 * Lays its children out in rows [gap] apart both ways, as a wrapping flex row, with the last one pushed to the end of
 * its row – the web's margin-left: auto on Send.
 */
@Composable
private fun EndFlow(modifier: Modifier, gap: Dp, content: @Composable () -> Unit) {
  Layout(content, modifier) { measurables, constraints ->
    val g = gap.roundToPx()
    val width = constraints.maxWidth
    val placeables = measurables.map { it.measure(Constraints(maxWidth = width)) }
    // Rows of indices
    val rows = mutableListOf(mutableListOf<Int>())
    var x = 0
    placeables.forEachIndexed { i, p ->
      val row = rows.last()
      if (row.isNotEmpty() && x + g + p.width > width) {
        rows += mutableListOf(i)
        x = p.width
      } else {
        x += (if (row.isEmpty()) 0 else g) + p.width
        row += i
      }
    }
    val heights = rows.map { r -> r.maxOf { placeables[it].height } }
    val total = heights.sum() + g * (rows.size - 1)
    layout(width, max(constraints.minHeight, total)) {
      var y = 0
      rows.forEachIndexed { ri, r ->
        var px = 0
        r.forEach { i ->
          val p = placeables[i]
          val last = i == placeables.lastIndex
          val at = if (last) max(px, width - p.width) else px
          p.placeRelative(at, y + (heights[ri] - p.height) / 2)
          px = at + p.width + g
        }
        y += heights[ri] + g
      }
    }
  }
}

/** A 0.5 hairline just inside the shape, the web's inset box-shadow */
private fun Modifier.insideHairline(color: Color, radius: Dp): Modifier = drawBehind {
  val w = 0.5.dp.toPx()
  drawRoundRect(color, Offset(w / 2, w / 2), Size(size.width - w, size.height - w), CornerRadius(radius.toPx() - w / 2), style = androidx.compose.ui.graphics.drawscope.Stroke(w))
}

@Composable
private fun Glyph(icon: ImageVector, ink: Color, modifier: Modifier = Modifier) {
  Image(rememberVectorPainter(icon), null, modifier.size(16.dp), colorFilter = ColorFilter.tint(ink))
}

// The web's 16-grid glyphs: solid ones filled, the rest stroked at 1.1
private val CopyGlyph = svgIcon("Copy", 16f, listOf("M5.5 2A1.5 1.5 0 0 0 4 3.5V4h5A3 3 0 0 1 12 7v5h.5a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 12.5 2h-7ZM3.5 5A1.5 1.5 0 0 0 2 6.5v6A1.5 1.5 0 0 0 3.5 14H9a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 9 5H3.5Z"))
private val CheckGlyph = svgIcon("Check", 16f, listOf("M1.5 8a6.5 6.5 0 1 1 13 0 6.5 6.5 0 0 1-13 0Zm8.9-1.2a.5.5 0 0 0-.8-.6L7.44 9.23 6.35 8.15a.5.5 0 1 0-.7.7l1.5 1.5a.5.5 0 0 0 .76-.06l2.5-3.5Z"))
private val TickGlyph = svgIcon("Tick", 16f, listOf("M3.5 8.5 6.5 11.5 12.5 4.5"), width = 1.5f)
private val RedoGlyph = svgIcon("Redo", 16f, listOf("M13 8a5 5 0 1 1-1.46-3.54M13 2.5v2.5h-2.5"), width = 1.1f)
private val ThumbGlyph = svgIcon("Thumb", 16f, listOf("M4.5 7v6.5H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h1.5Zm1 6.5h5.95a1.5 1.5 0 0 0 1.47-1.2l.86-4.3A1.5 1.5 0 0 0 12.31 6.2H9.5l.42-2.08A1.4 1.4 0 0 0 7.3 3.1L5.5 6.8v6.7Z"))
private val NextGlyph = svgIcon("Next", 16f, listOf("M10.85 7.65a.5.5 0 0 1 0 .7L7.2 12a.5.5 0 0 1-.7-.7L9.79 8 6.5 4.7a.5.5 0 1 1 .7-.7l3.65 3.65Z"))
private val CloseGlyph = svgIcon("Close", 16f, listOf("m4.5 4.5 7 7m0-7-7 7"), width = 1.1f)
private val SpeakerBody = svgIcon("SpeakerBody", 16f, listOf("M7.4 3.2a.6.6 0 0 1 1 .46v8.68a.6.6 0 0 1-1 .46L4.6 10.5H3A1.5 1.5 0 0 1 1.5 9V7A1.5 1.5 0 0 1 3 5.5h1.6l2.8-2.3Z"))
private val SpeakerWaves = svgIcon("SpeakerWaves", 16f, listOf("M10.6 6.2a2.6 2.6 0 0 1 0 3.6M12.4 4.4a5.2 5.2 0 0 1 0 7.2"), width = 1.1f)
