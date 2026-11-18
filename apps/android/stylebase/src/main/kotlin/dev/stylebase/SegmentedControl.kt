package dev.stylebase

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.absoluteOffset
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.AbsoluteAlignment
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.layout
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.unit.offset
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextMotion
import androidx.compose.ui.unit.dp
import java.text.NumberFormat

/** One option of a [SegmentedControl]: a [count] is a small gray number after the label, a [badge] a small tinted tag */
data class SegmentOption<T>(val value: T, val label: String, val count: Int? = null, val badge: String? = null, val disabled: Boolean = false)

/**
 * Switch between two to six options: [SegmentedControlSpec.Variant.Buttons] (separate quiet chips, the active one
 * filled light gray), Tray (a light-gray track with a white raised pill) or Underline (text tabs with a sliding line).
 * The indicator slides to the picked option. TalkBack reads it as a group of radio buttons named [label]; if it
 * doesn't fit, it scrolls sideways.
 */
@Composable
fun <T> SegmentedControl(
  label: String,
  selected: T,
  onSelect: (T) -> Unit,
  options: List<SegmentOption<T>>,
  modifier: Modifier = Modifier,
  variant: SegmentedControlSpec.Variant = SegmentedControlSpec.Variant.Buttons,
  size: SegmentedControlSpec.Size = SegmentedControlSpec.Size.Md,
  fullWidth: Boolean = false,
  enabled: Boolean = true,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = SegmentedControlSpec.metrics(size, t.shape)
  val haptics = LocalHapticFeedback.current
  val tray = variant == SegmentedControlSpec.Variant.Tray
  val underline = variant == SegmentedControlSpec.Variant.Underline
  // Tray options sit inside the track's padding, which on touch is 44 tall at every size
  val height = if (tray) 44.dp - m.pad * 2 else m.height
  val gap = when (variant) {
    SegmentedControlSpec.Variant.Tray -> 0.dp
    SegmentedControlSpec.Variant.Underline -> if (fullWidth) 0.dp else 20.dp
    SegmentedControlSpec.Variant.Buttons -> m.gap
  }
  val px = if (underline) (if (fullWidth) 10.dp else 2.dp) else m.paddingX
  val optionShape = RoundedCornerShape(m.optionRadius)
  val line = SegmentedControlSpec.line(t).resolve(dark)

  // Where each option's content sits, so the indicator can slide there
  var track by remember { mutableStateOf<LayoutCoordinates?>(null) }
  val contents = remember { mutableStateMapOf<Int, LayoutCoordinates>() }
  val active = options.indexOfFirst { it.value == selected }

  Box(
    modifier
      .alpha(if (enabled) 1f else 0.5f)
      .then(
        when (variant) {
          SegmentedControlSpec.Variant.Tray -> Modifier.background(SegmentedControlSpec.track(t).resolve(dark), RoundedCornerShape(m.radius)).padding(m.pad)
          SegmentedControlSpec.Variant.Underline -> Modifier.drawBehind {
            val w = 0.5.dp.toPx()
            drawLine(line, Offset(0f, this.size.height - w / 2), Offset(this.size.width, this.size.height - w / 2), w)
          }
          SegmentedControlSpec.Variant.Buttons -> Modifier
        },
      ),
  ) {
    Box(
      Modifier
        // The scroll area reaches past the control on both sides, without taking room, so it doesn't clip the
        // focus rings – as the web reaches past its box for them
        .bleed(Bleed)
        .then(if (fullWidth) Modifier.fillMaxWidth() else Modifier.horizontalScroll(rememberScrollState()))
        .padding(horizontal = Bleed)
        .onPlaced { track = it },
    ) {
      // The indicator, behind the options
      val box = track
      val target = contents[active]
      if (box != null && target != null && box.isAttached && target.isAttached) {
        val bounds = box.localBoundingBoxOf(target)
        // The line sits under the text only; the pill covers the whole option
        val left = if (underline) bounds.left else bounds.left - with(LocalDensity.current) { px.toPx() }
        val width = if (underline) bounds.width else bounds.width + with(LocalDensity.current) { (px * 2).toPx() }
        val x by animateFloatAsState(left, tween(200, easing = SegmentedControlSpec.Ease), label = "x")
        val w by animateFloatAsState(width, tween(200, easing = SegmentedControlSpec.Ease), label = "w")
        val density = LocalDensity.current
        Box(
          Modifier
            .align(if (underline) AbsoluteAlignment.BottomLeft else AbsoluteAlignment.TopLeft)
            .absoluteOffset { androidx.compose.ui.unit.IntOffset(kotlin.math.round(x).toInt(), 0) }
            .width(with(density) { w.toDp() })
            .then(
              when (variant) {
                SegmentedControlSpec.Variant.Buttons -> Modifier.height(height).background(SegmentedControlSpec.fill(t).resolve(dark), optionShape)
                SegmentedControlSpec.Variant.Tray -> Modifier.height(height)
                  .sbShadow(SegmentedControlSpec.cardShadow(t).resolve(dark), optionShape)
                  .background(SegmentedControlSpec.card(t).resolve(dark), optionShape)
                SegmentedControlSpec.Variant.Underline -> Modifier.height(1.5.dp)
                  .background(SegmentedControlSpec.ink(t).resolve(dark), RoundedCornerShape(topStart = 1.5.dp, topEnd = 1.5.dp))
              },
            ),
        )
      }
      Row(
        Modifier
          .then(if (fullWidth) Modifier.fillMaxWidth() else Modifier)
          .selectableGroup()
          .semantics { contentDescription = label },
        horizontalArrangement = Arrangement.spacedBy(gap),
      ) {
        options.forEachIndexed { i, option ->
          val on = i == active
          val source = remember { MutableInteractionSource() }
          val focused by source.collectIsFocusedAsState()
          val ink by animateColorAsState(
            (if (on) SegmentedControlSpec.ink(t) else SegmentedControlSpec.text(t)).resolve(dark),
            tween(90),
            label = "ink",
          )
          Box(
            Modifier
              .then(if (fullWidth) Modifier.weight(1f) else Modifier)
              .alpha(if (option.disabled) 0.4f else 1f)
              .then(if (focused) Modifier.focusRing(SegmentedControlSpec.focus(t).resolve(dark), m.optionRadius) else Modifier)
              .then(if (variant == SegmentedControlSpec.Variant.Buttons) Modifier.border(0.5.dp, line, optionShape) else Modifier)
              .selectable(on, source, indication = null, enabled = enabled && !option.disabled, role = Role.RadioButton) {
                if (!on) {
                  haptics.performHapticFeedback(HapticFeedbackType.SegmentTick)
                  onSelect(option.value)
                }
              }
              .heightIn(min = height)
              .padding(horizontal = px),
            contentAlignment = Alignment.Center,
          ) {
            Row(
              Modifier.onPlaced { contents[i] = it },
              horizontalArrangement = Arrangement.spacedBy(if (size == SegmentedControlSpec.Size.Sm) 5.dp else 6.dp),
              verticalAlignment = Alignment.CenterVertically,
            ) {
              BasicText(option.label, style = linear(m.text.style(t, ink, FontWeight.Medium)), maxLines = 1, softWrap = false)
              option.count?.let { count -> Count(count, on, size) }
              option.badge?.let { badge -> Tag(badge, size) }
            }
          }
        }
      }
    }
  }
}

private val Bleed = 12.dp

/** Lays the content out [x] wider on each side than the room it takes */
private fun Modifier.bleed(x: androidx.compose.ui.unit.Dp) = layout { measurable, constraints ->
  val px = x.roundToPx()
  val placeable = measurable.measure(constraints.offset(horizontal = px * 2))
  layout(placeable.width - px * 2, placeable.height) { placeable.place(-px, 0) }
}

/** Unhinted, fractional glyph advances as browsers use, so a label is as wide as on the web */
private fun linear(style: TextStyle) = style.copy(textMotion = TextMotion.Animated)

@Composable
private fun Count(count: Int, active: Boolean, size: SegmentedControlSpec.Size) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val sm = size == SegmentedControlSpec.Size.Sm
  val shape = RoundedCornerShape(if (sm) t.shape.radiusSm - 1.dp else t.shape.radiusSm)
  val ink = (if (active) SegmentedControlSpec.ink(t) else SegmentedControlSpec.text(t)).resolve(dark)
  Box(
    Modifier
      .then(if (active) Modifier.border(0.5.dp, SegmentedControlSpec.line(t).resolve(dark), shape) else Modifier)
      .background((if (active) SegmentedControlSpec.card(t) else SegmentedControlSpec.fill(t)).resolve(dark), shape)
      .heightIn(min = if (sm) 14.dp else 16.dp)
      .widthIn(min = if (sm) 14.dp else 16.dp)
      .padding(horizontal = if (sm) 3.dp else 4.dp),
    contentAlignment = Alignment.Center,
  ) {
    BasicText(
      NumberFormat.getIntegerInstance().format(count),
      style = linear(SBText.Caption2.style(t, ink, FontWeight.Medium).copy(fontFeatureSettings = "tnum")),
      maxLines = 1,
      softWrap = false,
    )
  }
}

@Composable
private fun Tag(text: String, size: SegmentedControlSpec.Size) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val sm = size == SegmentedControlSpec.Size.Sm
  Box(
    Modifier
      .background(SegmentedControlSpec.accentSoft(t).resolve(dark), RoundedCornerShape(t.shape.radiusSm))
      .heightIn(min = if (sm) 16.dp else 18.dp)
      .padding(horizontal = if (sm) 5.dp else 6.dp),
    contentAlignment = Alignment.Center,
  ) {
    BasicText(text, style = linear(SBText.Caption2.style(t, SegmentedControlSpec.accent(t).resolve(dark), FontWeight.Medium)), maxLines = 1, softWrap = false)
  }
}
