package dev.stylebase

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateListOf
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
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.text.NumberFormat
import java.util.Locale
import kotlinx.coroutines.delay

/** One tip of a [TipsPanel]: a title, a short plain-text description and one action; [primary] shows it as the dark button */
@Immutable
data class Tip(
  val id: String,
  val title: String,
  val description: String,
  /** The button text */
  val action: String,
  /** The text once the action was taken, e.g. "Enabled"; "Done" when not given */
  val doneLabel: String? = null,
  val primary: Boolean = false,
  val onAction: (() -> Unit)? = null,
)

/**
 * A panel of short tips, each with one action, in one white card: a heading with the [title] and "1/3 done", the tips
 * as quiet tiles (one column on a phone, two or three on wider screens), and a [closeLabel] button in the last row when
 * [onClose] is given. Taking an action marks the tip as done in green. Only the tip list scrolls, past 420.
 */
@Composable
fun TipsPanel(
  tips: List<Tip>,
  modifier: Modifier = Modifier,
  title: String = "Tips",
  closeLabel: String = "Close",
  onClose: (() -> Unit)? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = TipsPanelSpec.metrics(t.shape)
  val shape = RoundedCornerShape(t.shape.radiusLg)
  val done = remember { mutableStateListOf<String>() }
  // Tips that share an id still get their own key, so marking one never marks the other
  val keyed = run {
    val seen = mutableMapOf<String, Int>()
    tips.map { tip ->
      val n = seen.getOrElse(tip.id) { 0 }
      seen[tip.id] = n + 1
      tip to if (n > 0) "${tip.id}#$n" else tip.id
    }
  }
  val doneCount = keyed.count { it.second in done }
  val line = TipsPanelSpec.line(t).resolve(dark)

  Column(
    modifier
      .widthIn(max = 760.dp)
      .fillMaxWidth()
      .semantics { isTraversalGroup = true }
      .sbShadow(TipsPanelSpec.shadow(t).resolve(dark), shape)
      .clip(shape)
      .background(TipsPanelSpec.card(t).resolve(dark)),
  ) {
    Row(
      Modifier
        .fillMaxWidth()
        .drawBehind { drawLine(line, Offset(0f, size.height - 0.25.dp.toPx()), Offset(size.width, size.height - 0.25.dp.toPx()), 0.5.dp.toPx()) }
        .padding(bottom = 1.dp)
        .padding(horizontal = 16.dp, vertical = 12.dp),
      horizontalArrangement = Arrangement.spacedBy(12.dp),
      verticalAlignment = Alignment.CenterVertically,
    ) {
      Box(Modifier.weight(1f)) {
        BasicText(
          title,
          Modifier.semantics { heading() },
          style = SBText.Subheadline.style(t, TipsPanelSpec.strong(t).resolve(dark), FontWeight.Medium).copy(lineHeight = 24.sp).auto(),
        )
      }
      BasicText(
        "${count(doneCount)}/${count(tips.size)} done",
        Modifier.semantics { liveRegion = LiveRegionMode.Polite },
        style = SBText.Caption.style(t, TipsPanelSpec.muted(t).resolve(dark)).copy(fontFeatureSettings = "tnum"),
        maxLines = 1,
        softWrap = false,
      )
    }

    // The tip list: the only part that scrolls
    BoxWithConstraints(Modifier.fillMaxWidth().heightIn(max = m.maxHeight)) {
      // The web's columns by the list's width: one up to 380, two up to 560, three beyond
      val columns = when {
        maxWidth <= 380.dp -> 1
        maxWidth <= 560.dp -> 2
        else -> 3
      }
      Column(
        Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
      ) {
        keyed.withIndex().chunked(columns).forEach { row ->
          Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            row.forEach { (i, pair) ->
              val (tip, k) = pair
              key(k) {
                TipTile(tip, k in done, i, Modifier.weight(1f).fillMaxHeight()) {
                  if (k !in done) done += k
                  tip.onAction?.invoke()
                }
              }
            }
            repeat(columns - row.size) { Spacer(Modifier.weight(1f)) }
          }
        }
      }
    }

    if (onClose != null) {
      // The last row inside the card
      Row(
        Modifier
          .fillMaxWidth()
          .drawBehind { drawLine(line, Offset(0f, 0.25.dp.toPx()), Offset(size.width, 0.25.dp.toPx()), 0.5.dp.toPx()) }
          .padding(top = 1.dp)
          .padding(8.dp),
        horizontalArrangement = Arrangement.End,
      ) {
        TipButton(closeLabel, primary = false, onClick = onClose)
      }
    }
  }
}

/** A quiet tile: a hairline inside its edge, a faint fill once done */
@Composable
private fun TipTile(tip: Tip, isDone: Boolean, index: Int, modifier: Modifier, onAction: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  // radius-lg - 2
  val shape = RoundedCornerShape(t.shape.radiusLg - 2.dp)
  val wash by animateColorAsState(if (isDone) TipsPanelSpec.wash(t).resolve(dark) else Color.Transparent, tween(260), label = "wash")
  val enter = remember { Animatable(if (motion) 0f else 1f) }
  LaunchedEffect(Unit) {
    if (enter.value < 1f) {
      delay(80L + minOf(index, 12) * 50L)
      enter.animateTo(1f, tween(480, easing = TipsPanelSpec.Ease))
    }
  }
  Column(
    modifier
      .graphicsLayer {
        alpha = enter.value
        translationY = (1f - enter.value) * 4.dp.toPx()
      }
      .background(wash, shape)
      .border(0.5.dp, TipsPanelSpec.line(t).resolve(dark), shape)
      .padding(12.dp),
  ) {
    Column(Modifier.semantics(mergeDescendants = true) {}) {
      BasicText(tip.title, Modifier.fillMaxWidth(), style = SBText.Footnote.style(t, TipsPanelSpec.strong(t).resolve(dark), FontWeight.Medium).auto())
      BasicText(tip.description, Modifier.fillMaxWidth().padding(top = 2.dp, bottom = 12.dp), style = SBText.Footnote.style(t, TipsPanelSpec.text(t).resolve(dark)).auto())
    }
    // In a row of tiles the descriptions take the room, so the buttons line up at the bottom
    Spacer(Modifier.weight(1f))
    if (isDone) DoneLabel(tip.doneLabel ?: "Done")
    else TipButton(tip.action, tip.primary, onClick = onAction)
  }
}

/** Secondary: white with the card shadow · primary: the dark chip; 34 tall on a phone, radius - 1 */
@Composable
private fun TipButton(label: String, primary: Boolean, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = TipsPanelSpec.metrics(t.shape)
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radius - 1.dp
  val shape = RoundedCornerShape(radius)
  val fill by animateColorAsState(
    when {
      primary && pressed -> TipsPanelSpec.primaryHover(t)
      primary -> TipsPanelSpec.primary(t)
      else -> TipsPanelSpec.card(t)
    }.resolve(dark),
    tween(140),
    label = "fill",
  )
  val scale by animateFloatAsState(if (pressed) 0.98f else 1f, tween(160, easing = TipsPanelSpec.Ease), label = "scale")
  Box(
    Modifier
      .clickable(source, indication = null, role = Role.Button, onClick = onClick)
      .graphicsLayer {
        scaleX = scale
        scaleY = scale
      }
      .then(if (focused) Modifier.focusRing(TipsPanelSpec.focus(t).resolve(dark), radius) else Modifier)
      .sbShadow(if (primary) emptyList() else (if (pressed) TipsPanelSpec.shadowHover(t) else TipsPanelSpec.shadow(t)).resolve(dark), shape)
      .background(fill, shape)
      .heightIn(min = m.button)
      .padding(horizontal = 10.dp, vertical = 4.dp),
    contentAlignment = Alignment.CenterStart,
  ) {
    BasicText(label, style = SBText.Footnote.style(t, (if (primary) TipsPanelSpec.onPrimary(t) else TipsPanelSpec.strong(t)).resolve(dark), FontWeight.Medium))
  }
}

/** The done text: a green check in a circle and the label, read out politely */
@Composable
private fun DoneLabel(label: String) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = TipsPanelSpec.metrics(t.shape)
  val motion = LocalStylebaseMotion.current
  val ok = TipsPanelSpec.ok(t).resolve(dark)
  val pop = remember { Animatable(if (motion) 0f else 1f) }
  LaunchedEffect(Unit) { pop.animateTo(1f, tween(360, easing = TipsPanelSpec.Ease)) }
  Row(
    Modifier
      .graphicsLayer {
        alpha = pop.value
        val s = 0.94f + 0.06f * pop.value
        scaleX = s
        scaleY = s
      }
      .semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite }
      .heightIn(min = m.button),
    horizontalArrangement = Arrangement.spacedBy(6.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Canvas(Modifier.size(16.dp).clearAndSetSemantics {}) {
      val s = size.width / 16f
      drawCircle(ok, 6.5f * s, Offset(8 * s, 8 * s))
      val check = Path().apply { moveTo(5.6f * s, 8.1f * s); lineTo(7.3f * s, 9.8f * s); lineTo(10.5f * s, 6.4f * s) }
      drawPath(check, Color.White, style = Stroke(1.3f * s, cap = StrokeCap.Round, join = StrokeJoin.Round))
    }
    BasicText(label, style = SBText.Footnote.style(t, ok, FontWeight.Medium))
  }
}

private val countFormat: NumberFormat = NumberFormat.getNumberInstance(Locale.US)
private fun count(n: Int): String = countFormat.format(n)

/** dir="auto": the text's own first strong letter sets its direction, as on the web */
private fun androidx.compose.ui.text.TextStyle.auto() = copy(textDirection = androidx.compose.ui.text.style.TextDirection.Content)
