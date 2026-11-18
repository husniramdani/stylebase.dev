package dev.stylebase

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.keyframes
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathMeasure
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import java.text.NumberFormat
import java.util.Locale

/** One row of a [ProgressTracker] */
@Immutable
data class ProgressStep(
  val id: String,
  val label: String,
  val done: Boolean = false,
  /** A small icon on the right, e.g. the app the step belongs to */
  val icon: ImageVector? = null,
)

/**
 * A checklist with a progress bar: a [title], a quiet "2/4" count, a thin blue bar that fills with a light band
 * sweeping over it, and the [steps] as rows that tick off with a tap – the ring fills blue and pops, the check draws
 * itself and the label fades as a line strikes through it. Steps start as their `done` says and are then ticked by
 * the user; [onChange] gets every step with its new state. [autoPlay] ticks the open steps one after another every
 * [interval] ms and starts over, until someone touches it. TalkBack reads the bar as "2 of 4 done" and each step as
 * a checkbox.
 */
@Composable
fun ProgressTracker(
  steps: List<ProgressStep>,
  modifier: Modifier = Modifier,
  title: String = "Getting started",
  autoPlay: Boolean = false,
  interval: Long = 2200,
  onChange: ((List<ProgressStep>) -> Unit)? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = ProgressTrackerSpec.metrics(t.shape)
  val motion = LocalStylebaseMotion.current
  val shape = RoundedCornerShape(t.shape.radiusLg)

  var done by remember { mutableStateOf(steps.filter { it.done }.map { it.id }.toSet()) }
  // Steps added later bring their own done state
  val seen = remember { mutableSetOf<String>().apply { addAll(steps.map { it.id }) } }
  val fresh = steps.filter { it.id !in seen }
  if (fresh.isNotEmpty()) {
    seen += fresh.map { it.id }
    done = done + fresh.filter { it.done }.map { it.id }
  }
  var playing by remember { mutableStateOf(autoPlay) }

  val total = steps.size
  val count = steps.count { it.id in done }
  val progress = if (total > 0) count.toFloat() / total else 0f

  fun toggle(id: String) {
    val next = if (id in done) done - id else done + id
    done = next
    onChange?.invoke(steps.map { it.copy(done = it.id in next) })
  }

  // Auto play: tick the next open step; when all are done, start over
  LaunchedEffect(playing, done) {
    if (!playing) return@LaunchedEffect
    val open = steps.firstOrNull { it.id !in done }
    delay(if (open != null) interval else interval * 2)
    if (open != null) toggle(open.id) else done = steps.filter { it.done }.map { it.id }.toSet()
  }

  // On mount the card settles in
  val enter = remember { Animatable(if (motion) 0f else 1f) }
  LaunchedEffect(Unit) { enter.animateTo(1f, tween(520, easing = ProgressTrackerSpec.Ease)) }

  val ink = ProgressTrackerSpec.ink(t).resolve(dark)
  val muted = ProgressTrackerSpec.muted(t).resolve(dark)
  Column(
    modifier
      .widthIn(max = 340.dp)
      .fillMaxWidth()
      .graphicsLayer {
        alpha = enter.value
        translationY = (1f - enter.value) * 8.dp.toPx()
      }
      // Stops as soon as someone interacts
      .pointerInput(Unit) {
        awaitEachGesture {
          awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
          playing = false
        }
      }
      .sbShadow(ProgressTrackerSpec.shadow(t).resolve(dark), shape)
      .background(ProgressTrackerSpec.card(t).resolve(dark), shape)
      .padding(start = 6.dp, end = 6.dp, top = 14.dp, bottom = 6.dp),
  ) {
    // The title and a quiet counter, on one baseline
    Row(Modifier.fillMaxWidth().padding(horizontal = 10.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
      BasicText(
        title,
        Modifier.weight(1f).alignByBaseline().semantics { heading() },
        style = SBText.Subheadline.style(t, ProgressTrackerSpec.strong(t).resolve(dark), FontWeight.Medium).copy(lineHeight = 24.sp),
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
      Row(Modifier.alignByBaseline().clearAndSetSemantics {}) {
        val style = SBText.Caption.style(t, muted).copy(fontFeatureSettings = "tnum")
        // The number rolls in from below whenever it changes
        key(count) {
          val roll = remember { Animatable(if (motion) 0f else 1f) }
          LaunchedEffect(Unit) { roll.animateTo(1f, tween(560, easing = ProgressTrackerSpec.Ease)) }
          BasicText(
            num(count),
            Modifier.graphicsLayer {
              alpha = roll.value
              translationY = (1f - roll.value) * 0.6f * size.height
            },
            style = style.copy(color = ink),
          )
        }
        BasicText("/${num(total)}", style = style)
      }
    }
    Bar(progress, count, total, title)
    steps.forEachIndexed { i, step ->
      key(step.id) {
        Step(step, step.id in done, i) { toggle(step.id) }
      }
    }
  }
}

/** A thin blue bar on a gray track; a light band sweeps across each time it grows */
@Composable
private fun Bar(progress: Float, count: Int, total: Int, title: String) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val fill by animateFloatAsState(progress, if (motion) tween(1100, easing = ProgressTrackerSpec.Ease) else snap(), label = "fill")
  val shine = remember { Animatable(1f) }
  LaunchedEffect(count) {
    if (!motion || count == 0) return@LaunchedEffect
    shine.snapTo(0f)
    // ease-out
    shine.animateTo(1f, tween(1400, easing = CubicBezierEasing(0f, 0f, 0.58f, 1f)))
  }
  val accent = ProgressTrackerSpec.accent(t).resolve(dark)
  val band = ProgressTrackerSpec.shine(t).resolve(dark)
  val barShape = RoundedCornerShape(2.dp)
  val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
  Box(
    Modifier
      .padding(start = 10.dp, end = 10.dp, top = 10.dp, bottom = 8.dp)
      .fillMaxWidth()
      .height(4.dp)
      .semantics {
        contentDescription = title
        progressBarRangeInfo = ProgressBarRangeInfo(count.toFloat(), 0f..total.toFloat().coerceAtLeast(1f))
        stateDescription = "${num(count)} of ${num(total)} done"
      }
      .clip(barShape)
      .background(ProgressTrackerSpec.track(t).resolve(dark)),
  ) {
    Box(
      Modifier
        .matchParentSize()
        // Grows from the start edge, so it mirrors right to left
        .graphicsLayer {
          scaleX = fill
          transformOrigin = TransformOrigin(if (rtl) 1f else 0f, 0.5f)
        }
        .clip(barShape)
        .background(accent)
        .drawWithContent {
          drawContent()
          val p = shine.value
          if (p >= 1f) return@drawWithContent
          // The CSS gradient is 2.2× the bar with the band at 30–70 %; its center travels from 1.34 to -0.34 widths
          val w = size.width
          val center = 1.34f * w - p * 1.68f * w
          val half = 0.44f * w
          drawRect(
            Brush.horizontalGradient(listOf(Color.Transparent, band.opacity(1f - p), Color.Transparent), startX = center - half, endX = center + half),
          )
        },
    )
  }
}

@Composable
private fun Step(step: ProgressStep, checked: Boolean, index: Int, onToggle: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = ProgressTrackerSpec.metrics(t.shape)
  val motion = LocalStylebaseMotion.current
  val ease = ProgressTrackerSpec.Ease
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val rowShape = RoundedCornerShape(t.shape.radiusSm + 1.dp)

  // The rows fade up one after another; the stagger stops after twelve
  val enter = remember { Animatable(if (motion) 0f else 1f) }
  LaunchedEffect(Unit) {
    if (enter.value < 1f) {
      delay(180L + minOf(index, 12) * 90L)
      enter.animateTo(1f, tween(640, easing = ease))
    }
  }

  val accent = ProgressTrackerSpec.accent(t).resolve(dark)
  val ringFill by animateColorAsState(if (checked) accent else accent.copy(alpha = 0f), tween(220, easing = ease), label = "ring")
  val ring by animateColorAsState(if (checked) Color.Transparent else ProgressTrackerSpec.ring(t).resolve(dark), tween(220, easing = ease), label = "edge")
  val tick by animateFloatAsState(if (checked) 1f else 0f, if (checked) tween(420, 160, ease) else tween(120, easing = CubicBezierEasing(0.42f, 0f, 1f, 1f)), label = "tick")
  val strike by animateFloatAsState(if (checked) 1f else 0f, if (checked) tween(620, 220, ease) else tween(380, easing = ease), label = "strike")
  val ink by animateColorAsState((if (checked) ProgressTrackerSpec.muted(t) else ProgressTrackerSpec.ink(t)).resolve(dark), tween(300), label = "ink")
  val iconAlpha by animateFloatAsState(if (checked) 0.45f else 1f, tween(300), label = "iconAlpha")
  val wash by animateColorAsState(if (pressed) ProgressTrackerSpec.hover(t).resolve(dark) else Color.Transparent, tween(90), label = "wash")
  // Pop when it fills
  val pop = remember { Animatable(1f) }
  var last by remember { mutableStateOf(checked) }
  LaunchedEffect(checked) {
    if (checked && !last && motion) {
      pop.animateTo(1f, keyframes {
        durationMillis = 560
        0.9f at 0 using ease
        1.08f at 336 using ease
      })
    }
    last = checked
  }
  val faint = ProgressTrackerSpec.faint(t).resolve(dark)
  val onAccent = ProgressTrackerSpec.onAccent(t).resolve(dark)

  Row(
    Modifier
      .graphicsLayer {
        alpha = enter.value
        translationY = (1f - enter.value) * 8.dp.toPx()
      }
      .toggleable(checked, source, indication = null, role = Role.Checkbox, onValueChange = { onToggle() })
      .fillMaxWidth()
      .then(if (focused) Modifier.insideRing(ProgressTrackerSpec.focus(t).resolve(dark), t.shape.radiusSm + 1.dp) else Modifier)
      .background(wash, rowShape)
      .padding(horizontal = 10.dp, vertical = m.stepPadding),
    horizontalArrangement = Arrangement.spacedBy(10.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    // A hairline ring that fills blue, then the tick draws itself
    Canvas(
      Modifier
        .size(16.dp)
        .graphicsLayer {
          scaleX = pop.value
          scaleY = pop.value
        },
    ) {
      drawCircle(ringFill)
      val w = 1.dp.toPx()
      drawCircle(ring, radius = size.minDimension / 2 - w / 2, style = Stroke(w))
      if (tick > 0f) {
        // The 12 × 12 tick on its 24 grid, in the middle of the 16 circle
        val s = 12.dp.toPx() / 24f
        val o = 2.dp.toPx()
        val path = Path().apply {
          moveTo(o + 6.5f * s, o + 12.5f * s)
          lineTo(o + 10f * s, o + 16f * s)
          lineTo(o + 17.5f * s, o + 8f * s)
        }
        val part = Path()
        PathMeasure().apply { setPath(path, false) }.let { it.getSegment(0f, it.length * tick, part, true) }
        drawPath(part, onAccent, style = Stroke(2.2f * s, cap = StrokeCap.Round, join = StrokeJoin.Round))
      }
    }
    // The label grays out while a thin line strikes through it (at 60 % of the line, across the words only)
    Box(Modifier.weight(1f)) {
      BasicText(
        step.label.ifEmpty { "\u00a0" },
        Modifier.drawBehind {
          if (strike <= 0f) return@drawBehind
          val h = 1.dp.toPx()
          val y = (size.height - h) * 0.6f + h / 2
          val rtl = layoutDirection == androidx.compose.ui.unit.LayoutDirection.Rtl
          val len = size.width * strike
          drawLine(faint, Offset(if (rtl) size.width - len else 0f, y), Offset(if (rtl) size.width else len, y), h)
        },
        style = SBText.Footnote.style(t, ink),
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
    }
    if (step.icon != null) {
      Image(
        rememberVectorPainter(step.icon),
        null,
        Modifier.size(16.dp).alpha(iconAlpha),
        colorFilter = ColorFilter.tint(ProgressTrackerSpec.icon(t).resolve(dark)),
      )
    }
  }
}

/** outline: 2px, offset -2px – the focus ring inside the row */
private fun Modifier.insideRing(color: Color, radius: androidx.compose.ui.unit.Dp): Modifier = drawBehind {
  val w = 2.dp.toPx()
  drawRoundRect(
    color,
    topLeft = Offset(w / 2, w / 2),
    size = androidx.compose.ui.geometry.Size(size.width - w, size.height - w),
    cornerRadius = androidx.compose.ui.geometry.CornerRadius(radius.toPx() - w / 2),
    style = Stroke(w),
  )
}

// 1284 → "1,284"
private val numFormat: NumberFormat = NumberFormat.getNumberInstance(Locale.US)
private fun num(n: Int): String = numFormat.format(n)
