package dev.stylebase

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.text.font.FontWeight

/**
 * A highlight band runs through the letters of [label], like an AI "Thinking…" state. For placeholder blocks, use
 * [Skeleton]. TalkBack reads the label once; with [active] false or animations off it is plain gray text.
 */
@Composable
fun ShimmerText(
  label: String,
  modifier: Modifier = Modifier,
  style: SBText = SBText.Body,
  weight: FontWeight = FontWeight.Normal,
  durationMillis: Int = 2000,
  active: Boolean = true,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val base = ShimmerLoaderSpec.text(t).resolve(dark)
  val textStyle = style.style(t, base, weight)
  if (!active || !LocalStylebaseMotion.current) {
    BasicText(label, modifier, style = textStyle)
    return
  }
  val glow = ShimmerLoaderSpec.textGlow(t).resolve(dark)
  var width by remember { mutableFloatStateOf(0f) }
  val p by rememberInfiniteTransition(label = "shimmer")
    .animateFloat(0f, 1f, infiniteRepeatable(tween(durationMillis, easing = LinearEasing)), label = "band")
  // The web's gradient is three times the label's width and slides from its end to its start
  val start = -2 * width * (1 - p)
  BasicText(
    label,
    modifier.onSizeChanged { width = it.width.toFloat() },
    style = textStyle.copy(
      brush = Brush.horizontalGradient(
        0f to base, 0.4f to base, 0.5f to glow, 0.6f to base, 1f to base,
        startX = start,
        endX = start + 3 * width,
      ),
    ),
  )
}
