package dev.stylebase

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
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
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlurEffect
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathMeasure
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.max

/** Where a tool call stands */
enum class ToolCallStatus { Running, Success, Error }

/**
 * One tool call of an AI agent: one white card whose header row holds the tool's [icon] (a wrench by default), its
 * [name] in mono, a short [summary] and the status – a blue spinner with a live timer counting from [startedAt]
 * (epoch ms), a blue check with the [duration] (ms), or a red "Failed". Tapping it opens the [args] and the [result]:
 * JSON strings are pretty-printed and highlighted, other text is shown as it is; each block has a copy button, and a
 * block taller than [maxCodeHeight] is capped with a fade and "Show all". An error shows its message and, with
 * [onRetry], a Retry button; with [openOnError] the card opens when the call fails and closes again on the next run,
 * unless someone toggled it. TalkBack hears "name running / finished / failed" politely.
 */
@Composable
fun ToolCallCard(
  name: String,
  status: ToolCallStatus,
  modifier: Modifier = Modifier,
  summary: String? = null,
  icon: ImageVector? = null,
  args: String? = null,
  result: String? = null,
  error: String? = null,
  startedAt: Long? = null,
  duration: Long? = null,
  defaultOpen: Boolean = false,
  openOnError: Boolean = true,
  maxCodeHeight: Dp = 220.dp,
  onRetry: (() -> Unit)? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val shape = RoundedCornerShape(t.shape.radiusLg)
  var open by remember { mutableStateOf(defaultOpen) }

  // Open on failure, close again on the next run – only while nobody has toggled it by hand
  var prevStatus by remember { mutableStateOf(status) }
  var autoOpened by remember { mutableStateOf(false) }
  if (status != prevStatus) {
    if (openOnError) {
      if (status == ToolCallStatus.Error && !open) {
        open = true
        autoOpened = true
      } else if (prevStatus == ToolCallStatus.Error && autoOpened) {
        open = false
        autoOpened = false
      }
    }
    prevStatus = status
  }

  // The stopwatch: live while running (every 100ms; read once with motion off), the last value after
  val running = status == ToolCallStatus.Running
  val start = remember(running, startedAt) { startedAt ?: System.currentTimeMillis() }
  var measured by remember { mutableStateOf<Long?>(null) }
  if (running && (!motion || measured == null)) measured = System.currentTimeMillis() - start
  if (running && motion) {
    LaunchedEffect(start) {
      while (true) {
        measured = System.currentTimeMillis() - start
        delay(100)
      }
    }
  }
  val ms = if (running) measured ?: 0L else duration ?: measured
  val announce = when (status) {
    ToolCallStatus.Running -> "$name running"
    ToolCallStatus.Success -> "$name finished"
    ToolCallStatus.Error -> "$name failed${if (error != null) ": $error" else ""}"
  }
  // Only a change is spoken, and only for a while: a standing "name finished" would be a second stop after the head when swiping
  var spoken by remember { mutableStateOf("") }
  var said by remember { mutableStateOf(announce) }
  LaunchedEffect(announce) {
    if (announce != said) {
      said = announce
      spoken = announce
      delay(5000)
      spoken = ""
    }
  }

  BoxWithConstraints(
    modifier
      .fillMaxWidth()
      .semantics { isTraversalGroup = true }
      .sbShadow(ToolCallCardSpec.shadow(t).resolve(dark), shape)
      .clip(shape)
      .background(t.colors.surface.resolve(dark)),
  ) {
    // @container (max-width: 360px): a little less padding
    val narrow = maxWidth <= 360.dp
    val pad = if (narrow) 12.dp else 14.dp
    Column(Modifier.fillMaxWidth()) {
      Head(name, summary, icon, status, ms, open, narrow, pad) {
        autoOpened = false
        open = !open
      }
      val fold = remember { MutableTransitionState(open) }.apply { targetState = open }
      AnimatedVisibility(
        fold,
        enter = if (motion) expandVertically(tween(380, easing = ToolCallCardSpec.Ease), expandFrom = Alignment.Top) + fadeIn(tween(240)) else EnterTransition.None,
        exit = if (motion) shrinkVertically(tween(380, easing = ToolCallCardSpec.Ease), shrinkTowards = Alignment.Top) + fadeOut(tween(240)) else ExitTransition.None,
      ) {
        val line = ToolCallCardSpec.line(t).resolve(dark)
        Column(
          Modifier
            .fillMaxWidth()
            // A 0.5 hairline that takes 1, as the web's border measures
            .drawBehind { drawLine(line, Offset(0f, 0.25.dp.toPx()), Offset(size.width, 0.25.dp.toPx()), 0.5.dp.toPx()) }
            .padding(top = 1.dp)
            .padding(start = pad, end = pad, top = 12.dp, bottom = if (narrow) 12.dp else 14.dp),
          verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
          if (status == ToolCallStatus.Error) ErrorPanel(error ?: "The tool call failed.", onRetry)
          if (args != null) CodeSection("Arguments", args, maxCodeHeight)
          if (result != null) CodeSection("Result", result, maxCodeHeight)
          else if (running) {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
              Box(Modifier.heightIn(min = 28.dp), contentAlignment = Alignment.CenterStart) { Label("Result") }
              Pending("Waiting for result…")
            }
          }
          if (args == null && result == null && status == ToolCallStatus.Success) Pending("No arguments or result.")
        }
      }
    }
    // Takes no room but is 1px itself: Compose leaves zero-size nodes out of the accessibility tree, so a 0dp live region is never spoken.
    // Last, so nothing is drawn over it (a covered node is dropped too), and 24 in, clear of the rounded corner's clip
    Box(
      Modifier
        .layout { m, _ -> val p = m.measure(Constraints.fixed(1, 1)); layout(0, 0) { p.place(24.dp.roundToPx(), 24.dp.roundToPx()) } }
        .semantics {
          liveRegion = LiveRegionMode.Polite
          contentDescription = spoken
          // Nothing to say: out of TalkBack's way (and not an unlabelled node)
          if (spoken.isEmpty()) hideFromAccessibility()
        },
    )
  }
}

/** The header row: icon, name and summary, status, chevron; 52 tall on touch */
@Composable
private fun Head(name: String, summary: String?, icon: ImageVector?, status: ToolCallStatus, ms: Long?, open: Boolean, narrow: Boolean, pad: Dp, onToggle: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  // On touch there is no hover, so a press shows the web's hover look
  val wash by animateColorAsState(if (pressed) ToolCallCardSpec.washBig(t).resolve(dark) else Color.Transparent, tween(160), label = "wash")
  val chevron by animateColorAsState((if (pressed) ToolCallCardSpec.ink(t) else ToolCallCardSpec.icon(t)).resolve(dark), tween(160), label = "chevron")
  val turn by animateFloatAsState(if (open) 180f else 0f, if (motion) tween(360, easing = ToolCallCardSpec.Ease) else snap(), label = "turn")
  val iconInk = ToolCallCardSpec.icon(t).resolve(dark)
  Row(
    Modifier
      .fillMaxWidth()
      .semantics(mergeDescendants = true) { stateDescription = if (open) "Expanded" else "Collapsed" }
      .clickable(source, indication = null, role = Role.Button, onClick = onToggle)
      .then(if (focused) Modifier.insideFocus(ToolCallCardSpec.focus(t).resolve(dark)) else Modifier)
      .background(wash)
      .heightIn(min = ToolCallCardSpec.metrics(t.shape).head)
      .padding(horizontal = pad),
    horizontalArrangement = Arrangement.spacedBy(if (narrow) 8.dp else 10.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Image(rememberVectorPainter(icon ?: WrenchIcon), null, Modifier.size(16.dp), colorFilter = ColorFilter.tint(iconInk))
    BoxWithConstraints(Modifier.weight(1f)) {
      val cap = maxWidth * 0.55f
      Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        BasicText(
          name,
          Modifier.widthIn(max = cap).alignByBaseline(),
          style = SBText.Caption.style(t, ToolCallCardSpec.strong(t).resolve(dark), FontWeight.Medium).copy(fontFamily = FontFamily.Monospace, lineHeight = 20.sp),
          maxLines = 1,
          softWrap = false,
          overflow = TextOverflow.Ellipsis,
        )
        if (summary != null) {
          BasicText(
            summary,
            Modifier.weight(1f).alignByBaseline(),
            style = SBText.Footnote.style(t, ToolCallCardSpec.text(t).resolve(dark)).copy(textDirection = TextDirection.Content),
            maxLines = 1,
            softWrap = false,
            overflow = TextOverflow.Ellipsis,
          )
        }
      }
    }
    key(status) {
      Row(
        Modifier.statusIn(motion),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        when (status) {
          ToolCallStatus.Running -> RunSpinner()
          ToolCallStatus.Success -> DoneMark()
          ToolCallStatus.Error -> ErrorMark(Modifier.size(14.dp))
        }
        val error = status == ToolCallStatus.Error
        val text = if (error) "Failed" else ms?.let { formatMs(it, status == ToolCallStatus.Running) }
        if (text != null) {
          BasicText(
            text,
            style = SBText.Caption.style(
              t,
              (if (error) ToolCallCardSpec.red(t) else ToolCallCardSpec.muted(t)).resolve(dark),
              if (error) FontWeight.Medium else FontWeight.Normal,
            ).copy(fontFeatureSettings = "tnum"),
            maxLines = 1,
            softWrap = false,
          )
        }
      }
    }
    Image(rememberVectorPainter(ChevronIcon), null, Modifier.size(12.dp).graphicsLayer { rotationZ = turn }, colorFilter = ColorFilter.tint(chevron))
  }
}

/** A label, a copy button and the code: capped past [cap] with a fade and "Show all", scrolling past 640 when shown */
@Composable
private fun CodeSection(label: String, value: String, cap: Dp) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val pretty = remember(value) { prettyJson(value) }
  val text = pretty ?: value
  var full by remember { mutableStateOf(false) }
  var natural by remember { mutableIntStateOf(0) }
  Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
    Row(Modifier.fillMaxWidth().heightIn(min = 28.dp), verticalAlignment = Alignment.CenterVertically) {
      Box(Modifier.weight(1f)) { Label(label) }
      CopyButton(text, label.lowercase())
    }
    val code = ToolCallCardSpec.code(t).resolve(dark)
    val line = ToolCallCardSpec.line(t).resolve(dark)
    val radius = t.shape.radiusSm + 3.dp
    val shape = RoundedCornerShape(radius)
    val capPx = with(androidx.compose.ui.platform.LocalDensity.current) { cap.roundToPx() }
    val extra = with(androidx.compose.ui.platform.LocalDensity.current) { 24.dp.roundToPx() }
    val openMax = 640.dp
    val capped = natural > capPx + extra
    val scroll = rememberScrollState()
    val fade by animateFloatAsState(if (capped && !full) 1f else 0f, if (motion) tween(240) else snap(), label = "fade")
    val mono = SBText.Caption.style(t, ToolCallCardSpec.muted(t).resolve(dark)).copy(fontFamily = FontFamily.Monospace, lineHeight = 20.sp)
    val highlighted = remember(text, dark, pretty != null) { if (pretty != null) highlight(text, t, dark) else AnnotatedString(text) }
    Box(
      Modifier
        .fillMaxWidth()
        .clip(shape)
        .background(code)
        .then(if (motion) Modifier.animateContentSize(tween(420, easing = ToolCallCardSpec.Ease)) else Modifier)
        // Uncapped still needs a finite bound: in a lazy list the height is unbounded, which a scroll can't take
        .heightIn(max = if (!capped) 20000.dp else if (full) openMax else cap)
        // The 0.5 frame and, while capped, a 56 fade into the panel's color over the bottom
        .drawWithContent {
          drawContent()
          if (fade > 0f) {
            val h = 56.dp.toPx()
            drawRect(Brush.verticalGradient(listOf(code.copy(alpha = 0f), code), size.height - h, size.height), Offset(0f, size.height - h), Size(size.width, h), alpha = fade)
          }
          val w = 0.5.dp.toPx()
          drawRoundRect(line, Offset(w / 2, w / 2), Size(size.width - w, size.height - w), CornerRadius(radius.toPx() - w / 2), style = Stroke(w))
        }
        .verticalScroll(scroll, enabled = capped && full)
        .layout { measurable, constraints ->
          val p = measurable.measure(constraints)
          if (natural != p.height) natural = p.height
          layout(p.width, p.height) { p.placeRelative(0, 0) }
        },
    ) {
      BasicText(highlighted, Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp), style = mono)
    }
    if (capped) {
      val source = remember { MutableInteractionSource() }
      val pressed by source.collectIsPressedAsState()
      BasicText(
        if (full) "Show less" else "Show all",
        Modifier
          .offset(x = (-4).dp)
          .clickable(source, indication = null, role = Role.Button) { full = !full }
          .semantics { stateDescription = if (full) "Expanded" else "Collapsed" }
          .padding(horizontal = 4.dp, vertical = 2.dp),
        style = SBText.Caption.style(t, (if (pressed) ToolCallCardSpec.ink(t) else ToolCallCardSpec.text(t)).resolve(dark), FontWeight.Medium),
      )
    }
  }
}

/** The tiny uppercase label: "ARGUMENTS", "RESULT" */
@Composable
private fun Label(text: String) {
  val t = StylebaseTheme.current
  BasicText(
    text.uppercase(),
    style = SBText.Caption.style(t, ToolCallCardSpec.muted(t).resolve(t.isDark), FontWeight.Medium).copy(fontSize = 10.sp, lineHeight = 16.sp, letterSpacing = 0.5.sp),
  )
}

@Composable
private fun Pending(text: String) {
  val t = StylebaseTheme.current
  BasicText(text, style = SBText.Caption.style(t, ToolCallCardSpec.muted(t).resolve(t.isDark)))
}

/** Copy: a small white icon button with the card's hairline; the copy icon blurs into a blue check for 1.4s */
@Composable
private fun CopyButton(text: String, label: String) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  @Suppress("DEPRECATION")
  val clipboard = LocalClipboardManager.current
  var copied by remember { mutableLongStateOf(0L) }
  LaunchedEffect(copied) {
    if (copied != 0L) {
      delay(1400)
      copied = 0L
    }
  }
  val on = copied != 0L
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radiusSm + 1.dp
  val shape = RoundedCornerShape(radius)
  val ink by animateColorAsState(
    when {
      on -> ToolCallCardSpec.accent(t)
      pressed -> ToolCallCardSpec.ink(t)
      else -> ToolCallCardSpec.icon(t)
    }.resolve(dark),
    tween(160),
    label = "ink",
  )
  val p by animateFloatAsState(if (on) 1f else 0f, if (motion) tween(320, easing = ToolCallCardSpec.Ease) else snap(), label = "swap")
  val surface = t.colors.surface.resolve(dark)
  val fill = if (pressed) ToolCallCardSpec.washBig(t).resolve(dark).compositeOverColor(surface) else surface
  Box(
    Modifier
      .clickable(source, indication = null, role = Role.Button) {
        clipboard.setText(AnnotatedString(text))
        copied = System.currentTimeMillis()
      }
      .semantics { contentDescription = if (on) "Copied" else "Copy $label" }
      .then(if (focused) Modifier.focusRing(ToolCallCardSpec.focus(t).resolve(dark), radius) else Modifier)
      .sbShadow(ToolCallCardSpec.shadow(t).resolve(dark), shape)
      .background(fill, shape)
      .size(ToolCallCardSpec.metrics(t.shape).copy),
    contentAlignment = Alignment.Center,
  ) {
    Image(rememberVectorPainter(CopyIcon), null, Modifier.size(16.dp).swapLayer(1f - p), colorFilter = ColorFilter.tint(ink))
    Image(rememberVectorPainter(CopiedIcon), null, Modifier.size(16.dp).swapLayer(p), colorFilter = ColorFilter.tint(ink))
  }
}

/** The error: the message on a faint red panel, and Retry */
@Composable
private fun ErrorPanel(message: String, onRetry: (() -> Unit)?) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val radius = t.shape.radiusSm + 3.dp
  val red = ToolCallCardSpec.red(t).resolve(dark)
  val redLine = ToolCallCardSpec.redLine(t).resolve(dark)
  Row(
    Modifier
      .fillMaxWidth()
      .background(ToolCallCardSpec.redBg(t).resolve(dark), RoundedCornerShape(radius))
      .drawBehind {
        val w = 0.5.dp.toPx()
        drawRoundRect(redLine, Offset(w / 2, w / 2), Size(size.width - w, size.height - w), CornerRadius(radius.toPx() - w / 2), style = Stroke(w))
      }
      .heightIn(min = 44.dp)
      .padding(start = 12.dp, end = 8.dp, top = 8.dp, bottom = 8.dp),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    ErrorMark(Modifier.align(Alignment.Top).padding(top = 6.dp).size(16.dp))
    BasicText(
      message,
      Modifier.weight(1f).heightIn(max = 200.dp).verticalScroll(rememberScrollState()),
      style = SBText.Footnote.style(t, red).copy(textDirection = TextDirection.Content),
    )
    if (onRetry != null) RetryButton(onRetry)
  }
}

/** Retry: white with the card's hairline; its arrow turns back a little while pressed */
@Composable
private fun RetryButton(onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radiusSm + 1.dp
  val shape = RoundedCornerShape(radius)
  val turn by animateFloatAsState(if (pressed) -60f else 0f, tween(200, easing = ToolCallCardSpec.Ease), label = "turn")
  val surface = t.colors.surface.resolve(dark)
  Row(
    Modifier
      .clickable(source, indication = null, role = Role.Button, onClick = onClick)
      .then(if (focused) Modifier.focusRing(ToolCallCardSpec.focus(t).resolve(dark), radius) else Modifier)
      .sbShadow(ToolCallCardSpec.shadow(t).resolve(dark), shape)
      .background(if (pressed) ToolCallCardSpec.washBig(t).resolve(dark).compositeOverColor(surface) else surface, shape)
      .heightIn(min = 28.dp)
      .padding(start = 6.dp, end = 10.dp),
    horizontalArrangement = Arrangement.spacedBy(6.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Image(rememberVectorPainter(RetryIcon), null, Modifier.size(16.dp).graphicsLayer { rotationZ = turn }, colorFilter = ColorFilter.tint(ToolCallCardSpec.icon(t).resolve(dark)))
    BasicText("Retry", style = SBText.Footnote.style(t, ToolCallCardSpec.strong(t).resolve(dark), FontWeight.Medium), maxLines = 1, softWrap = false)
  }
}

/** Running: a blue quarter arc turning on a faint ring, 800ms a turn (still without motion) */
@Composable
private fun RunSpinner() {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val turn = if (motion) {
    rememberInfiniteTransition(label = "spin").animateFloat(0f, 360f, infiniteRepeatable(tween(800, easing = LinearEasing)), label = "turn").value
  } else 0f
  val line = ToolCallCardSpec.line(t).resolve(dark)
  val accent = ToolCallCardSpec.accent(t).resolve(dark)
  Canvas(Modifier.size(14.dp).graphicsLayer { rotationZ = turn }) {
    val s = size.width / 16f
    val w = 1.6f * s
    drawCircle(line, 6f * s, style = Stroke(w))
    drawArc(accent, -90f, 90f, false, Offset(2f * s, 2f * s), Size(12f * s, 12f * s), style = Stroke(w, cap = StrokeCap.Round))
  }
}

/** Done: a solid blue dot that pops in, and its white check draws itself */
@Composable
private fun DoneMark() {
  val t = StylebaseTheme.current
  val motion = LocalStylebaseMotion.current
  val pop = remember { Animatable(if (motion) 0f else 1f) }
  val draw = remember { Animatable(if (motion) 0f else 1f) }
  LaunchedEffect(Unit) {
    if (motion) {
      kotlinx.coroutines.coroutineScope {
        launch { pop.animateTo(1f, tween(460, easing = CubicBezierEasing(0.34f, 1.56f, 0.64f, 1f))) }
        launch { draw.animateTo(1f, tween(360, 160, ToolCallCardSpec.Ease)) }
      }
    }
  }
  val accent = ToolCallCardSpec.accent(t).resolve(t.isDark)
  Canvas(
    Modifier.size(14.dp).graphicsLayer {
      alpha = pop.value.coerceIn(0f, 1f)
      val s = 0.6f + 0.4f * pop.value
      scaleX = s
      scaleY = s
    },
  ) {
    val s = size.width / 16f
    drawCircle(accent, 7f * s)
    val path = Path().apply {
      moveTo(5.1f * s, 8.2f * s)
      lineTo(7.1f * s, 10.1f * s)
      lineTo(10.9f * s, 6f * s)
    }
    val part = Path()
    PathMeasure().apply { setPath(path, false) }.let { it.getSegment(0f, it.length * draw.value, part, true) }
    drawPath(part, Color.White, style = Stroke(1.5f * s, cap = StrokeCap.Round, join = StrokeJoin.Round))
  }
}

/** A red dot with a white "!" */
@Composable
private fun ErrorMark(modifier: Modifier) {
  val t = StylebaseTheme.current
  val red = ToolCallCardSpec.red(t).resolve(t.isDark)
  Canvas(modifier) {
    val s = size.width / 16f
    drawCircle(red, 7f * s)
    val stroke = 1.6f * s
    drawLine(Color.White, Offset(8f * s, 4.9f * s), Offset(8f * s, 8.4f * s), stroke, StrokeCap.Round)
    drawLine(Color.White, Offset(8f * s, 10.9f * s), Offset(8f * s, 11f * s), stroke, StrokeCap.Round)
  }
}

/** A status that has just changed fades in from 3 below and unblurs over 360ms, the web's ui-tclc-in */
@Composable
private fun Modifier.statusIn(motion: Boolean): Modifier {
  val p = remember { Animatable(if (motion) 0f else 1f) }
  LaunchedEffect(Unit) { p.animateTo(1f, tween(360, easing = ToolCallCardSpec.Ease)) }
  return graphicsLayer {
    alpha = p.value
    translationY = (1f - p.value) * 3.dp.toPx()
    val blur = 2.dp.toPx() * (1f - p.value)
    renderEffect = if (blur > 0.01f) BlurEffect(blur, blur) else null
  }
}

/** One of two icons on top of each other: shrinks to 0.6 and blurs away as [p] goes to 0 */
private fun Modifier.swapLayer(p: Float): Modifier = graphicsLayer {
  alpha = p
  val s = 0.6f + 0.4f * p
  scaleX = s
  scaleY = s
  val blur = 2.dp.toPx() * (1f - p)
  renderEffect = if (blur > 0.01f) BlurEffect(blur, blur) else null
}

/** The keyboard focus ring inside a full-width row, the web's outline-offset: -2px */
private fun Modifier.insideFocus(color: Color): Modifier = drawWithContent {
  drawContent()
  val w = 2.dp.toPx()
  drawRect(color, Offset(w / 2, w / 2), Size(size.width - w, size.height - w), style = Stroke(w))
}

private fun Color.compositeOverColor(under: Color): Color = compositeOver(under)

/** 0.4s, 12.3s, 2m 05s, 3h 12m, 2d 4h – the live timer always shows tenths below a minute */
internal fun formatMs(ms: Long, live: Boolean): String {
  if (!live && ms < 1000) return "${max(1L, ms)}ms"
  if (ms < 60_000) return "${ms / 1000}.${(ms / 100) % 10}s"
  val s = ms / 1000
  if (s < 3600) return "${s / 60}m ${(s % 60).toString().padStart(2, '0')}s"
  val h = s / 3600
  if (h < 24) return "${h}h ${((s / 60) % 60).toString().padStart(2, '0')}m"
  return "${h / 24}d ${h % 24}h"
}

/**
 * [text] as JSON.stringify(JSON.parse(text), null, 2) would print it, when it is an object or an array that parses;
 * null otherwise. Numbers keep the digits they were written with.
 */
internal fun prettyJson(text: String): String? {
  val s = text.trim()
  if (!s.startsWith("{") && !s.startsWith("[")) return null
  var i = 0
  val out = StringBuilder()
  fun ws() { while (i < s.length && s[i].isWhitespace()) i++ }
  fun expect(c: Char) { ws(); require(i < s.length && s[i] == c); i++ }
  fun string() {
    require(s[i] == '"')
    val from = i++
    while (s[i] != '"') { if (s[i] == '\\') i++; i++ }
    i++
    out.append(s, from, i)
  }
  fun value(indent: String) {
    ws()
    when (s[i]) {
      '{', '[' -> {
        val close = if (s[i] == '{') '}' else ']'
        val obj = s[i] == '{'
        out.append(s[i]); i++
        ws()
        if (s[i] == close) { i++; out.append(close); return }
        out.append('\n')
        while (true) {
          out.append(indent).append("  ")
          if (obj) { ws(); string(); expect(':'); out.append(": ") }
          value("$indent  ")
          ws()
          if (s[i] == ',') { i++; out.append(",\n") } else { expect(close); out.append('\n').append(indent).append(close); return }
        }
      }
      '"' -> string()
      else -> {
        val from = i
        while (i < s.length && (s[i].isLetterOrDigit() || s[i] in "+-.")) i++
        val word = s.substring(from, i)
        require(word == "true" || word == "false" || word == "null" || Regex("-?\\d+(\\.\\d+)?([eE][+-]?\\d+)?").matches(word))
        out.append(word)
      }
    }
  }
  return try {
    value("")
    ws()
    if (i == s.length) out.toString() else null
  } catch (_: Exception) {
    null
  }
}

/** Strings (keys when followed by a colon), literals and numbers in their colors – everything else stays punctuation */
private fun highlight(text: String, t: StylebaseTheme, dark: Boolean): AnnotatedString = buildAnnotatedString {
  val token = Regex("(\"(?:[^\"\\\\]|\\\\.)*\")(\\s*:)?|\\b(?:true|false|null)\\b|-?\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?")
  var last = 0
  for (m in token.findAll(text)) {
    append(text, last, m.range.first)
    val str = m.groups[1]
    val colon = m.groups[2]
    if (str != null && colon != null) {
      withStyle(SpanStyle(color = ToolCallCardSpec.key(t).resolve(dark))) { append(str.value) }
      append(colon.value)
    } else {
      val color = when {
        str != null -> ToolCallCardSpec.str(t)
        m.value[0] in "tfn" -> ToolCallCardSpec.lit(t)
        else -> ToolCallCardSpec.num(t)
      }.resolve(dark)
      withStyle(SpanStyle(color = color)) { append(m.value) }
    }
    last = m.range.last + 1
  }
  append(text, last, text.length)
}

private val WrenchIcon = svgIcon("Wrench", 16f, listOf("M10.2 2.4a3.5 3.5 0 0 0-4.3 4.6L2.6 10.3a1.4 1.4 0 0 0 2 2L7.9 9a3.5 3.5 0 0 0 4.6-4.3l-2 2-1.6-.4-.4-1.6 1.7-2.3Z"), width = 1.4f)
private val ChevronIcon = svgIcon("Chevron", 12f, listOf("M3.5 5.25 6 7.75l2.5-2.5"), width = 1.2f)
private val CopyIcon = androidx.compose.ui.graphics.vector.ImageVector.Builder("Copy", 16.dp, 16.dp, 16f, 16f).apply {
  addPath(androidx.compose.ui.graphics.vector.addPathNodes("M7.5 5.5h4.5a2 2 0 0 1 2 2v4.5a2 2 0 0 1-2 2H7.5a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2z"), fill = androidx.compose.ui.graphics.SolidColor(Color.Black))
  addPath(
    androidx.compose.ui.graphics.vector.addPathNodes("M10.5 3.75v-.25A1.5 1.5 0 0 0 9 2H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5h.25"),
    stroke = androidx.compose.ui.graphics.SolidColor(Color.Black), strokeLineWidth = 1.4f, strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round,
  )
}.build()
private val CopiedIcon = svgIcon("Copied", 16f, listOf("M3.5 8.4 6.6 11.3 12.5 4.9"), width = 1.7f)
private val RetryIcon = svgIcon("Retry", 16f, listOf("M2.75 8a5.25 5.25 0 1 0 1.6-3.77", "M2.5 2.5v2.75h2.75"), width = 1.5f)
