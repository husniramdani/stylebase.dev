package dev.stylebase

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import java.text.NumberFormat
import kotlin.math.roundToInt
import kotlinx.coroutines.delay

/**
 * Animated numbers like an odometer: every digit is a small column that rolls to its new value, up when the number
 * grows, down when it shrinks. It counts in from zero when it first appears. [format] decides currency signs,
 * separators and percent signs, which stay put while only the digits move; NaN or ∞ shows a dash. TalkBack reads the
 * whole number, politely, when it changes.
 */
@Composable
fun NumberTicker(
  value: Double,
  modifier: Modifier = Modifier,
  format: NumberFormat = NumberFormat.getNumberInstance(),
  style: SBText = SBText.Body,
  weight: FontWeight = FontWeight.Normal,
  color: Color = StylebaseTheme.current.colors.main.current,
  durationMillis: Int = 900,
  delayMillis: Int = 0,
  countIn: Boolean = true,
) {
  val t = StylebaseTheme.current
  val motion = LocalStylebaseMotion.current
  val text = if (value.isFinite()) format.format(value) else "–"
  // Digits keyed from the right, so the ones column keeps its place when the number grows
  val parts = remember(text) {
    var d = 0
    text.reversed().map { c -> if (c in '0'..'9') (d++ to c) else (null to c) }.reversed()
  }
  val positions = remember {
    mutableStateMapOf<Int, Float>().apply {
      parts.forEach { (key, c) -> if (key != null) put(key, if (countIn && motion) 0f else (c - '0').toFloat()) }
    }
  }
  val previous = remember { arrayOfNulls<Double>(1) }
  LaunchedEffect(text) {
    val first = previous[0] == null
    val up = previous[0]?.let { value >= it } ?: true
    previous[0] = value
    val from = parts.mapNotNull { (key, _) -> key?.let { it to (positions[it] ?: 0f) } }.toMap()
    val to = parts.mapNotNull { (key, c) ->
      key?.let {
        val f = from.getValue(it)
        val digit = (c - '0').toFloat()
        it to (f + if (up) mod10(digit - f) else -mod10(f - digit))
      }
    }.toMap()
    positions.keys.retainAll(to.keys)
    if (!motion) {
      positions.putAll(to)
      return@LaunchedEffect
    }
    if (first && delayMillis > 0) delay(delayMillis.toLong())
    val p = Animatable(0f)
    // easeOutQuart, as the web's 1 - (1 - t)^4
    p.animateTo(1f, tween(durationMillis, easing = CubicBezierEasing(0.25f, 1f, 0.5f, 1f))) {
      to.forEach { (k, v) -> val f = from.getValue(k); positions[k] = f + (v - f) * this.value }
    }
  }

  // Columns that show up after the first composition (9,999 → 10,000) slide down into place as they fade in (450ms)
  val shown = remember { mutableSetOf<Int>() }
  val mounted = remember { booleanArrayOf(false) }
  SideEffect {
    mounted[0] = true
    shown.clear()
    parts.forEach { (key, _) -> if (key != null) shown += key }
  }

  val textStyle = style.style(t, color, weight).copy(fontFeatureSettings = "tnum")
  val cell = with(LocalDensity.current) { style.lineHeight.toDp() }
  Row(modifier.clearAndSetSemantics { contentDescription = text; liveRegion = LiveRegionMode.Polite }) {
    parts.forEach { (key, c) ->
      if (key == null) BasicText(c.toString(), style = textStyle)
      else androidx.compose.runtime.key(key) {
        val position = positions[key] ?: (c - '0').toFloat()
        val enter = remember { Animatable(if (motion && mounted[0] && key !in shown) 0f else 1f) }
        LaunchedEffect(enter) { enter.animateTo(1f, tween(450, easing = CubicBezierEasing(0.22f, 1f, 0.36f, 1f))) }
        Box(
          Modifier
            .height(cell)
            .graphicsLayer {
              alpha = enter.value
              translationY = -0.35f * size.height * (1f - enter.value)
            }
            .clipToBounds()
            // Soft top and bottom edges while digits pass through
            .graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }
            .drawWithContent {
              drawContent()
              drawRect(
                Brush.verticalGradient(0f to Color.Transparent, 0.14f to Color.Black, 0.86f to Color.Black, 1f to Color.Transparent),
                blendMode = BlendMode.DstIn,
              )
            },
        ) {
          BasicText("0", Modifier.alpha(0f), style = textStyle)
          // 0–9 and a trailing 0, so 9 → 0 rolls on without a jump
          Column(
            Modifier
              .wrapContentHeight(Alignment.Top, unbounded = true)
              .offset { IntOffset(0, (-mod10(position) * cell.toPx()).roundToInt()) },
          ) {
            repeat(11) { BasicText("${it % 10}", style = textStyle) }
          }
        }
      }
    }
  }
}

private fun mod10(n: Float) = ((n % 10f) + 10f) % 10f
