package dev.stylebase

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp

/**
 * A square button that is only an icon: a quiet ghost, a white tool with a hairline shadow, or a dark chip.
 * [contentDescription] is its TalkBack name. Given [pressed], it is a toggle (TalkBack reads on or off) that stays
 * pressed while true; [onClick] is called on each tap. It keeps the web's 28 or 24dp square; Compose extends the
 * touch area to 48dp around it.
 */
@Composable
fun IconButton(
  onClick: () -> Unit,
  icon: ImageVector,
  contentDescription: String,
  modifier: Modifier = Modifier,
  variant: IconButtonSpec.Variant = IconButtonSpec.Variant.Ghost,
  size: IconButtonSpec.Size = IconButtonSpec.Size.Md,
  pressed: Boolean? = null,
  enabled: Boolean = true,
  interactionSource: MutableInteractionSource? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = IconButtonSpec.metrics(size, t.shape)
  val shape = RoundedCornerShape(m.radius)
  val source = interactionSource ?: remember { MutableInteractionSource() }
  val down by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  // On touch there is no hover, so a press shows the web's hover look
  val active = down && enabled
  val on = pressed == true

  val fill = when (variant) {
    IconButtonSpec.Variant.Ghost -> if (on) IconButtonSpec.pressed(t).resolve(dark) else if (active) IconButtonSpec.wash(t).resolve(dark) else Color.Transparent
    IconButtonSpec.Variant.Secondary -> (if (on) IconButtonSpec.pressed(t) else IconButtonSpec.surface(t)).resolve(dark)
    IconButtonSpec.Variant.Primary -> (if (active) IconButtonSpec.solidHover(t) else IconButtonSpec.solid(t)).resolve(dark)
  }
  val ink = when (variant) {
    IconButtonSpec.Variant.Primary -> IconButtonSpec.onSolid(t)
    else -> if (on || active) IconButtonSpec.ink(t) else IconButtonSpec.icon(t)
  }.resolve(dark)
  // Pressed secondary sinks into a gray fill with only the hairline left
  val shadow = if (variant == IconButtonSpec.Variant.Secondary && !on) {
    (if (active) IconButtonSpec.shadowHover(t) else IconButtonSpec.shadow(t)).resolve(dark)
  } else emptyList()

  val fillColor by animateColorAsState(fill, tween(SBMotion.Fast), label = "fill")
  val inkColor by animateColorAsState(ink, tween(SBMotion.Fast), label = "ink")
  val scale by animateFloatAsState(if (active) 0.94f else 1f, tween(160, easing = IconButtonSpec.Ease), label = "scale")
  val alpha by animateFloatAsState(if (enabled) 1f else 0.4f, tween(SBMotion.Fast), label = "alpha")

  Box(
    modifier
      .then(
        if (pressed != null) Modifier.toggleable(pressed, source, indication = null, enabled = enabled, role = Role.Button) { onClick() }
        else Modifier.clickable(source, indication = null, enabled = enabled, role = Role.Button, onClick = onClick),
      )
      .semantics { this.contentDescription = contentDescription }
      .graphicsLayer {
        scaleX = scale
        scaleY = scale
        this.alpha = alpha
      }
      .then(if (focused) Modifier.focusRing(IconButtonSpec.focus(t).resolve(dark), m.radius) else Modifier)
      .sbShadow(shadow, shape)
      .then(if (variant == IconButtonSpec.Variant.Secondary && on) Modifier.border(0.5.dp, IconButtonSpec.line(t).resolve(dark), shape) else Modifier)
      .clip(shape)
      .background(fillColor)
      .size(m.side),
    contentAlignment = Alignment.Center,
  ) {
    Image(rememberVectorPainter(icon), contentDescription = null, Modifier.size(m.icon), colorFilter = ColorFilter.tint(inkColor))
  }
}
