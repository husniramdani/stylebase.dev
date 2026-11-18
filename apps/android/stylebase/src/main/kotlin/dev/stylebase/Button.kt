package dev.stylebase

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.BlurEffect
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

/**
 * A button in the Stylebase look: a dark chip, a white button with a hairline edge, a quiet ghost or a light red fill.
 *
 * Give it a [label], an [icon], or both. An icon-only button needs a [contentDescription] for TalkBack.
 * While [loading] a spinner replaces the icon, the label dims under a moving light band, and taps do nothing.
 * The width glides when the label or icon change. The touch area is at least 48dp; the button keeps its own size.
 */
@Composable
fun Button(
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
  label: String? = null,
  variant: ButtonSpec.Variant = ButtonSpec.Variant.Primary,
  size: ButtonSpec.Size = ButtonSpec.Size.Md,
  icon: ImageVector? = null,
  contentDescription: String? = null,
  loading: Boolean = false,
  enabled: Boolean = true,
  interactionSource: MutableInteractionSource? = null,
) {
  val hasLabel = !label.isNullOrEmpty()
  require(hasLabel || contentDescription != null) { "A Button without a label needs a contentDescription" }
  val iconOnly = !hasLabel && icon != null

  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = ButtonSpec.metrics(size, t.shape)
  val shape = RoundedCornerShape(m.radius)
  val source = interactionSource ?: remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val active = pressed && enabled && !loading

  // On touch there is no hover, so a press shows the web's hover colors
  val fill = when (variant) {
    ButtonSpec.Variant.Primary -> if (active) ButtonSpec.solidHover(t) else ButtonSpec.solid(t)
    ButtonSpec.Variant.Secondary -> ButtonSpec.surface(t)
    ButtonSpec.Variant.Ghost -> if (active) ButtonSpec.wash(t) else SBColor(Color.Transparent, Color.Transparent)
    ButtonSpec.Variant.Destructive -> if (active) ButtonSpec.dangerBgHover(t) else ButtonSpec.dangerBg(t)
  }.resolve(dark)
  val ink = when (variant) {
    ButtonSpec.Variant.Primary -> ButtonSpec.onSolid(t)
    ButtonSpec.Variant.Secondary -> ButtonSpec.title(t)
    ButtonSpec.Variant.Ghost -> if (active) ButtonSpec.ink(t) else ButtonSpec.muted(t)
    ButtonSpec.Variant.Destructive -> ButtonSpec.danger(t)
  }.resolve(dark)
  val iconInk = when (variant) {
    ButtonSpec.Variant.Secondary -> ButtonSpec.icon(t).resolve(dark)
    ButtonSpec.Variant.Ghost -> if (active) ink else ButtonSpec.icon(t).resolve(dark)
    else -> ink
  }
  val shadow = when (variant) {
    ButtonSpec.Variant.Secondary -> (if (active) ButtonSpec.shadowHover(t) else ButtonSpec.shadow(t)).resolve(dark)
    else -> emptyList()
  }
  val shine = (if (variant == ButtonSpec.Variant.Primary) ButtonSpec.shineOnSolid(t) else ButtonSpec.shine(t)).resolve(dark)

  val color = tween<Color>(SBMotion.Fast)
  val fillColor by animateColorAsState(fill, color, label = "fill")
  val inkColor by animateColorAsState(ink, color, label = "ink")
  val iconColor by animateColorAsState(iconInk, color, label = "icon")
  val scale by animateFloatAsState(if (active) 0.97f else 1f, tween(160, easing = ButtonSpec.Ease), label = "scale")
  val alpha by animateFloatAsState(if (enabled) 1f else 0.4f, tween(SBMotion.Fast), label = "alpha")

  val padding = when {
    iconOnly -> PaddingValues(0.dp)
    icon != null -> PaddingValues(start = m.paddingX - 2.dp, end = m.paddingX, top = 6.dp, bottom = 6.dp)
    else -> PaddingValues(horizontal = m.paddingX, vertical = 6.dp)
  }

  Row(
    modifier
      .semantics(mergeDescendants = true) {
        if (iconOnly || !hasLabel) this.contentDescription = contentDescription!!
        if (loading) {
          stateDescription = "Loading"
          role = Role.Button
        }
      }
      .then(
        if (loading) Modifier
        else Modifier.clickable(source, indication = null, enabled = enabled, role = Role.Button, onClick = onClick),
      )
      .graphicsLayer {
        scaleX = scale
        scaleY = scale
        this.alpha = alpha
      }
      .then(if (focused) Modifier.focusRing(ButtonSpec.focus(t).resolve(dark), m.radius) else Modifier)
      .sbShadow(shadow, shape)
      .clip(shape)
      .background(fillColor)
      .animateContentSize(tween(SBMotion.Morph, easing = SBMotion.EaseMorph))
      .heightIn(min = m.height)
      .widthIn(min = if (iconOnly) m.height else 0.dp)
      .padding(padding),
    horizontalArrangement = Arrangement.spacedBy(m.gap, Alignment.CenterHorizontally),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    if (icon != null) {
      Box(Modifier.enterOnChange(if (loading) "spinner" else icon, 520, label = false).size(m.icon), contentAlignment = Alignment.Center) {
        if (loading) LoadingSpinner(iconColor)
        else Image(rememberVectorPainter(icon), contentDescription = null, colorFilter = ColorFilter.tint(iconColor))
      }
    }
    if (hasLabel) {
      val style = m.text.style(t, weight = FontWeight.Medium)
      BasicText(
        label!!,
        style = style,
        color = { if (loading) inkColor.opacity(0.5f) else inkColor },
        modifier = Modifier.enterOnChange(label, 480, label = true).then(if (loading) Modifier.sweep(shine) else Modifier),
      )
    }
  }
}

/**
 * A part whose content changed blurs in, as the web remounts it under a new key: the label rises 25% and the icon grows from 0.7.
 * The first composition shows it at rest, and with motion off it swaps at once.
 */
@Composable
private fun Modifier.enterOnChange(key: Any?, duration: Int, label: Boolean): Modifier {
  val motion = LocalStylebaseMotion.current
  val seen = remember { mutableStateOf(key) }
  val p = remember(key) { Animatable(if (key == seen.value || !motion) 1f else 0f) }
  LaunchedEffect(p) {
    seen.value = key
    p.animateTo(1f, tween(duration, easing = SBMotion.EaseMorph))
  }
  return graphicsLayer {
    val k = p.value
    alpha = k
    if (label) translationY = size.height * 0.25f * (1f - k)
    else {
      scaleX = 0.7f + 0.3f * k
      scaleY = scaleX
    }
    val blur = (if (label) 3.dp else 2.dp).toPx() * (1f - k)
    renderEffect = if (blur > 0.01f) BlurEffect(blur, blur) else null
  }
}

/** Shown in place of the left icon while loading: a faint ring and a quarter arc going round */
@Composable
private fun LoadingSpinner(color: Color) {
  val turn by rememberInfiniteTransition(label = "spin")
    .animateFloat(0f, 360f, infiniteRepeatable(tween(900, easing = LinearEasing)), label = "turn")
  Canvas(Modifier.fillMaxSize()) {
    val stroke = size.minDimension * 2f / 24f
    val r = size.minDimension * 8.5f / 24f
    drawCircle(color.opacity(0.2f), r, style = Stroke(stroke))
    rotate(turn) {
      drawArc(
        color,
        startAngle = -90f,
        sweepAngle = 90f,
        useCenter = false,
        topLeft = Offset(center.x - r, center.y - r),
        size = androidx.compose.ui.geometry.Size(r * 2, r * 2),
        style = Stroke(stroke, cap = StrokeCap.Round),
      )
    }
  }
}

/** A light band that sweeps across the glyphs, left to right, like the web's background-clip: text shimmer */
@Composable
private fun Modifier.sweep(shine: Color): Modifier {
  val p by rememberInfiniteTransition(label = "sweep")
    .animateFloat(0f, 1f, infiniteRepeatable(tween(ButtonSpec.Load * 16 / 10, easing = LinearEasing), RepeatMode.Restart), label = "p")
  return graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }
    .drawWithContent {
      drawContent()
      // The CSS gradient is 3× the label wide with the band at 38–62 %; its center travels from -½ to 1½ widths
      val w = size.width
      val center = -0.5f * w + p * 2f * w
      val half = 0.36f * w
      drawRect(
        Brush.horizontalGradient(listOf(Color.Transparent, shine, Color.Transparent), startX = center - half, endX = center + half),
        blendMode = BlendMode.SrcAtop,
      )
    }
}
