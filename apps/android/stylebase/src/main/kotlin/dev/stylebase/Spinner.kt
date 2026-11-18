package dev.stylebase

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * A small arc turning on a faint ring, for something that works right now. With a [label] TalkBack reads it as an
 * ongoing progress; without one it stays silent next to text that already says what happens. One turn takes
 * SpinnerSpec.Speed, scaled by the system animation speed.
 */
@Composable
fun Spinner(
  modifier: Modifier = Modifier,
  size: Dp = 14.dp,
  color: Color = StylebaseTheme.current.colors.main.current,
  label: String? = null,
) {
  val turn by rememberInfiniteTransition(label = "spinner")
    .animateFloat(0f, 360f, infiniteRepeatable(tween(SpinnerSpec.Speed, easing = LinearEasing)), label = "turn")
  Canvas(
    modifier
      .then(
        if (label != null) {
          Modifier.semantics {
            contentDescription = label
            progressBarRangeInfo = ProgressBarRangeInfo.Indeterminate
            liveRegion = LiveRegionMode.Polite
          }
        } else Modifier.clearAndSetSemantics {},
      )
      .size(size),
  ) {
    // The web's 16 × 16 drawing: a ring of radius 6 and a quarter arc from the top, 1.8 wide
    val unit = this.size.minDimension / 16f
    val r = 6 * unit
    val stroke = 1.8f * unit
    drawCircle(color.opacity(0.18f), r, style = Stroke(stroke))
    rotate(turn) {
      drawArc(
        color,
        startAngle = -90f,
        sweepAngle = 90f,
        useCenter = false,
        topLeft = Offset(center.x - r, center.y - r),
        size = Size(r * 2, r * 2),
        style = Stroke(stroke, cap = StrokeCap.Round),
      )
    }
  }
}
