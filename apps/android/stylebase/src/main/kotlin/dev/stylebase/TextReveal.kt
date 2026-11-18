package dev.stylebase

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.draw.blur
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import java.text.BreakIterator

/**
 * When it appears, [text] arrives piece by piece – word by word or letter by letter ([by]) – each piece fading in out
 * of a soft blur while it rises a little, one after another. TalkBack reads the whole sentence at once.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun TextReveal(
  text: String,
  modifier: Modifier = Modifier,
  by: TextRevealSpec.By = TextRevealSpec.By.Word,
  style: SBText = SBText.Body,
  weight: FontWeight = FontWeight.Normal,
  color: Color = StylebaseTheme.current.colors.main.current,
  staggerMillis: Int = 40,
  delayMillis: Int = 0,
  durationMillis: Int = 700,
) {
  val t = StylebaseTheme.current
  val motion = LocalStylebaseMotion.current
  val words = remember(text, by) {
    text.split(Regex("\\s+")).filter { it.isNotEmpty() }.map { if (by == TextRevealSpec.By.Word) listOf(it) else graphemes(it) }
  }
  val count = words.sumOf { it.size }
  val total = delayMillis + (count - 1).coerceAtLeast(0) * staggerMillis + durationMillis
  // Milliseconds since the reveal began
  val clock = remember { Animatable(if (motion) 0f else total.toFloat()) }
  LaunchedEffect(text, by) {
    if (motion) clock.animateTo(total.toFloat(), tween(total, easing = LinearEasing))
  }
  val textStyle = style.style(t, color, weight)
  val blur = TextRevealSpec.blur(t.isDark)
  val rise = TextRevealSpec.Rise * style.size.value

  FlowRow(modifier.clearAndSetSemantics { contentDescription = text }) {
    var index = 0
    words.forEachIndexed { w, pieces ->
      // A word's letters stay together on one line; the space after a word belongs to it
      Row {
        pieces.forEach { piece ->
          val start = delayMillis + index++ * staggerMillis
          val p = TextRevealSpec.Ease.transform(((clock.value - start) / durationMillis).coerceIn(0f, 1f))
          BasicText(
            piece,
            Modifier
              .graphicsLayer {
                alpha = p
                translationY = (1 - p) * rise * density * fontScale
              }
              .then(if (p < 1f) Modifier.blur((blur / 2 * (1 - p)).dp) else Modifier),
            style = textStyle,
          )
        }
        if (w < words.lastIndex) BasicText(" ", style = textStyle)
      }
    }
  }
}

/** Whole characters, so an emoji or a Thai syllable with its marks stays one piece */
private fun graphemes(text: String): List<String> {
  val it = BreakIterator.getCharacterInstance().apply { setText(text) }
  val out = mutableListOf<String>()
  var start = it.first()
  var end = it.next()
  while (end != BreakIterator.DONE) {
    out += text.substring(start, end)
    start = end
    end = it.next()
  }
  return out
}
