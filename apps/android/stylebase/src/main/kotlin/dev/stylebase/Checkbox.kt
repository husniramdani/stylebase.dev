package dev.stylebase

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.triStateToggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathMeasure
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

/**
 * A checkbox in the Stylebase look: a box that fills and draws its check, a [label] with a quiet [description], an
 * [indeterminate] dash for "some of them", an [error] under the row, and a card [variant] where the whole row is the
 * target. The row is one TalkBack node with role checkbox (checked, not checked or partially checked) and the error.
 * Pass `null` for [onCheckedChange] to show it read-only.
 */
@Composable
fun Checkbox(
  checked: Boolean,
  onCheckedChange: ((Boolean) -> Unit)?,
  modifier: Modifier = Modifier,
  label: String? = null,
  description: String? = null,
  indeterminate: Boolean = false,
  error: String? = null,
  variant: CheckboxSpec.Variant = CheckboxSpec.Variant.Plain,
  enabled: Boolean = true,
  interactionSource: MutableInteractionSource? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = CheckboxSpec.metrics(t.shape)
  val source = interactionSource ?: remember { MutableInteractionSource() }
  val down by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val active = down && enabled && onCheckedChange != null
  val card = variant == CheckboxSpec.Variant.Card
  val filled = checked || indeterminate
  val state = if (indeterminate) ToggleableState.Indeterminate else ToggleableState(checked)

  val ease = CheckboxSpec.Ease
  val boxFill by animateColorAsState((if (filled) CheckboxSpec.fill(t) else CheckboxSpec.surface(t)).resolve(dark), tween(160), label = "box")
  // The inset edge fades with the fill (the web transitions box-shadow over 160ms), so the box never goes edgeless mid-change
  val edge = (if (error != null) CheckboxSpec.danger(t) else CheckboxSpec.edge(t)).resolve(dark)
  val boxEdge by animateColorAsState(if (filled) edge.copy(alpha = 0f) else edge, tween(160), label = "edge")
  val scale by animateFloatAsState(if (active) 0.9f else 1f, tween(160, easing = ease), label = "scale")
  // The check draws itself and the dash grows; both disappear at once
  val tick by animateFloatAsState(if (checked && !indeterminate) 1f else 0f, if (checked && !indeterminate) tween(260, 40, ease) else snap(), label = "tick")
  val dash by animateFloatAsState(if (indeterminate) 1f else 0f, if (indeterminate) tween(200, easing = ease) else snap(), label = "dash")

  val boxShape = RoundedCornerShape(m.boxRadius)
  val firstLine = with(LocalDensity.current) { m.text.lineHeight.toDp() }
  val onFill = CheckboxSpec.onFill(t).resolve(dark)
  val control = @Composable {
    Box(Modifier.heightIn(min = maxOf(m.control, firstLine)), contentAlignment = Alignment.Center) {
      Box(
        Modifier
          .graphicsLayer {
            scaleX = scale
            scaleY = scale
          }
          .then(if (focused) Modifier.focusRing(CheckboxSpec.focus(t).resolve(dark), m.boxRadius) else Modifier)
          .sbShadow(if (filled) emptyList() else listOf(SBShadow(0f, 1f, 1f, 0f, rgba(0, 0, 0, 0.04f))), boxShape)
          .background(boxFill, boxShape)
          .then(if (boxEdge.alpha > 0f) Modifier.border(1.dp, boxEdge, boxShape) else Modifier)
          .size(m.box),
        contentAlignment = Alignment.Center,
      ) {
        Canvas(Modifier.size(m.mark)) {
          val s = size.width / 16f
          val stroke = Stroke(1.8f * s, cap = StrokeCap.Round, join = StrokeJoin.Round)
          drawPart(listOf(Offset(4f, 8.5f), Offset(6.75f, 11.25f), Offset(12f, 5f)).map { it * s }, tick, onFill, stroke)
          drawPart(listOf(Offset(4.5f, 8f), Offset(11.5f, 8f)).map { it * s }, dash, onFill, stroke)
        }
      }
    }
  }

  val cardShape = RoundedCornerShape(8.dp)
  val cardShadow = when {
    active -> CheckboxSpec.cardShadowHover(t)
    checked -> CheckboxSpec.cardShadowOn(t)
    else -> CheckboxSpec.cardShadow(t)
  }.resolve(dark)

  Column(modifier, verticalArrangement = Arrangement.spacedBy(4.dp)) {
    Row(
      Modifier
        .triStateToggleable(
          state,
          source,
          indication = null,
          enabled = enabled && onCheckedChange != null,
          role = Role.Checkbox,
          onClick = { onCheckedChange?.invoke(!checked) },
        )
        .semantics { if (error != null) error(error) }
        .graphicsLayer { alpha = if (enabled) 1f else 0.5f }
        .then(
          if (card) {
            // Checked, the card takes a faint gray fill in place of the surface
            Modifier
              .sbShadow(cardShadow, cardShape, hollow = true)
              .background((if (checked) CheckboxSpec.cardWash(t) else CheckboxSpec.surface(t)).resolve(dark), cardShape)
              .padding(horizontal = 12.dp, vertical = 10.dp)
          } else Modifier,
        ),
      verticalAlignment = Alignment.Top,
    ) {
      control()
      if (label != null || description != null) {
        Spacer(Modifier.width(10.dp))
        Column(Modifier.weight(1f)) {
          val ink = CheckboxSpec.ink(t).resolve(dark)
          if (label != null) BasicText(label, style = m.text.style(t, ink, if (card) FontWeight.Medium else FontWeight.Normal))
          if (description != null) BasicText(description, style = SBText.Caption.style(t, CheckboxSpec.subtle(t).resolve(dark)))
        }
      }
    }
    if (error != null) {
      BasicText(
        error,
        // Read with the checkbox instead
        Modifier.padding(start = if (card) 2.dp else 26.dp).messageIn(Unit).clearAndSetSemantics {},
        style = SBText.Caption.style(t, CheckboxSpec.danger(t).resolve(dark)),
      )
    }
  }
}

/** Strokes the first [fraction] of the polyline through [points] */
private fun DrawScope.drawPart(points: List<Offset>, fraction: Float, color: Color, stroke: Stroke) {
  if (fraction <= 0f) return
  val path = Path().apply {
    moveTo(points[0].x, points[0].y)
    for (p in points.drop(1)) lineTo(p.x, p.y)
  }
  val measure = PathMeasure().apply { setPath(path, false) }
  val part = Path()
  measure.getSegment(0f, measure.length * fraction, part, true)
  drawPath(part, color, style = stroke)
}
