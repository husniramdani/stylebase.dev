package dev.stylebase

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import java.text.NumberFormat
import java.util.Locale
import kotlinx.coroutines.delay

/** One open decision of a [DecisionInbox]: a question and its two answers; [collapsed] starts folded to one muted line */
@Immutable
data class Decision(
  val id: String,
  val title: String,
  /** The main answer, shown as the dark button */
  val primary: String,
  /** The other answer, shown as the light button */
  val secondary: String,
  /** Short context under the title */
  val detail: String? = null,
  val collapsed: Boolean = false,
)

/** Which of a [Decision]'s two answers was taken */
enum class DecisionAnswer { Primary, Secondary }

private class DecisionRow(val open: Boolean, val answered: String? = null, val gone: Boolean = false)

/**
 * Open decisions with two quick answers each, in one white card under a heading with the count ("2 need your input").
 * Answering confirms it briefly in green, then folds it away and opens the next folded decision; the count goes down
 * and, once none is left, the card says it's all caught up. A folded decision opens on tap. [onDecide] gets the decision
 * and the answer. TalkBack hears the count and each confirmation politely.
 */
@Composable
fun DecisionInbox(
  decisions: List<Decision>,
  modifier: Modifier = Modifier,
  onDecide: ((Decision, DecisionAnswer) -> Unit)? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val shape = RoundedCornerShape(t.shape.radiusLg)
  val state = remember { mutableStateMapOf<String, DecisionRow>().apply { decisions.forEach { put(it.id, DecisionRow(open = !it.collapsed)) } } }
  fun of(d: Decision) = state[d.id] ?: DecisionRow(open = true)
  val open = decisions.count { of(it).answered == null }
  val line = DecisionInboxSpec.line(t).resolve(dark)
  val ink = DecisionInboxSpec.ink(t).resolve(dark)
  val card = DecisionInboxSpec.card(t).resolve(dark)

  // Show the confirmation for a moment, then fold the row away and open the next folded one
  decisions.filter { of(it).answered != null && !of(it).gone }.forEach { d ->
    key(d.id) {
      LaunchedEffect(Unit) {
        delay(1100)
        state[d.id] = DecisionRow(of(d).open, of(d).answered, gone = true)
        decisions.firstOrNull { it.id != d.id && !of(it).open && of(it).answered == null }?.let { state[it.id] = DecisionRow(open = true) }
      }
    }
  }

  BoxWithConstraints(
    modifier
      .widthIn(max = 440.dp)
      .fillMaxWidth()
      .semantics { isTraversalGroup = true }
      .sbShadow(DecisionInboxSpec.shadow(t).resolve(dark), shape)
      .clip(shape)
      .background(card),
  ) {
    // @container (max-width: 340px): a little less inset
    val narrow = maxWidth <= 340.dp
    val inset = if (narrow) 14.dp else 16.dp
    Column(Modifier.fillMaxWidth()) {
      // The heading row: an amber mark while something waits, a green one when all is done; 44 with its hairline
      Row(
        Modifier
          .fillMaxWidth()
          .heightIn(min = 44.dp)
          .drawBehind { drawLine(line, Offset(0f, size.height - 0.25.dp.toPx()), Offset(size.width, size.height - 0.25.dp.toPx()), 0.5.dp.toPx()) }
          .padding(bottom = 1.dp)
          .semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite }
          .padding(horizontal = inset),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        if (open > 0) {
          Glyph(alert = true, DecisionInboxSpec.alert(t).resolve(dark), card)
          BasicText("${count(open)} ${if (open == 1) "needs" else "need"} your input", style = SBText.Footnote.style(t, ink, FontWeight.Medium))
        } else {
          Glyph(alert = false, DecisionInboxSpec.ok(t).resolve(dark), card)
          BasicText("All caught up", style = SBText.Footnote.style(t, ink, FontWeight.Medium))
        }
      }

      decisions.forEachIndexed { i, d ->
        key(d.id) {
          val s = of(d)
          AnimatedVisibility(
            !s.gone,
            enter = EnterTransition.None,
            exit = if (motion) shrinkVertically(tween(460, easing = DecisionInboxSpec.Ease), shrinkTowards = Alignment.Top) + fadeOut(tween(300)) else ExitTransition.None,
          ) {
            // Each row under a hairline; after a row that folded away the line stays as room, without its color
            val after = decisions.getOrNull(i - 1)
            val ruled = after != null
            val shown = after != null && !of(after).gone
            Column(
              Modifier
                .fillMaxWidth()
                .then(
                  if (ruled) Modifier
                    .drawBehind { if (shown) drawLine(line, Offset(0f, 0.25.dp.toPx()), Offset(size.width, 0.25.dp.toPx()), 0.5.dp.toPx()) }
                    .padding(top = 1.dp)
                  else Modifier,
                ),
            ) {
              Item(d, s, narrow, inset, onOpen = { state[d.id] = DecisionRow(true, s.answered) }) { answer ->
                state[d.id] = DecisionRow(s.open, if (answer == DecisionAnswer.Primary) d.primary else d.secondary)
                onDecide?.invoke(d, answer)
              }
            }
          }
        }
      }

      if (open == 0) {
        BasicText(
          "Nothing waiting on you – new decisions show up here.",
          Modifier.enter(motion, 300, 420).padding(horizontal = if (narrow) 14.dp else 16.dp, vertical = 14.dp),
          style = SBText.Footnote.style(t, DecisionInboxSpec.muted(t).resolve(dark)),
        )
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Item(d: Decision, s: DecisionRow, narrow: Boolean, inset: androidx.compose.ui.unit.Dp, onOpen: () -> Unit, onAnswer: (DecisionAnswer) -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  // A decision opened later unfolds its body; one open from the start is just there. Read before the folded branch
  // returns, so it remembers how the decision started, not how it was when the body first composed
  val startedOpen = remember { s.open }
  if (!s.open) {
    // A folded decision: one muted line that opens on tap
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val focused by source.collectIsFocusedAsState()
    val wash by animateColorAsState(if (pressed) DecisionInboxSpec.wash(t).resolve(dark) else Color.Transparent, tween(140), label = "wash")
    val ink by animateColorAsState((if (pressed) DecisionInboxSpec.ink(t) else DecisionInboxSpec.muted(t)).resolve(dark), tween(140), label = "ink")
    BasicText(
      d.title,
      Modifier
        .fillMaxWidth()
        .clickable(source, indication = null, role = Role.Button, onClick = onOpen)
        .then(if (focused) Modifier.insideRing(DecisionInboxSpec.focus(t).resolve(dark)) else Modifier)
        .background(wash)
        .padding(horizontal = inset, vertical = 14.dp),
      style = SBText.Footnote.style(t, ink).auto(),
      maxLines = 1,
      overflow = TextOverflow.Ellipsis,
    )
    return
  }
  Column(Modifier.fillMaxWidth().padding(if (narrow) PaddingValues(start = 14.dp, end = 14.dp, top = 12.dp, bottom = 14.dp) else PaddingValues(start = 16.dp, end = 16.dp, top = 14.dp, bottom = 16.dp))) {
    BasicText(d.title, Modifier.fillMaxWidth(), style = SBText.Footnote.style(t, DecisionInboxSpec.strong(t).resolve(dark), FontWeight.Medium).auto())
    val body = remember { MutableTransitionState(startedOpen || !motion) }.apply { targetState = true }
    AnimatedVisibility(body, enter = expandVertically(tween(420, easing = DecisionInboxSpec.Ease), expandFrom = Alignment.Top)) {
      Column {
        if (d.detail != null) {
          BasicText(d.detail, Modifier.fillMaxWidth().padding(top = 2.dp), style = SBText.Footnote.style(t, DecisionInboxSpec.text(t).resolve(dark)).auto())
        }
        val m = DecisionInboxSpec.metrics(t.shape)
        // Long or translated answers go on a second line instead of out of the card
        FlowRow(
          Modifier.padding(top = 12.dp).heightIn(min = m.button),
          horizontalArrangement = Arrangement.spacedBy(8.dp),
          verticalArrangement = Arrangement.spacedBy(8.dp),
          itemVerticalAlignment = Alignment.CenterVertically,
        ) {
          if (s.answered != null) {
            Done(s.answered)
          } else {
            AnswerButton(d.primary, primary = true) { onAnswer(DecisionAnswer.Primary) }
            AnswerButton(d.secondary, primary = false) { onAnswer(DecisionAnswer.Secondary) }
          }
        }
      }
    }
  }
}

/** Primary: the dark chip · secondary: white with the card's hairline shadow; 36 tall, radius - 1 */
@Composable
private fun AnswerButton(label: String, primary: Boolean, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = DecisionInboxSpec.metrics(t.shape)
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radius - 1.dp
  val shape = RoundedCornerShape(radius)
  val fill by animateColorAsState(
    when {
      primary && pressed -> DecisionInboxSpec.solidHover(t)
      primary -> DecisionInboxSpec.solid(t)
      else -> DecisionInboxSpec.card(t)
    }.resolve(dark),
    tween(140),
    label = "fill",
  )
  val scale by animateFloatAsState(if (pressed) 0.97f else 1f, tween(160, easing = DecisionInboxSpec.Ease), label = "scale")
  Box(
    Modifier
      .clickable(source, indication = null, role = Role.Button, onClick = onClick)
      .graphicsLayer {
        scaleX = scale
        scaleY = scale
      }
      .then(if (focused) Modifier.focusRing(DecisionInboxSpec.focus(t).resolve(dark), radius) else Modifier)
      .sbShadow(if (primary) emptyList() else (if (pressed) DecisionInboxSpec.shadowHover(t) else DecisionInboxSpec.shadow(t)).resolve(dark), shape)
      .background(fill, shape)
      .heightIn(min = m.button)
      .padding(horizontal = 14.dp, vertical = 8.dp),
    contentAlignment = Alignment.Center,
  ) {
    BasicText(
      label,
      style = SBText.Footnote.style(t, (if (primary) DecisionInboxSpec.onSolid(t) else DecisionInboxSpec.strong(t)).resolve(dark), FontWeight.Medium).copy(textAlign = TextAlign.Center).auto(),
    )
  }
}

/** The answer: a minimal green fill in the place of the buttons */
@Composable
private fun Done(answer: String) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = DecisionInboxSpec.metrics(t.shape)
  val ok = DecisionInboxSpec.ok(t).resolve(dark)
  Row(
    Modifier
      .enter(LocalStylebaseMotion.current, 0, 360)
      .semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite }
      .background(DecisionInboxSpec.okBg(t).resolve(dark), RoundedCornerShape(t.shape.radiusSm + 1.dp))
      .heightIn(min = m.button)
      .padding(start = 12.dp, end = 14.dp, top = 8.dp, bottom = 8.dp),
    horizontalArrangement = Arrangement.spacedBy(6.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Glyph(alert = false, ok, DecisionInboxSpec.card(t).resolve(dark))
    BasicText(answer, Modifier.weight(1f, fill = false), style = SBText.Footnote.style(t, ok, FontWeight.Medium).auto())
  }
}

/** Solid glyphs – the cut-out mark takes the card's color: a warning triangle or a check in a circle */
@Composable
private fun Glyph(alert: Boolean, color: Color, cut: Color) {
  Canvas(Modifier.size(16.dp).clearAndSetSemantics {}) {
    val s = size.width / 16f
    val stroke = Stroke(1.4f * s, cap = StrokeCap.Round, join = StrokeJoin.Round)
    if (alert) {
      val tri = PathParser().parsePathString("M6.7 2.3a1.5 1.5 0 0 1 2.6 0l5.4 9.4A1.5 1.5 0 0 1 13.4 14H2.6a1.5 1.5 0 0 1-1.3-2.3Z").toPath()
      scale(s, Offset.Zero) { drawPath(tri, color) }
      drawLine(cut, Offset(8 * s, 5.8f * s), Offset(8 * s, 9f * s), stroke.width, StrokeCap.Round)
      drawCircle(cut, 0.8f * s, Offset(8 * s, 11.3f * s))
    } else {
      drawCircle(color, 6.5f * s, Offset(8 * s, 8 * s))
      val check = Path().apply { moveTo(5.3f * s, 8.2f * s); lineTo(7.1f * s, 10f * s); lineTo(10.7f * s, 6.2f * s) }
      drawPath(check, cut, style = stroke)
    }
  }
}

/** outline-offset: -2px – the focus ring inside a full-width row */
private fun Modifier.insideRing(color: Color): Modifier = drawBehind {
  val w = 2.dp.toPx()
  drawRect(color, Offset(w / 2, w / 2), androidx.compose.ui.geometry.Size(size.width - w, size.height - w), style = Stroke(w))
}

/** Fades in and rises 3 after [delay] ms, the web's ui-dic-in */
@Composable
private fun Modifier.enter(motion: Boolean, delay: Long, duration: Int): Modifier {
  val p = remember { Animatable(if (motion) 0f else 1f) }
  LaunchedEffect(Unit) {
    if (p.value < 1f) {
      delay(delay)
      p.animateTo(1f, tween(duration, easing = DecisionInboxSpec.Ease))
    }
  }
  return graphicsLayer {
    alpha = p.value
    translationY = (1f - p.value) * 3.dp.toPx()
  }
}

// 1284 → "1,284"
private val countFormat: NumberFormat = NumberFormat.getNumberInstance(Locale.US)
private fun count(n: Int): String = countFormat.format(n)

/** dir="auto": the text's own first strong letter sets its direction, as on the web */
private fun androidx.compose.ui.text.TextStyle.auto() = copy(textDirection = androidx.compose.ui.text.style.TextDirection.Content)
