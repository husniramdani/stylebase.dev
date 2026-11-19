package dev.stylebase

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.keyframes
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.semantics.traversalIndex
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.window.DialogProperties
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.launch
import kotlin.math.max

/**
 * A dialog in the Stylebase look: the screen dims, and a white card with the [title], a quiet [description], the
 * [content] (it scrolls when it is taller than the window) and the [footer]'s actions at the end. On a phone it is a
 * sheet from the bottom, as wide as the screen; wider windows get a centered card of [size].
 *
 * Back, the × ([closeButton], named [closeLabel]) and a tap on the dimmed backdrop ([closeOnBackdrop]; otherwise the
 * card gives a small nudge) call [onDismissRequest]. TalkBack's focus goes to the first control in the content, then
 * in the footer, and back to what it was on when the dialog closes.
 */
@Composable
fun Dialog(
  open: Boolean,
  onDismissRequest: () -> Unit,
  title: String,
  modifier: Modifier = Modifier,
  description: String? = null,
  size: DialogSpec.Size = DialogSpec.Size.Md,
  closeOnBackdrop: Boolean = true,
  closeButton: Boolean = true,
  closeLabel: String = "Close",
  footer: (@Composable RowScope.() -> Unit)? = null,
  content: (@Composable ColumnScope.() -> Unit)? = null,
) {
  DialogLayer(open, title, size, onBack = onDismissRequest, onBackdrop = if (closeOnBackdrop) onDismissRequest else null) { sheet, bottom, nudge ->
    val body = rememberSBFocusTarget()
    val foot = rememberSBFocusTarget()
    val panel = rememberSBFocusTarget()
    LaunchedEffect(Unit) { panel.requestFirstControl(body, foot, panel) }
    DialogPanel(
      title,
      description,
      alert = false,
      onClose = if (closeButton) onDismissRequest else null,
      closeLabel = closeLabel,
      sheet = sheet,
      bottom = bottom,
      modifier = modifier.then(nudge).sbFocusTarget(panel),
      bodyTarget = body,
      footTarget = foot,
      footer = footer,
      content = content,
    )
  }
}

/**
 * A dialog that asks to confirm one thing: [title], [description] and optional [content], then [cancelLabel] and
 * [confirmLabel] (red with [danger]). The backdrop doesn't close it, and TalkBack's focus starts on the safe button.
 *
 * Confirm runs [onConfirm] with a busy button; once it returns the dialog closes through [onDismissRequest], and if
 * it throws it stays open. Cancel and Back call [onCancel] and then [onDismissRequest].
 */
@Composable
fun AlertDialog(
  open: Boolean,
  onDismissRequest: () -> Unit,
  title: String,
  onConfirm: suspend () -> Unit,
  modifier: Modifier = Modifier,
  description: String? = null,
  confirmLabel: String = "Confirm",
  cancelLabel: String = "Cancel",
  danger: Boolean = false,
  size: DialogSpec.Size = DialogSpec.Size.Sm,
  onCancel: () -> Unit = {},
  content: (@Composable ColumnScope.() -> Unit)? = null,
) {
  var busy by remember { mutableStateOf(false) }
  if (!open) busy = false
  val scope = rememberCoroutineScope()
  val cancel = {
    if (!busy) {
      onCancel()
      onDismissRequest()
    }
  }
  DialogLayer(open, title, size, onBack = cancel, onBackdrop = null, busy = busy) { sheet, bottom, nudge ->
    val safe = rememberSBFocusTarget()
    LaunchedEffect(Unit) { safe.request() }
    AlertPanel(
      title,
      description,
      confirmLabel,
      cancelLabel,
      danger,
      busy,
      sheet,
      bottom,
      modifier.then(nudge),
      onCancel = cancel,
      onConfirm = {
        if (!busy) {
          busy = true
          scope.launch {
            val ok = runCatching { onConfirm() }.isSuccess
            busy = false
            if (ok) onDismissRequest()
          }
        }
      },
      safe = safe,
      content = content,
    )
  }
}

/** The alert's card: the head, the content and its two buttons – the snapshot tests draw it on its own */
@Composable
internal fun AlertPanel(
  title: String,
  description: String?,
  confirmLabel: String,
  cancelLabel: String,
  danger: Boolean,
  busy: Boolean,
  sheet: Boolean,
  bottom: Dp,
  modifier: Modifier = Modifier,
  onCancel: () -> Unit = {},
  onConfirm: () -> Unit = {},
  safe: SBFocusTarget? = null,
  content: (@Composable ColumnScope.() -> Unit)? = null,
) {
  DialogPanel(
    title,
    description,
    alert = true,
    onClose = null,
    closeLabel = "",
    sheet = sheet,
    bottom = bottom,
    modifier = modifier,
    footer = {
      // On a phone the two share the row
      val share = if (sheet) Modifier.weight(1f) else Modifier
      AlertButton(cancelLabel, Tone.Plain, busy = false, enabled = !busy, share.then(if (safe != null) Modifier.sbFocusTarget(safe) else Modifier), onCancel)
      AlertButton(confirmLabel, if (danger) Tone.Danger else Tone.Primary, busy = busy, enabled = true, share, onConfirm)
    },
    content = content,
  )
}

/**
 * The card both dialogs draw: the head with the title, the description and the ×, the content between hairlines that
 * show while it scrolls, and the footer. [sheet] squares the bottom corners and lets the footer wrap; [bottom] is the
 * room below the last row (16, or the gesture bar's height when that is taller).
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun DialogPanel(
  title: String,
  description: String?,
  alert: Boolean,
  onClose: (() -> Unit)?,
  closeLabel: String,
  sheet: Boolean,
  bottom: Dp,
  modifier: Modifier = Modifier,
  bodyTarget: SBFocusTarget? = null,
  footTarget: SBFocusTarget? = null,
  footer: (@Composable RowScope.() -> Unit)? = null,
  content: (@Composable ColumnScope.() -> Unit)? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = DialogSpec.metrics(t.shape)
  val shape = if (sheet) RoundedCornerShape(topStart = m.radius, topEnd = m.radius) else RoundedCornerShape(m.radius)
  val line = DialogSpec.line(t).resolve(dark)
  Box(
    modifier
      .sbShadow(DialogSpec.shadow(t).resolve(dark), shape)
      .background(DialogSpec.surface(t).resolve(dark), shape)
      .semantics {
        isTraversalGroup = true
        paneTitle = title
      },
  ) {
  Column {
    // The head: the title and the quiet line; the × sits on the title's first line
    val last = content == null && footer == null
    Row(
      Modifier
        .fillMaxWidth()
        .padding(start = 20.dp, end = if (onClose != null) 12.dp else 20.dp, top = if (alert) 20.dp else 16.dp, bottom = if (last) (if (sheet) bottom else 20.dp) else 0.dp),
      horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      Column(Modifier.weight(1f).semantics { isTraversalGroup = true; traversalIndex = -2f }, verticalArrangement = Arrangement.spacedBy(4.dp)) {
        BasicText(
          title,
          Modifier.semantics { heading() },
          style = SBText.Subheadline.style(t, DialogSpec.strong(t).resolve(dark), FontWeight.Medium)
            .copy(letterSpacing = (-0.005).em),
        )
        if (!description.isNullOrEmpty()) {
          BasicText(description, style = SBText.Footnote.style(t, DialogSpec.text(t).resolve(dark)))
        }
      }
      // Room for the ×: 32 less the 2 it reaches past the padding, and as tall as it reaches below the head's top padding
      if (onClose != null) androidx.compose.foundation.layout.Spacer(Modifier.size(m.close - 2.dp, m.close - 5.dp))
    }

    if (content != null) {
      val scroll = rememberScrollState()
      Column(
        Modifier
          .weight(1f, fill = false)
          .fillMaxWidth()
          .then(if (bodyTarget != null) Modifier.sbFocusTarget(bodyTarget) else Modifier)
          .semantics { isTraversalGroup = true }
          // A hairline at the top once it is scrolled, at the bottom while there is more
          .drawWithContent {
            drawContent()
            val w = 1.dp.toPx()
            if (scroll.value > 0) drawRect(line, size = androidx.compose.ui.geometry.Size(size.width, w))
            if (scroll.value < scroll.maxValue) drawRect(line, Offset(0f, size.height - w), androidx.compose.ui.geometry.Size(size.width, w))
          }
          .verticalScroll(scroll)
          .padding(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 20.dp),
      ) { content() }
    }

    if (footer != null) {
      // The actions at the end; they wrap onto a second line 14 below rather than squeezing
      FlowRow(
        Modifier
          .fillMaxWidth()
          .then(if (footTarget != null) Modifier.sbFocusTarget(footTarget) else Modifier)
          .semantics { isTraversalGroup = true }
          .padding(start = 16.dp, end = 16.dp, top = if (content == null) 20.dp else 0.dp, bottom = if (sheet) bottom else 16.dp),
        horizontalArrangement = Arrangement.spacedBy(m.actionGap, Alignment.End),
        verticalArrangement = Arrangement.spacedBy(m.actionRowGap),
        itemVerticalAlignment = Alignment.CenterVertically,
      ) { footer() }
    }
  }
  // The × sits over the head, 5 above the title's line and 2 out past the head's end padding. It is drawn on the card,
  // not in the head row, so its 48 touch area isn't cut to the head's height; TalkBack still reads it after the title
  if (onClose != null) {
    Box(Modifier.align(Alignment.TopEnd).padding(top = 11.dp, end = 10.dp).semantics { traversalIndex = -1f }) { CloseButton(closeLabel, onClose) }
  }
  }
}

/** Body text in a dialog: 13/20 in the card's ink */
@Composable
internal fun DialogText(text: String, modifier: Modifier = Modifier) {
  val t = StylebaseTheme.current
  BasicText(text, modifier, style = SBText.Footnote.style(t, DialogSpec.ink(t).resolve(t.isDark)))
}

/** The ×: a 32 ghost square */
@Composable
private fun CloseButton(label: String, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = DialogSpec.metrics(t.shape)
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val wash by animateColorAsState(if (pressed) DialogSpec.wash(t).resolve(dark) else Color.Transparent, tween(140), label = "wash")
  val ink by animateColorAsState((if (pressed) DialogSpec.ink(t) else DialogSpec.icon(t)).resolve(dark), tween(140), label = "ink")
  val scale by animateFloatAsState(if (pressed) 0.94f else 1f, tween(160, easing = DialogSpec.Ease), label = "scale")
  Box(
    Modifier
      .size(m.close)
      .clickable(source, indication = null, role = Role.Button, onClick = onClick)
      .semantics { contentDescription = label }
      .graphicsLayer {
        scaleX = scale
        scaleY = scale
      }
      .background(wash, RoundedCornerShape(t.shape.radius)),
    contentAlignment = Alignment.Center,
  ) {
    Image(rememberVectorPainter(CloseIcon), null, Modifier.size(15.dp), colorFilter = ColorFilter.tint(ink))
  }
}

private enum class Tone { Plain, Primary, Danger }

/** AlertDialog's own buttons: the white secondary, the dark chip and the red fill; busy keeps the width and turns a small arc */
@Composable
private fun AlertButton(label: String, tone: Tone, busy: Boolean, enabled: Boolean, modifier: Modifier, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = DialogSpec.metrics(t.shape)
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val active = pressed && enabled && !busy
  val shape = RoundedCornerShape(t.shape.radius)
  val fill by animateColorAsState(
    when (tone) {
      Tone.Plain -> DialogSpec.btn(t)
      Tone.Primary -> if (active) DialogSpec.solidHover(t) else DialogSpec.solid(t)
      Tone.Danger -> if (active) DialogSpec.dangerBgHover(t) else DialogSpec.dangerBg(t)
    }.resolve(dark),
    tween(140),
    label = "fill",
  )
  val ink = when (tone) {
    Tone.Plain -> DialogSpec.strong(t)
    Tone.Primary -> DialogSpec.onSolid(t)
    Tone.Danger -> DialogSpec.danger(t)
  }.resolve(dark)
  val scale by animateFloatAsState(if (active) 0.97f else 1f, tween(160, easing = DialogSpec.Ease), label = "scale")
  val alpha by animateFloatAsState(if (enabled) 1f else 0.4f, tween(140), label = "alpha")
  Box(
    modifier
      .semantics(mergeDescendants = true) { if (busy) stateDescription = "Busy" }
      .clickable(source, indication = null, enabled = enabled && !busy, role = Role.Button, onClick = onClick)
      .graphicsLayer {
        scaleX = scale
        scaleY = scale
        this.alpha = alpha
      }
      .sbShadow(if (tone == Tone.Plain) (if (active) DialogSpec.btnShadowHover(t) else DialogSpec.btnShadow(t)).resolve(dark) else emptyList(), shape)
      .background(fill, shape)
      .heightIn(min = m.button)
      .padding(horizontal = 14.dp),
    contentAlignment = Alignment.Center,
  ) {
    BasicText(
      label,
      Modifier.alpha(if (busy) 0f else 1f),
      style = SBText.Footnote.style(t, ink, FontWeight.Medium),
      maxLines = 1,
      softWrap = false,
      overflow = TextOverflow.Ellipsis,
    )
    if (busy) BusyArc(ink)
  }
}

/** A 14 ring with a quarter left out, turning once every 700ms; still without motion */
@Composable
private fun BusyArc(color: Color) {
  val motion = LocalStylebaseMotion.current
  val turn by rememberInfiniteTransition(label = "busy").animateFloat(0f, if (motion) 360f else 0f, infiniteRepeatable(tween(700, easing = LinearEasing)), label = "turn")
  Canvas(Modifier.size(14.dp).clearAndSetSemantics {}) {
    val w = 1.5.dp.toPx()
    rotate(turn) {
      drawArc(color, -45f, 270f, false, Offset(w / 2, w / 2), androidx.compose.ui.geometry.Size(size.width - w, size.height - w), style = Stroke(w, cap = StrokeCap.Butt))
    }
  }
}

/**
 * The window both dialogs open in: the dimmed backdrop and the card, a sheet from the bottom on a phone (the window
 * at most 552 wide, as the web's container query of 520 inside 16 on each side), with the web's motion in and out:
 * the backdrop fades in over 180ms and out over 200ms; the sheet rises over 320ms and drops over 200ms; the card
 * grows in from 0.97, 6 lower, over 240ms and fades out to 0.98 over 150ms. TalkBack's focus goes back to where it
 * was once the dialog has gone.
 */
@Composable
private fun DialogLayer(
  open: Boolean,
  title: String,
  size: DialogSpec.Size,
  onBack: () -> Unit,
  onBackdrop: (() -> Unit)?,
  busy: Boolean = false,
  card: @Composable (sheet: Boolean, bottom: Dp, nudge: Modifier) -> Unit,
) {
  val motion = LocalStylebaseMotion.current
  val back = rememberSBFocusReturn()
  var shown by remember { mutableStateOf(false) }
  var leaving by remember { mutableStateOf(false) }
  val scrim = remember { Animatable(0f) }
  val panel = remember { Animatable(0f) }
  val density = LocalDensity.current
  val window = LocalWindowInfo.current.containerSize
  val sheet = with(density) { window.width.toDp() } - 32.dp <= 520.dp
  if (open && !shown) {
    back.capture()
    shown = true
  }
  if (!shown) return

  androidx.compose.ui.window.Dialog(
    onDismissRequest = { if (!busy && !leaving) onBack() },
    properties = DialogProperties(dismissOnClickOutside = false, usePlatformDefaultWidth = false, decorFitsSystemWindows = false),
  ) {
    // The window would dim what is behind it on its own; the scrim below is the web's, so that dim is switched off
    val dialogWindow = (androidx.compose.ui.platform.LocalView.current.parent as? androidx.compose.ui.window.DialogWindowProvider)?.window
    // and so is the window's own fade in and out: the motion below is the web's
    androidx.compose.runtime.SideEffect {
      dialogWindow?.setDimAmount(0f)
      dialogWindow?.setWindowAnimations(0)
    }
    // Runs in the dialog's window once it has drawn its first frame, so the motion isn't over before it shows
    LaunchedEffect(open) {
      androidx.compose.runtime.withFrameNanos { }
      if (open) {
        leaving = false
        coroutineScope {
          launch { if (motion) scrim.animateTo(1f, tween(180, easing = SBMotion.EaseStandard)) else scrim.snapTo(1f) }
          launch { if (motion) panel.animateTo(1f, tween(if (sheet) 320 else 240, easing = DialogSpec.Ease)) else panel.snapTo(1f) }
        }
      } else {
        leaving = true
        coroutineScope {
          launch { if (motion) scrim.animateTo(0f, tween(200, easing = SBMotion.EaseStandard)) else scrim.snapTo(0f) }
          launch { if (motion) panel.animateTo(0f, tween(if (sheet) 200 else 150, easing = if (sheet) SheetOut else EaseIn)) else panel.snapTo(0f) }
        }
        shown = false
        leaving = false
        back.restore()
      }
    }
    val t = StylebaseTheme.current
    val dark = t.isDark
    val m = DialogSpec.metrics(t.shape)
    val scope = rememberCoroutineScope()
    val nudge = remember { Animatable(1f) }
    val scrimColor = DialogSpec.scrim(t).resolve(dark)
    val top = WindowInsets.statusBars.asPaddingValues().calculateTopPadding()
    val bottom = max(16.dp.value, WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding().value).dp
    Box(
      Modifier
        .fillMaxSize()
        .drawBehind { drawRect(scrimColor.copy(alpha = scrimColor.alpha * scrim.value)) }
        .pointerInput(onBackdrop, busy, leaving) {
          detectTapGestures {
            if (leaving) return@detectTapGestures
            if (onBackdrop != null && !busy) onBackdrop()
            else if (motion) scope.launch {
              nudge.animateTo(1f, keyframes { durationMillis = 240; 1.012f at 120 using EaseOutCss })
            }
          }
        }
        .padding(top = if (sheet) top + 40.dp else top + 24.dp, bottom = if (sheet) 0.dp else 24.dp, start = if (sheet) 0.dp else 16.dp, end = if (sheet) 0.dp else 16.dp),
      contentAlignment = if (sheet) Alignment.BottomCenter else Alignment.Center,
    ) {
      val width = when (size) {
        DialogSpec.Size.Sm -> m.widthSm
        DialogSpec.Size.Md -> m.widthMd
        DialogSpec.Size.Lg -> m.widthLg
      }
      val p = panel.value
      val motionLayer = Modifier
        // Taps on the card stay on the card
        .pointerInput(Unit) { detectTapGestures { } }
        .graphicsLayer {
          val k = nudge.value
          if (sheet) {
            translationY = this.size.height * (1f - p)
            scaleX = k
            scaleY = k
          } else {
            alpha = p
            val s = (if (leaving) 0.98f + 0.02f * p else 0.97f + 0.03f * p) * k
            scaleX = s
            scaleY = s
            if (!leaving) translationY = 6.dp.toPx() * (1f - p)
          }
        }
      card(sheet, bottom, Modifier.then(motionLayer).then(if (sheet) Modifier.fillMaxWidth() else Modifier.widthIn(max = width).fillMaxWidth()))
    }
  }
}

private val SheetOut = CubicBezierEasing(0.4f, 0f, 1f, 1f)
private val EaseIn = CubicBezierEasing(0.42f, 0f, 1f, 1f)
private val EaseOutCss = CubicBezierEasing(0f, 0f, 0.58f, 1f)

/** Cancel01 – Hugeicons Free (MIT, © Hugeicons, hugeicons.com), at 1.9 as the web draws it */
private val CloseIcon = svgIcon("Close", 24f, listOf("M18 6L6.00081 17.9992M17.9992 18L6 6.00085"), width = 1.9f)
