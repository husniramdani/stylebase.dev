package dev.stylebase

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextMotion
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * A small status label: a soft tint with matching text, a leading [dot] in the tone's color (pulsing softly when
 * [live]) or an [icon]. Its text grows with the font size setting; TalkBack reads it as one piece of text.
 */
@Composable
fun Badge(
  label: String,
  modifier: Modifier = Modifier,
  tone: BadgeSpec.Tone = BadgeSpec.Tone.Neutral,
  size: BadgeSpec.Size = BadgeSpec.Size.Sm,
  dot: Boolean = false,
  live: Boolean = false,
  icon: ImageVector? = null,
) = BadgeBox(label, modifier, tone, size, dot || live, live, if (dot || live) null else icon, isCount = false)

/** A round count: the number in the reader's own digits, or max+ above [max] */
@Composable
fun Badge(
  count: Int,
  modifier: Modifier = Modifier,
  max: Int = 99,
  tone: BadgeSpec.Tone = BadgeSpec.Tone.Neutral,
  size: BadgeSpec.Size = BadgeSpec.Size.Sm,
) {
  val n = maxOf(0, count)
  val top = maxOf(0, max)
  val format = java.text.NumberFormat.getIntegerInstance()
  BadgeBox(if (n > top) "${format.format(top)}+" else format.format(n), modifier, tone, size, dot = false, live = false, icon = null, isCount = true)
}

@Composable
private fun BadgeBox(
  text: String,
  modifier: Modifier,
  tone: BadgeSpec.Tone,
  size: BadgeSpec.Size,
  dot: Boolean,
  live: Boolean,
  icon: ImageVector?,
  isCount: Boolean,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = BadgeSpec.metrics(size, t.shape)
  val (bg, fg) = when (tone) {
    BadgeSpec.Tone.Neutral -> BadgeSpec.neutralBg(t) to BadgeSpec.neutralFg(t)
    BadgeSpec.Tone.Info -> BadgeSpec.infoBg(t) to BadgeSpec.infoFg(t)
    BadgeSpec.Tone.Success -> BadgeSpec.successBg(t) to BadgeSpec.successFg(t)
    BadgeSpec.Tone.Warning -> BadgeSpec.warningBg(t) to BadgeSpec.warningFg(t)
    BadgeSpec.Tone.Danger -> BadgeSpec.dangerBg(t) to BadgeSpec.dangerFg(t)
    BadgeSpec.Tone.Purple -> BadgeSpec.purpleBg(t) to BadgeSpec.purpleFg(t)
  }
  val ink = fg.resolve(dark)
  val lead = dot || icon != null
  // A dot or icon in front sits a little closer to the edge, so it looks as far in as the text on the other side
  val padding = when {
    isCount -> PaddingValues(horizontal = 5.dp)
    lead -> PaddingValues(start = m.leadPadding, end = m.paddingX)
    else -> PaddingValues(horizontal = m.paddingX)
  }

  Row(
    modifier
      .semantics(mergeDescendants = true) {}
      .background(bg.resolve(dark), if (isCount) CircleShape else RoundedCornerShape(m.radius))
      .heightIn(min = m.height)
      .widthIn(min = if (isCount) m.height else 0.dp)
      .padding(padding),
    horizontalArrangement = Arrangement.spacedBy(m.gap, Alignment.CenterHorizontally),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    if (dot) Dot(if (tone == BadgeSpec.Tone.Neutral) BadgeSpec.neutralDot(t).resolve(dark) else ink, live)
    if (icon != null) {
      // The icon grows with the font scale, like the text next to it
      val side = with(LocalDensity.current) { m.icon.value.sp.toDp() }
      Image(rememberVectorPainter(icon), contentDescription = null, Modifier.size(side), colorFilter = ColorFilter.tint(ink))
    }
    BasicText(
      text,
      // Unhinted, fractional glyph advances as browsers use: at 11–12sp, whole-pixel advances add up to 1.5dp per label
      style = m.text.style(t, ink, FontWeight.Medium).copy(fontFeatureSettings = "tnum", textMotion = TextMotion.Animated),
      maxLines = 1,
      softWrap = false,
      overflow = TextOverflow.Ellipsis,
    )
  }
}

/** A 6dp dot; live, a soft halo grows out of it and fades, over and over */
@Composable
private fun Dot(color: Color, live: Boolean) {
  val halo = if (live) {
    val p by rememberInfiniteTransition(label = "live")
      .animateFloat(0f, 1f, infiniteRepeatable(tween(1800, easing = LinearEasing)), label = "halo")
    p
  } else null
  Box(
    Modifier
      .padding(horizontal = 1.dp)
      .size(6.dp)
      .drawBehind {
        if (halo != null && halo < 0.7f) {
          // Grows to 2.6× and fades over the first 70%, then rests
          val q = SBMotion.EaseOut.transform(halo / 0.7f)
          drawCircle(color.opacity(0.5f * (1 - q)), radius = size.minDimension / 2 * (1 + 1.6f * q))
        }
      }
      .background(color, CircleShape),
  )
}
