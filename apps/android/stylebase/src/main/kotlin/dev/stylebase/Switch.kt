package dev.stylebase

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.selection.toggleable
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp

/**
 * An on/off switch in the Stylebase look, with a [label] and a quiet [description], the switch at the start or the
 * end of the row. The whole row toggles and is one TalkBack node (role switch, label and description merged).
 * The thumb stretches toward where it is going while pressed. Pass `null` for [onCheckedChange] to show it read-only.
 */
@Composable
fun Switch(
  checked: Boolean,
  onCheckedChange: ((Boolean) -> Unit)?,
  modifier: Modifier = Modifier,
  label: String? = null,
  description: String? = null,
  placement: SwitchSpec.Placement = SwitchSpec.Placement.Start,
  size: SwitchSpec.Size = SwitchSpec.Size.Md,
  enabled: Boolean = true,
  interactionSource: MutableInteractionSource? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = SwitchSpec.metrics(size, t.shape)
  val source = interactionSource ?: remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val active = pressed && enabled && onCheckedChange != null

  val w = m.trackWidth
  val h = m.trackHeight
  val ease = SwitchSpec.Ease
  val thumbX by animateDpAsState(
    when {
      checked && active -> w - h - 3.dp
      checked -> w - h + 2.dp
      else -> 2.dp
    },
    tween(SBMotion.Slow, easing = ease),
    label = "thumbX",
  )
  val thumbWidth by animateDpAsState(if (active) h + 1.dp else h - 4.dp, tween(160, easing = ease), label = "thumbWidth")
  val track by animateColorAsState((if (checked) SwitchSpec.on(t) else SwitchSpec.off(t)).resolve(dark), tween(SBMotion.Base), label = "track")
  // Dark mode: the checked thumb turns near-black on the light track, with no shadow (hand-coded, not in the spec)
  val darkChecked = dark && checked
  val thumb by animateColorAsState(
    if (darkChecked) rgba(22, 22, 24, 1f) else SwitchSpec.thumb(t).resolve(dark),
    tween(SBMotion.Base),
    label = "thumb",
  )
  val thumbShadow = if (darkChecked) emptyList() else SwitchSpec.thumbShadow(t).resolve(dark)

  // The switch sits on the first line of the label, centered on it
  val firstLine = with(LocalDensity.current) { m.text.lineHeight.toDp() }
  val control = @Composable {
    Box(Modifier.heightIn(min = maxOf(h, firstLine)), contentAlignment = Alignment.Center) {
      Box(
        Modifier
          .then(if (focused) Modifier.focusRing(SwitchSpec.focus(t).resolve(dark), h / 2) else Modifier)
          .size(w, h)
          .background(track, CircleShape),
      ) {
        Box(
          Modifier
            .offset(x = thumbX, y = 2.dp)
            .size(thumbWidth, h - 4.dp)
            .sbShadow(thumbShadow, CircleShape)
            .background(thumb, CircleShape),
        )
      }
    }
  }

  val ink = SwitchSpec.ink(t).resolve(dark)
  val subtle = SwitchSpec.subtle(t).resolve(dark)
  val text = @Composable { mod: Modifier ->
    if (label != null || description != null) {
      Column(mod) {
        if (label != null) BasicText(label, style = m.text.style(t, ink))
        if (description != null) BasicText(description, style = SBText.Caption.style(t, subtle))
      }
    }
  }

  Row(
    modifier
      .then(
        if (onCheckedChange != null) {
          Modifier.toggleable(checked, source, indication = null, enabled = enabled, role = Role.Switch, onValueChange = onCheckedChange)
        } else {
          Modifier.toggleable(checked, enabled = false, role = Role.Switch, onValueChange = {})
        },
      )
      .graphicsLayer { alpha = if (enabled) 1f else 0.5f },
    verticalAlignment = Alignment.Top,
  ) {
    if (placement == SwitchSpec.Placement.Start) {
      control()
      if (label != null || description != null) {
        Spacer(Modifier.width(10.dp))
        text(Modifier.weight(1f))
      }
    } else {
      text(Modifier.weight(1f))
      Spacer(Modifier.width(16.dp))
      control()
    }
  }
}
