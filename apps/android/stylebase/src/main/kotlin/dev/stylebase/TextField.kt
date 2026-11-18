package dev.stylebase

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.keyframes
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp

/**
 * A single-line text field in the Stylebase look: a [label] above a white box with a hairline edge that firms on focus,
 * and under it a [hint], or the [error] in its place (with a red edge and a small nudge), and a "12/40" [counter].
 *
 * The label, hint, error and counter are part of the field's own TalkBack node, so the label names the field and
 * tapping the label focuses it; the error is exposed as the field's error.
 */
@Composable
fun TextField(
  value: String,
  onValueChange: (String) -> Unit,
  label: String,
  modifier: Modifier = Modifier,
  placeholder: String? = null,
  hint: String? = null,
  error: String? = null,
  optional: Boolean = false,
  counter: Boolean = false,
  maxLength: Int? = null,
  size: TextFieldSpec.Size = TextFieldSpec.Size.Md,
  enabled: Boolean = true,
  keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
  keyboardActions: KeyboardActions = KeyboardActions.Default,
  interactionSource: MutableInteractionSource? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = TextFieldSpec.metrics(size, t.shape)
  val shape = RoundedCornerShape(m.radius)
  val source = interactionSource ?: remember { MutableInteractionSource() }
  val focused by source.collectIsFocusedAsState()
  val invalid = !error.isNullOrEmpty()
  val message = if (invalid) error else hint?.takeIf { it.isNotEmpty() }
  val showCount = counter && maxLength != null

  val shadow = when {
    !enabled -> SBShadowSet(
      listOf(SBShadow(0f, 0f, 0f, 0.5f, rgba(0, 0, 0, 0.06f))),
      listOf(SBShadow(0f, 0f, 0f, 0.5f, rgba(255, 255, 255, 0.12f))),
    )
    invalid -> {
      val edge = if (focused) TextFieldSpec.dangerEdgeFocus(t) else TextFieldSpec.dangerEdge(t)
      SBShadowSet(
        listOf(SBShadow(0f, 0f, 0f, 1f, edge.light), SBShadow(0f, 1f, 2f, 0f, rgba(0, 0, 0, 0.05f))),
        listOf(SBShadow(0f, 0f, 0f, 1f, edge.dark), SBShadow(0f, 1f, 2f, 0f, rgba(0, 0, 0, 0.05f))),
      )
    }
    focused -> TextFieldSpec.shadowFocus(t)
    else -> TextFieldSpec.shadow(t)
  }.resolve(dark)
  val fill by animateColorAsState(
    (if (enabled) TextFieldSpec.surface(t) else TextFieldSpec.readonly(t)).resolve(dark),
    tween(SBMotion.Fast),
    label = "fill",
  )

  // The nudge plays when the field turns invalid, not when it first shows up invalid
  val nudge = remember { Animatable(0f) }
  val wasInvalid = remember { booleanArrayOf(invalid) }
  LaunchedEffect(invalid) {
    if (invalid && !wasInvalid[0]) {
      nudge.animateTo(0f, keyframes {
        durationMillis = 320
        -3f at 96 using TextFieldSpec.Ease
        2f at 208 using TextFieldSpec.Ease
      })
    }
    wasInvalid[0] = invalid
  }

  val ink = TextFieldSpec.ink(t).resolve(dark)
  val subtle = TextFieldSpec.subtle(t).resolve(dark)
  val inputStyle = m.text.style(t, ink)
  val small = SBText.Caption

  BasicTextField(
    value = value,
    onValueChange = { onValueChange(if (maxLength != null) it.take(maxLength) else it) },
    modifier = modifier
      .graphicsLayer { alpha = if (enabled) 1f else 0.55f }
      .semantics { if (invalid) error(error!!) },
    enabled = enabled,
    textStyle = inputStyle,
    keyboardOptions = keyboardOptions,
    keyboardActions = keyboardActions,
    singleLine = true,
    interactionSource = source,
    cursorBrush = SolidColor(ink),
    decorationBox = { input ->
      Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
          BasicText(
            label,
            Modifier.weight(1f, fill = false).alignByBaseline(),
            style = SBText.Footnote.style(t, TextFieldSpec.title(t).resolve(dark), FontWeight.Medium),
          )
          if (optional) BasicText("Optional", Modifier.alignByBaseline(), style = small.style(t, subtle))
        }
        Box(
          Modifier
            .fillMaxWidth()
            .offset { androidx.compose.ui.unit.IntOffset(nudge.value.dp.roundToPx(), 0) }
            .sbShadow(shadow, shape)
            .background(fill, shape)
            .heightIn(min = m.height)
            .padding(horizontal = m.paddingX, vertical = 6.dp),
          contentAlignment = Alignment.CenterStart,
        ) {
          if (value.isEmpty() && placeholder != null) {
            BasicText(placeholder, style = inputStyle.copy(color = TextFieldSpec.faint(t).resolve(dark)), maxLines = 1)
          }
          input()
        }
        if (message != null || showCount) {
          Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            BasicText(
              message ?: "",
              // An error is announced once, as the field's error, not again as text
              Modifier.weight(1f).messageIn(if (invalid) "error" else "hint").then(if (invalid) Modifier.clearAndSetSemantics {} else Modifier),
              style = small.style(t, if (invalid) TextFieldSpec.danger(t).resolve(dark) else subtle),
            )
            if (showCount) {
              val n = value.length
              val countColor by animateColorAsState(
                when {
                  n > maxLength!! -> TextFieldSpec.danger(t)
                  n == maxLength -> TextFieldSpec.muted(t)
                  else -> TextFieldSpec.faint(t)
                }.resolve(dark),
                tween(SBMotion.Fast),
                label = "count",
              )
              BasicText(
                "$n/$maxLength",
                Modifier.clearAndSetSemantics { contentDescription = "$n of $maxLength characters" },
                style = small.style(t, countColor).copy(textAlign = TextAlign.End, fontFeatureSettings = "tnum"),
              )
            }
          }
        }
      }
    },
  )
}
