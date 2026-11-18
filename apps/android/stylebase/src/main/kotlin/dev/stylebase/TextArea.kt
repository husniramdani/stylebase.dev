package dev.stylebase

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.keyframes
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * The multi-line twin of [TextField]: a [label], a box that grows with the text between [minRows] and [maxRows] (then
 * scrolls), a [hint] or the [error] in its place, a "12/160" [counter] and, when [expandable], a corner button that
 * gives it [expandedRows] of room. The label, hint, error and counter are part of the field's own TalkBack node.
 */
@Composable
fun TextArea(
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
  minRows: Int = 3,
  maxRows: Int = 10,
  expandable: Boolean = false,
  expandedRows: Int = 16,
  enabled: Boolean = true,
  keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
  interactionSource: MutableInteractionSource? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = TextAreaSpec.metrics(t.shape)
  val shape = RoundedCornerShape(m.radius)
  val source = interactionSource ?: remember { MutableInteractionSource() }
  val focused by source.collectIsFocusedAsState()
  val invalid = !error.isNullOrEmpty()
  val message = if (invalid) error else hint?.takeIf { it.isNotEmpty() }
  val showCount = counter && maxLength != null
  val showExpand = expandable && enabled
  var expanded by rememberSaveable { mutableStateOf(false) }
  val rows = if (expanded && showExpand) maxOf(expandedRows, minRows) else minRows
  val most = if (expanded && showExpand) maxOf(expandedRows, maxRows) else maxOf(maxRows, minRows)

  val shadow = when {
    !enabled -> SBShadowSet(
      listOf(SBShadow(0f, 0f, 0f, 0.5f, rgba(0, 0, 0, 0.06f))),
      listOf(SBShadow(0f, 0f, 0f, 0.5f, rgba(255, 255, 255, 0.12f))),
    )
    invalid -> {
      val edge = if (focused) TextAreaSpec.dangerEdgeFocus(t) else TextAreaSpec.dangerEdge(t)
      SBShadowSet(
        listOf(SBShadow(0f, 0f, 0f, 1f, edge.light), SBShadow(0f, 1f, 2f, 0f, rgba(0, 0, 0, 0.05f))),
        listOf(SBShadow(0f, 0f, 0f, 1f, edge.dark), SBShadow(0f, 1f, 2f, 0f, rgba(0, 0, 0, 0.05f))),
      )
    }
    focused -> TextAreaSpec.shadowFocus(t)
    else -> TextAreaSpec.shadow(t)
  }.resolve(dark)
  val fill by animateColorAsState(
    (if (enabled) TextAreaSpec.surface(t) else TextAreaSpec.readonly(t)).resolve(dark),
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
        -3f at 96 using TextAreaSpec.Ease
        2f at 208 using TextAreaSpec.Ease
      })
    }
    wasInvalid[0] = invalid
  }

  val ink = TextAreaSpec.ink(t).resolve(dark)
  val subtle = TextAreaSpec.subtle(t).resolve(dark)
  // The box's lines are taller than the callout style's own: 16 on 24, as on the web
  val inputStyle = m.text.style(t, ink).copy(lineHeight = m.lineHeight.value.sp)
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
    minLines = rows,
    maxLines = most,
    interactionSource = source,
    cursorBrush = SolidColor(ink),
    decorationBox = { input ->
      Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
          BasicText(
            label,
            Modifier.weight(1f, fill = false).alignByBaseline(),
            style = SBText.Footnote.style(t, TextAreaSpec.title(t).resolve(dark), FontWeight.Medium),
          )
          if (optional) BasicText("Optional", Modifier.alignByBaseline(), style = small.style(t, subtle))
        }
        Box(
          Modifier
            .fillMaxWidth()
            .offset { androidx.compose.ui.unit.IntOffset(nudge.value.dp.roundToPx(), 0) }
            .sbShadow(shadow, shape)
            .background(fill, shape)
            .animateContentSize(tween(300, easing = TextAreaSpec.Ease)),
        ) {
          // The corner button keeps clear of the text
          Box(Modifier.padding(start = 10.dp, end = if (showExpand) 42.dp else 10.dp, top = 7.dp, bottom = 7.dp)) {
            if (value.isEmpty() && placeholder != null) {
              BasicText(placeholder, style = inputStyle.copy(color = TextAreaSpec.faint(t).resolve(dark)))
            }
            input()
          }
          if (showExpand) {
            ExpandButton(expanded, Modifier.align(Alignment.TopEnd).padding(4.dp)) { expanded = it }
          }
        }
        if (message != null || showCount) {
          Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            BasicText(
              message ?: "",
              // An error is announced once, as the field's error, not again as text
              Modifier.weight(1f).messageIn(if (invalid) "error" else "hint").then(if (invalid) Modifier.clearAndSetSemantics {} else Modifier),
              style = small.style(t, if (invalid) TextAreaSpec.danger(t).resolve(dark) else subtle),
            )
            if (showCount) {
              val n = value.length
              val countColor by animateColorAsState(
                when {
                  n > maxLength!! -> TextAreaSpec.danger(t)
                  n == maxLength -> TextAreaSpec.muted(t)
                  else -> TextAreaSpec.faint(t)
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

/** More room: a 32dp ghost button in the top corner, its icon swapping with a quick scale; Compose extends its touch area to 48dp */
@Composable
private fun ExpandButton(expanded: Boolean, modifier: Modifier, onChange: (Boolean) -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val shape = RoundedCornerShape(5.dp)
  Box(
    modifier
      .size(32.dp)
      .background(if (pressed) TextAreaSpec.wash(t).resolve(dark) else Color.Transparent, shape)
      .toggleable(expanded, interactionSource = source, indication = null, role = Role.Button, onValueChange = onChange)
      .semantics { contentDescription = if (expanded) "Less room" else "More room" },
    contentAlignment = Alignment.Center,
  ) {
    AnimatedContent(
      expanded,
      transitionSpec = { (fadeIn(tween(280)) + scaleIn(tween(280, easing = TextAreaSpec.Ease), 0.6f)) togetherWith fadeOut(tween(0)) },
      label = "swap",
    ) { open ->
      val color = TextAreaSpec.icon(t).resolve(dark)
      Canvas(Modifier.size(16.dp)) {
        val k = size.width / 24
        val lines =
          if (open) listOf(listOf(14.5f to 5f, 14.5f to 9.5f, 19f to 9.5f), listOf(14.5f to 9.5f, 20f to 4f), listOf(9.5f to 19f, 9.5f to 14.5f, 5f to 14.5f), listOf(9.5f to 14.5f, 4f to 20f))
          else listOf(listOf(16.5f to 3f, 21f to 3f, 21f to 7.5f), listOf(21f to 3f, 15f to 9f), listOf(7.5f to 21f, 3f to 21f, 3f to 16.5f), listOf(3f to 21f, 9f to 15f))
        val path = Path()
        lines.forEach { line ->
          path.moveTo(line[0].first * k, line[0].second * k)
          line.drop(1).forEach { (x, y) -> path.lineTo(x * k, y * k) }
        }
        drawPath(path, color, style = Stroke(1.6f * k, cap = StrokeCap.Round, join = StrokeJoin.Round))
      }
    }
  }
}
