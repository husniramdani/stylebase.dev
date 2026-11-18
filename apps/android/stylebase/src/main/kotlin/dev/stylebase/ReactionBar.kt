package dev.stylebase

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.keyframes
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import java.math.BigDecimal
import java.math.RoundingMode
import java.text.NumberFormat
import java.util.Locale
import kotlin.math.roundToLong

/** The actions of a [ReactionBar] */
enum class Reaction(internal val verb: String, internal val noun: String) {
  Like("Like", "likes"),
  Comment("Comment", "comments"),
  Repost("Repost", "reposts"),
  Share("Share", "shares"),
}

/** An action's count and whether it is yours */
@Immutable
data class ReactionState(val count: Int, val active: Boolean = false)

/**
 * Like, comment, repost and share as a row of quiet chips that wrap. Tapping one marks it as yours with a light blue
 * tint and bumps its count; the icon pops and each changed digit rolls in while the chip glides to its new width.
 * [reactions] are the starting counts, as on the web; [onReact] gets each action's new state. Counts of 10,000 and
 * more read short ("13K"). Each chip is a toggle that TalkBack reads as "Like, 128 likes", on or off.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ReactionBar(
  reactions: Map<Reaction, ReactionState>,
  modifier: Modifier = Modifier,
  actions: List<Reaction> = Reaction.entries,
  onReact: ((Reaction, ReactionState) -> Unit)? = null,
) {
  val shown = actions.distinct()
  // Counts are whole and never negative
  val state = remember {
    mutableStateMapOf<Reaction, ReactionState>().apply {
      Reaction.entries.forEach { k -> put(k, ReactionState(reactions[k]?.count?.coerceAtLeast(0) ?: 0, reactions[k]?.active == true)) }
    }
  }
  if (shown.isEmpty()) return
  val gap = ReactionBarSpec.metrics(StylebaseTheme.current.shape).gap
  FlowRow(
    // role="group" aria-label="Reactions": the chips are read together
    modifier.semantics { isTraversalGroup = true },
    horizontalArrangement = Arrangement.spacedBy(gap),
    verticalArrangement = Arrangement.spacedBy(gap),
  ) {
    shown.forEach { k ->
      key(k) {
        ReactionChip(k, state.getValue(k)) {
          val cur = state.getValue(k)
          val next = ReactionState((cur.count + if (cur.active) -1 else 1).coerceAtLeast(0), !cur.active)
          state[k] = next
          onReact?.invoke(k, next)
        }
      }
    }
  }
}

@Composable
private fun ReactionChip(kind: Reaction, s: ReactionState, onToggle: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = ReactionBarSpec.metrics(t.shape)
  val motion = LocalStylebaseMotion.current
  // radius-sm + 1
  val shape = RoundedCornerShape(t.shape.radiusSm + 1.dp)
  val source = remember { MutableInteractionSource() }
  val focused by source.collectIsFocusedAsState()
  val on = s.active
  val accent = ReactionBarSpec.accent(t).resolve(dark)
  val fill by animateColorAsState(if (on) ReactionBarSpec.mine(t).resolve(dark) else Color.Transparent, tween(90), label = "fill")
  val edge by animateColorAsState((if (on) ReactionBarSpec.mineLine(t) else ReactionBarSpec.line(t)).resolve(dark), tween(160), label = "edge")
  val ink by animateColorAsState(if (on) accent else ReactionBarSpec.text(t).resolve(dark), tween(160), label = "ink")
  val iconInk by animateColorAsState(if (on) accent else ReactionBarSpec.icon(t).resolve(dark), tween(160), label = "icon")
  val filled by animateFloatAsState(if (on) 1f else 0f, tween(160), label = "filled")

  // Press pop: shrinks, springs past full size, settles – replayed on every tap
  var taps by remember { mutableIntStateOf(0) }
  val pop = remember { Animatable(1f) }
  LaunchedEffect(taps) {
    if (taps == 0 || !motion) return@LaunchedEffect
    val ease = CubicBezierEasing(0.65f, 0f, 0.35f, 1f)
    pop.snapTo(1f)
    pop.animateTo(1f, keyframes {
      durationMillis = 320
      1f at 0 using ease
      0.75f at 112 using ease
      1.12f at 224 using ease
    })
  }

  val n = s.count
  val label = kind.verb + if (n > 0) ", ${exact(n)} ${if (n == 1) kind.noun.dropLast(1) else kind.noun}" else ""
  Row(
    Modifier
      .toggleable(on, source, indication = null, role = Role.Button) { taps++; onToggle() }
      .semantics { contentDescription = label }
      .then(if (focused) Modifier.focusRing(ReactionBarSpec.focus(t).resolve(dark), t.shape.radiusSm + 1.dp) else Modifier)
      .background(fill, shape)
      // inset 0 0 0 0.5px
      .border(0.5.dp, edge, shape)
      .heightIn(min = m.height)
      .padding(horizontal = 10.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Box(
      Modifier
        .size(16.dp)
        .graphicsLayer {
          scaleX = pop.value
          scaleY = pop.value
        },
    ) {
      // Like and comment fill in when they're yours
      reactionFill(kind)?.let {
        Image(rememberVectorPainter(it), null, Modifier.size(16.dp).alpha(filled), colorFilter = ColorFilter.tint(iconInk))
      }
      Image(rememberVectorPainter(reactionIcon(kind)), null, Modifier.size(16.dp), colorFilter = ColorFilter.tint(iconInk))
    }
    Count(n, ink)
  }
}

/** The count glides to its new width; each changed digit rolls in from below */
@Composable
private fun Count(value: Int, color: Color) {
  val t = StylebaseTheme.current
  val motion = LocalStylebaseMotion.current
  val text = if (value > 0) short(value) else ""
  val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
  val style = SBText.Footnote.style(t, color, FontWeight.Medium).copy(fontFeatureSettings = "tnum")
  Box(
    Modifier
      .then(if (motion) Modifier.animateContentSize(tween(400, easing = ReactionBarSpec.Ease)) else Modifier)
      // 20 tall at the default font scale; grows with the text
      .height(with(LocalDensity.current) { SBText.Footnote.lineHeight.toDp() })
      .clipToBounds()
      // Read in the chip's label instead
      .clearAndSetSemantics {},
  ) {
    if (text.isNotEmpty()) {
      // Numbers read left to right in every language, so the digits keep their order right to left too
      CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
        Row(Modifier.padding(start = if (rtl) 2.dp else 6.dp, end = if (rtl) 6.dp else 2.dp)) {
          text.forEachIndexed { i, d ->
            // Keyed by place from the right and value, so only the digits that change roll
            key(text.length - i, d) {
              val roll = remember { Animatable(if (motion) 0f else 1f) }
              LaunchedEffect(Unit) { roll.animateTo(1f, tween(400, easing = ReactionBarSpec.Ease)) }
              BasicText(
                d.toString(),
                Modifier.graphicsLayer {
                  alpha = roll.value
                  translationY = (1f - roll.value) * 0.7f * size.height
                },
                style = style,
              )
            }
          }
        }
      }
    }
  }
}

private val exactFormat: NumberFormat = NumberFormat.getNumberInstance(Locale.US)
private fun exact(n: Int): String = exactFormat.format(n)

/** 1234 → "1.2K", like social apps – rounded so 999,950 reads "1M", not "1000K" (the web's Intl compact format) */
internal fun short(n: Int): String {
  val v = if (n in 10_000 until 1_000_000) (n / 1000.0).roundToLong() * 1000 else n.toLong()
  if (v < 1000) return v.toString()
  val (unit, suffix) = listOf(1_000_000_000_000L to "T", 1_000_000_000L to "B", 1_000_000L to "M", 1_000L to "K").first { v >= it.first }
  val x = BigDecimal(v).divide(BigDecimal(unit)).setScale(1, RoundingMode.HALF_UP).stripTrailingZeros()
  return x.toPlainString() + suffix
}

private const val LIKE = "M19.46 4c-2.68-1.65-5.02-.99-6.43.07-.57.43-.86.65-1.03.65s-.46-.22-1.03-.65C9.56 3.01 7.22 2.35 4.54 4 1.02 6.15.22 13.27 8.34 19.28 9.89 20.43 10.66 21 12 21s2.11-.57 3.66-1.72C23.78 13.27 22.98 6.15 19.46 4Z"
private const val COMMENT = "M12 21.5c5.52 0 10-4.25 10-9.5S17.52 2.5 12 2.5 2 6.75 2 12c0 1.36.3 2.65.84 3.82.15.31.2.66.1 1l-.6 2.23a1.08 1.08 0 0 0 1.6 1.59l2.22-.6c.34-.09.69-.04 1 .1 1.17.55 2.46.86 4.84.86Z"

private fun vector(name: String, paths: List<String>, fill: Boolean): ImageVector =
  ImageVector.Builder(name, 24.dp, 24.dp, 24f, 24f).apply {
    for (d in paths) {
      if (fill) addPath(addPathNodes(d), fill = SolidColor(Color.Black))
      else addPath(addPathNodes(d), stroke = SolidColor(Color.Black), strokeLineWidth = 1.65f, strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round)
    }
  }.build()

/** The web's stroke icons on a 24 grid, drawn at 16 */
private val icons: Map<Reaction, ImageVector> by lazy {
  mapOf(
    Reaction.Like to vector("Like", listOf(LIKE), false),
    Reaction.Comment to vector("Comment", listOf(COMMENT), false),
    Reaction.Repost to vector("Repost", listOf("M16.5 3.5 19 6l-2.5 2.5", "M19 6H8a4 4 0 0 0-4 4v1", "M7.5 20.5 5 18l2.5-2.5", "M5 18h11a4 4 0 0 0 4-4v-1"), false),
    Reaction.Share to vector("Share", listOf("M21 3 10.5 13.5", "M21 3 14.6 20.6a.5.5 0 0 1-.93.05L10.5 13.5 3.35 10.33a.5.5 0 0 1 .05-.93Z"), false),
  )
}
private val fills: Map<Reaction, ImageVector> by lazy {
  mapOf(Reaction.Like to vector("LikeFill", listOf(LIKE), true), Reaction.Comment to vector("CommentFill", listOf(COMMENT), true))
}

private fun reactionIcon(kind: Reaction): ImageVector = icons.getValue(kind)
private fun reactionFill(kind: Reaction): ImageVector? = fills[kind]
