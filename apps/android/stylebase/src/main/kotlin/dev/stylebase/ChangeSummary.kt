package dev.stylebase

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay

/** One row of a [ChangeSummary]: a metric, what happened to it in words, and how that reads */
@Immutable
data class MetricChange(
  val label: String,
  /** What happened, in words, e.g. "Up 6.1% to 18.2K" */
  val change: String,
  val tone: ChangeSummarySpec.Tone = ChangeSummarySpec.Tone.Neutral,
  /** The arrow's direction – up for good and down for bad when not given */
  val direction: ChangeSummarySpec.Direction? = null,
)

/**
 * What moved since last time, one metric per row: a white card with a heading row – an icon, the [title] and a quiet
 * [period] on the right – and under it one row per change, each under a hairline, with a small tinted trend mark
 * (green or red arrow, gray dash). On a phone each metric sits above its change, which wraps up to three lines.
 * The rows fade up one after another when it appears. TalkBack reads the title as a heading and each row as one item.
 */
@Composable
fun ChangeSummary(
  changes: List<MetricChange>,
  modifier: Modifier = Modifier,
  title: String = "What's changed",
  period: String? = null,
  icon: ImageVector? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = ChangeSummarySpec.metrics(t.shape)
  val shape = RoundedCornerShape(t.shape.radiusLg)
  val motion = LocalStylebaseMotion.current
  val line = ChangeSummarySpec.line(t).resolve(dark)
  val ink = ChangeSummarySpec.ink(t).resolve(dark)
  val muted = ChangeSummarySpec.icon(t).resolve(dark)

  BoxWithConstraints(
    modifier
      .widthIn(max = 480.dp)
      .fillMaxWidth()
      .sbShadow(ChangeSummarySpec.shadow(t).resolve(dark), shape)
      .clip(shape)
      .background(ChangeSummarySpec.card(t).resolve(dark)),
  ) {
    // @container (max-width: 400px): a phone-wide card stacks each metric above its change, 14 in from the sides
    val narrow = maxWidth <= 400.dp
    val inset = if (narrow) 14.dp else 16.dp
    Column(Modifier.fillMaxWidth()) {
      // The heading row, 44 tall
      Row(
        Modifier.fillMaxWidth().heightIn(min = 44.dp).padding(horizontal = inset),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Row(Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
          Box(Modifier.size(16.dp).clearAndSetSemantics {}, contentAlignment = Alignment.Center) {
            if (icon != null) Image(rememberVectorPainter(icon), null, Modifier.size(16.dp), colorFilter = ColorFilter.tint(muted))
            else ChangesIcon(muted)
          }
          BasicText(
            title,
            Modifier.semantics { heading() },
            style = SBText.Footnote.style(t, ChangeSummarySpec.strong(t).resolve(dark), FontWeight.Medium),
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
          )
        }
        if (period != null) {
          // The period shortens before it pushes the title out: at most half the row
          HalfWidth {
            BasicText(period, style = SBText.Caption.style(t, ChangeSummarySpec.muted(t).resolve(dark)), maxLines = 1, overflow = TextOverflow.Ellipsis)
          }
        }
      }
      changes.forEachIndexed { i, c ->
        // The stagger stops after twelve rows, so a long list is all there at once
        val enter = remember { Animatable(if (motion) 0f else 1f) }
        LaunchedEffect(Unit) {
          if (enter.value < 1f) {
            delay(120L + minOf(i, 12) * 70L)
            enter.animateTo(1f, tween(520, easing = ChangeSummarySpec.Ease))
          }
        }
        val row = Modifier
          .fillMaxWidth()
          .graphicsLayer {
            alpha = enter.value
            translationY = (1f - enter.value) * 4.dp.toPx()
          }
          .semantics(mergeDescendants = true) {}
          // border-top: 0.5px – it takes a whole pixel of the layout, as in the browser the web sizes come from
          .drawBehind { drawLine(line, Offset(0f, 0.25.dp.toPx()), Offset(size.width, 0.25.dp.toPx()), 0.5.dp.toPx()) }
          .padding(top = 1.dp)
          .heightIn(min = m.row - 1.dp)
        val labelStyle = SBText.Footnote.style(t, ink, FontWeight.Medium)
        if (narrow) {
          Column(
            row.padding(horizontal = inset, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp, Alignment.CenterVertically),
          ) {
            BasicText(c.label, style = labelStyle)
            Change(c, Alignment.Top)
          }
        } else {
          // grid-template-columns: 0.8fr 1.2fr, the label on one line
          Row(
            row.padding(horizontal = inset),
            horizontalArrangement = Arrangement.spacedBy(16.dp),
            verticalAlignment = Alignment.CenterVertically,
          ) {
            BasicText(c.label, Modifier.weight(0.8f), style = labelStyle, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Box(Modifier.weight(1.2f)) { Change(c, Alignment.CenterVertically) }
          }
        }
      }
    }
  }
}

/** The trend mark and the change in words, which wraps up to three lines */
@Composable
private fun Change(c: MetricChange, align: Alignment.Vertical) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val tone = c.tone
  val down = (c.direction ?: if (tone == ChangeSummarySpec.Tone.Bad) ChangeSummarySpec.Direction.Down else ChangeSummarySpec.Direction.Up) == ChangeSummarySpec.Direction.Down
  val (fill, tint) = when (tone) {
    ChangeSummarySpec.Tone.Good -> ChangeSummarySpec.goodFill(t) to ChangeSummarySpec.good(t)
    ChangeSummarySpec.Tone.Bad -> ChangeSummarySpec.badFill(t) to ChangeSummarySpec.bad(t)
    ChangeSummarySpec.Tone.Neutral -> ChangeSummarySpec.neutralFill(t) to ChangeSummarySpec.icon(t)
  }
  Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = align) {
    // A small tinted square, no strokes; decorative, as the words say it
    Box(
      Modifier.size(20.dp).background(fill.resolve(dark), RoundedCornerShape(5.dp)).clearAndSetSemantics {},
      contentAlignment = Alignment.Center,
    ) {
      TrendMark(tint.resolve(dark), if (tone == ChangeSummarySpec.Tone.Neutral) null else down)
    }
    BasicText(
      c.change,
      style = SBText.Footnote.style(t, ChangeSummarySpec.text(t).resolve(dark)),
      maxLines = 3,
      overflow = TextOverflow.Ellipsis,
    )
  }
}


/** Takes its content's width, up to half of what the row has left */
@Composable
private fun HalfWidth(content: @Composable () -> Unit) {
  Layout(content) { measurables, constraints ->
    val p = measurables.first().measure(constraints.copy(minWidth = 0, maxWidth = constraints.maxWidth / 2))
    layout(p.width, p.height) { p.place(0, 0) }
  }
}

/** Three lines of different lengths, the web's 16 × 16 drawing at 1.1 */
@Composable
private fun ChangesIcon(color: Color) {
  Canvas(Modifier.size(16.dp).clearAndSetSemantics {}) {
    val s = size.width / 16f
    val stroke = 1.1f * s
    for ((a, b) in listOf(2.5f to 6.5f, 9.5f to 10.5f)) drawLine(color, Offset(a * s, 4 * s), Offset(b * s, 4 * s), stroke, StrokeCap.Round)
    drawLine(color, Offset(2.5f * s, 8 * s), Offset(10.5f * s, 8 * s), stroke, StrokeCap.Round)
    drawLine(color, Offset(6.5f * s, 12 * s), Offset(13.5f * s, 12 * s), stroke, StrokeCap.Round)
  }
}

/** An arrow up or down, or a dash for [down] null, on the web's 12 × 12 grid at 1.25 */
@Composable
private fun TrendMark(color: Color, down: Boolean?, side: Dp = 12.dp) {
  Canvas(Modifier.size(side)) {
    val s = size.width / 12f
    val stroke = Stroke(1.25f * s, cap = StrokeCap.Round, join = StrokeJoin.Round)
    fun line(x1: Float, y1: Float, x2: Float, y2: Float) = drawLine(color, Offset(x1 * s, y1 * s), Offset(x2 * s, y2 * s), stroke.width, StrokeCap.Round)
    when (down) {
      null -> line(3f, 6f, 9f, 6f)
      true -> {
        line(6f, 2.5f, 6f, 9.5f)
        val p = androidx.compose.ui.graphics.Path().apply { moveTo(3 * s, 6.5f * s); lineTo(6 * s, 9.5f * s); lineTo(9 * s, 6.5f * s) }
        drawPath(p, color, style = stroke)
      }
      false -> {
        line(6f, 9.5f, 6f, 2.5f)
        val p = androidx.compose.ui.graphics.Path().apply { moveTo(3 * s, 5.5f * s); lineTo(6 * s, 2.5f * s); lineTo(9 * s, 5.5f * s) }
        drawPath(p, color, style = stroke)
      }
    }
  }
}
