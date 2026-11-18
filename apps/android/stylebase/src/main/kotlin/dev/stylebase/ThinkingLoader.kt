package dev.stylebase

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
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
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathMeasure
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import kotlin.math.roundToInt
import kotlinx.coroutines.delay

/** The phases a [ThinkingLoader] walks through when none are given */
val ThinkingPhases: List<String> = listOf("Thinking", "Searching the web", "Reading sources", "Writing response")

/** 75 s reads "1m 15s", a long run "2h 05m" or "3d 4h" */
fun thinkingTook(s: Int): String {
  if (s < 60) return "${s}s"
  val m = s / 60
  if (m < 60) return "${m}m ${s % 60}s"
  val h = m / 60
  return if (h < 24) "${h}h ${(m % 60).toString().padStart(2, '0')}m" else "${h / 24}d ${h % 24}h"
}

/**
 * A small "the model is working" chip: a thin eight-ray spinner in the accent blue and a gray label with a light band
 * sweeping over it. The label walks through [phases] every [interval] ms (or shows [phase], e.g. from your stream
 * events; [loop] starts over after the last): the old one rolls up and out, the new one rolls in, and the chip glides
 * to its new width. When [done], the spinner turns into a drawn check and the label settles on [doneLabel], which gets
 * the seconds since the loader started. A [ThinkingLoaderSpec.Variant.Pill] is a white capsule; plain is just the
 * spinner and the label, e.g. inside a chat bubble. TalkBack reads the label politely whenever it changes.
 */
@Composable
fun ThinkingLoader(
  modifier: Modifier = Modifier,
  phases: List<String> = ThinkingPhases,
  interval: Long = 2200,
  phase: Int? = null,
  loop: Boolean = false,
  done: Boolean = false,
  doneLabel: (seconds: Int) -> String = { "Thought for ${thinkingTook(it)}" },
  size: ThinkingLoaderSpec.Size = ThinkingLoaderSpec.Size.Md,
  variant: ThinkingLoaderSpec.Variant = ThinkingLoaderSpec.Variant.Pill,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = ThinkingLoaderSpec.metrics(size, t.shape)
  val motion = LocalStylebaseMotion.current
  val sm = size == ThinkingLoaderSpec.Size.Sm
  val pill = variant == ThinkingLoaderSpec.Variant.Pill
  // An empty list still says something; an interval under 200 ms never spins the timer every frame
  val list = phases.ifEmpty { ThinkingPhases.take(1) }
  val every = if (interval > 0) maxOf(interval, 200L) else 2200L

  var step by remember { mutableIntStateOf(0) }
  var started by remember { mutableLongStateOf(System.nanoTime()) }
  var seconds by remember { mutableStateOf<Int?>(null) }
  // Read the clock when done turns on – and restart it when work starts again
  if (done && seconds == null) seconds = maxOf(1, ((System.nanoTime() - started) / 1e9).roundToInt())
  if (!done && seconds != null) {
    seconds = null
    started = System.nanoTime()
    step = 0
  }
  // Advance through the phases on a timer – unless the phase is controlled
  LaunchedEffect(done, phase, list.size, every, loop) {
    if (done || phase != null || list.size < 2) return@LaunchedEffect
    while (true) {
      delay(every)
      step = if (step + 1 < list.size) step + 1 else if (loop) 0 else step
    }
  }
  val index = (phase ?: step).coerceIn(0, list.size - 1)
  val label = if (done) doneLabel(seconds ?: 1) else list[index]

  // The label on screen and the one rolling out
  var shown by remember { mutableStateOf(0 to label) }
  var leaving by remember { mutableStateOf<Pair<Int, String>?>(null) }
  if (label != shown.second) {
    leaving = if (motion) shown else null
    shown = shown.first + 1 to label
  }

  // Sm: gap 5, padding 0 8 0 6, radius - 1 · md: gap 6, padding 0 10 0 8, radius + 1
  val shape = RoundedCornerShape(if (sm) t.shape.radius - 1.dp else t.shape.radius + 1.dp)
  val text = ThinkingLoaderSpec.text(t).resolve(dark)
  val ink by animateColorAsState(if (done) ThinkingLoaderSpec.ink(t).resolve(dark) else text, if (motion) tween(240) else snap(), label = "ink")
  val style = m.text.style(t, weight = FontWeight.Medium).copy(letterSpacing = (-0.003).em)
  val lineHeight = with(LocalDensity.current) { m.text.lineHeight.toDp() }
  // The label's width as the web reads it: scrollWidth, its width rounded to a whole dp
  val measurer = rememberTextMeasurer()
  val natural = remember(shown.second, style, measurer) { measurer.measure(shown.second, style, softWrap = false, maxLines = 1).getLineRight(0) }

  Row(
    modifier
      .clearAndSetSemantics {
        contentDescription = label
        liveRegion = LiveRegionMode.Polite
      }
      .then(
        if (pill) {
          Modifier
            .sbShadow(ThinkingLoaderSpec.shadow(t).resolve(dark), shape)
            .background(ThinkingLoaderSpec.bg(t).resolve(dark), shape)
            .heightIn(min = m.height)
            .padding(if (sm) PaddingValues(start = 6.dp, end = 8.dp) else PaddingValues(start = 8.dp, end = 10.dp))
        } else Modifier,
      ),
    horizontalArrangement = Arrangement.spacedBy(if (sm) 5.dp else 6.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Mark(done, Modifier.size(m.icon))
    // The text box glides to the width of the incoming label (+1, as the web adds for rounding); labels roll through it
    Layout(
      content = {
        key(shown.first) {
          Label(shown.second, style.copy(color = ink), lineHeight, roll = if (shown.first > 0) 1 else 0, shine = !done)
        }
        leaving?.let { (k, s) ->
          key(k) { Label(s, style.copy(color = text), lineHeight, roll = -1, shine = false) { leaving = null } }
        }
      },
      modifier = Modifier
        .then(if (motion) Modifier.animateContentSize(tween(460, easing = ThinkingLoaderSpec.Ease)) else Modifier)
        .clipToBounds(),
    ) { measurables, constraints ->
      val width = minOf((natural / density).roundToInt().dp.roundToPx() + 1.dp.roundToPx(), constraints.maxWidth)
      val current = measurables[0].measure(constraints.copy(minWidth = 0, maxWidth = width))
      val out = measurables.getOrNull(1)?.measure(Constraints())
      layout(width, current.height) {
        out?.place(0, 0)
        current.place(0, 0)
      }
    }
  }
}

/** One label: rolls in from below ([roll] 1), or up and out (-1) and then calls [gone] */
@Composable
private fun Label(
  text: String,
  style: androidx.compose.ui.text.TextStyle,
  lineHeight: androidx.compose.ui.unit.Dp,
  roll: Int,
  shine: Boolean,
  gone: () -> Unit = {},
) {
  val t = StylebaseTheme.current
  val motion = LocalStylebaseMotion.current
  val p = remember { Animatable(if (roll == 0 || !motion) 1f else 0f) }
  LaunchedEffect(Unit) {
    if (p.value < 1f) p.animateTo(1f, tween(if (roll < 0) 320 else 460, easing = ThinkingLoaderSpec.Ease))
    if (roll < 0) gone()
  }
  BasicText(
    text,
    Modifier
      .heightIn(min = lineHeight)
      .graphicsLayer {
        // In: from 70 % below, faded · out: to 70 % above
        val shift = if (roll < 0) -p.value else 1f - p.value
        translationY = shift * 0.7f * size.height
        alpha = if (roll < 0) 1f - p.value else p.value
      }
      .then(if (shine && motion) Modifier.band(ThinkingLoaderSpec.shine(t).resolve(t.isDark)) else Modifier),
    style = style,
    maxLines = 1,
    softWrap = false,
    overflow = TextOverflow.Ellipsis,
  )
}

/** A light band sweeping through the glyphs left to right, the web's background-clip: text shine (1.6 s, linear) */
@Composable
private fun Modifier.band(shine: Color): Modifier {
  val p by rememberInfiniteTransition(label = "band")
    .animateFloat(0f, 1f, infiniteRepeatable(tween(1600, easing = LinearEasing)), label = "p")
  return graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }
    .drawWithContent {
      drawContent()
      // The gradient is 3× the label wide with the band at 38–62 %; its center travels from -½ to 1½ widths
      val w = size.width
      val center = -0.5f * w + p * 2f * w
      val half = 0.36f * w
      drawRect(
        Brush.horizontalGradient(listOf(Color.Transparent, shine, Color.Transparent), startX = center - half, endX = center + half),
        blendMode = BlendMode.SrcAtop,
      )
    }
}

/** Eight rays that fade one after another, turning into a check that draws itself when [done] */
@Composable
private fun Mark(done: Boolean, modifier: Modifier) {
  val t = StylebaseTheme.current
  val accent = ThinkingLoaderSpec.accent(t).resolve(t.isDark)
  val motion = LocalStylebaseMotion.current
  val ease = ThinkingLoaderSpec.Ease
  val clock = if (motion && !done) {
    val c by rememberInfiniteTransition(label = "rays")
      .animateFloat(0f, 800f, infiniteRepeatable(tween(800, easing = LinearEasing)), label = "clock")
    c
  } else null
  val spinnerAlpha by animateFloatAsState(if (done) 0f else 1f, if (motion) tween(240) else snap(), label = "spinnerAlpha")
  val swap by animateFloatAsState(if (done) 1f else 0f, if (motion) tween(420, easing = ease) else snap(), label = "swap")
  val draw by animateFloatAsState(if (done) 1f else 0f, if (!motion) snap() else if (done) tween(360, 120, ease) else snap(), label = "draw")
  Canvas(modifier) {
    val s = size.width / 16f
    if (spinnerAlpha > 0f) {
      // Spinner: shrinks to 0.6 and turns back 45° as it goes
      scale(1f - 0.4f * swap) {
        rotate(-45f * swap) {
          for (i in 0 until 8) {
            // Each ray starts at full and fades to 0.2 over 800 ms, 100 ms after the one before; at rest all are 0.6
            val a = if (clock == null) 0.6f else 1f - 0.8f * (((clock + (8 - i) * 100f) % 800f) / 800f)
            rotate(i * 45f, Offset(8 * s, 8 * s)) {
              drawLine(accent.opacity(a * spinnerAlpha), Offset(8 * s, 1.75f * s), Offset(8 * s, 4.75f * s), 1.1f * s, StrokeCap.Round)
            }
          }
        }
      }
    }
    if (swap > 0f) {
      scale(0.6f + 0.4f * swap) {
        val path = Path().apply {
          moveTo(3.5f * s, 8.4f * s)
          lineTo(6.6f * s, 11.3f * s)
          lineTo(12.5f * s, 4.9f * s)
        }
        val part = Path()
        PathMeasure().apply { setPath(path, false) }.let { it.getSegment(0f, it.length * draw, part, true) }
        drawPath(part, accent.opacity(1f - spinnerAlpha), style = Stroke(1.2f * s, cap = StrokeCap.Round, join = StrokeJoin.Round))
      }
    }
  }
}
