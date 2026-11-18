package dev.stylebase

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.isSpecified

/**
 * A gray shape that stands in for text, an avatar or a button while the data loads; a soft sheen sweeps across it.
 * Give it the size of what it replaces: [width] unspecified fills the row, and it is never wider than the row.
 * [radius] null takes the theme's small radius. With [line] it sits in a box one line of that text style tall,
 * centered in it, so a row keeps its height when the words land – at every font scale. Hidden from TalkBack; wrap
 * the skeletons of one area in [Loading].
 */
@Composable
fun Skeleton(
  modifier: Modifier = Modifier,
  width: Dp = Dp.Unspecified,
  height: Dp = 12.dp,
  radius: Dp? = null,
  line: SBText? = null,
) {
  val t = StylebaseTheme.current
  val shape = RoundedCornerShape(radius ?: SkeletonSpec.metrics(t.shape).radius)
  val sheen = SkeletonSpec.sheen(t).resolve(t.isDark)
  val p by rememberInfiniteTransition(label = "sheen")
    .animateFloat(0f, 1f, infiniteRepeatable(tween(SkeletonSpec.Speed, easing = LinearEasing)), label = "p")
  val bar = Modifier
    .then(if (width.isSpecified) Modifier.widthIn(max = width) else Modifier)
    .fillMaxWidth()
    .height(height)
    .clip(shape)
    .background(SkeletonSpec.fill(t).resolve(t.isDark))
    .drawWithContent {
      drawContent()
      // The band crosses in the first 60% of each turn, then rests off the edge
      val q = if (p < 0.6f) SkeletonSpec.Ease.transform(p / 0.6f) else 1f
      val w = size.width
      val x = -w + q * 2 * w
      drawRect(Brush.horizontalGradient(listOf(Color.Transparent, sheen, Color.Transparent), startX = x, endX = x + w))
    }
  if (line != null) {
    val lineHeight = with(LocalDensity.current) { line.lineHeight.toDp() }
    Box(modifier.clearAndSetSemantics {}.fillMaxWidth().heightIn(min = lineHeight), contentAlignment = Alignment.CenterStart) {
      Box(bar)
    }
  } else {
    Box(modifier.clearAndSetSemantics {}.then(bar))
  }
}

/**
 * Wraps the skeletons of one area: TalkBack hears [label] once as an ongoing progress instead of the shapes, and the
 * skeletons fade in a beat late, so a load under 150ms never shows them at all.
 */
@Composable
fun Loading(label: String = "Loading", modifier: Modifier = Modifier, content: @Composable () -> Unit) {
  val alpha = remember { Animatable(0f) }
  LaunchedEffect(Unit) { alpha.animateTo(1f, tween(300, delayMillis = 150)) }
  Box(
    modifier
      .clearAndSetSemantics {
        contentDescription = label
        progressBarRangeInfo = ProgressBarRangeInfo.Indeterminate
        liveRegion = LiveRegionMode.Polite
      }
      .graphicsLayer { this.alpha = alpha.value },
  ) { content() }
}
