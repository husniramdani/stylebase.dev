package dev.stylebase

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.BlurEffect
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * A field that turns what you type into chips: Done or a comma adds one (and a space, with [splitOnSpace]); each chip
 * has a small × and the chips wrap onto new lines. [validate] returns null to accept a value or a message that says
 * what's wrong. A [label] above, a [hint] or [error] under it and a "2/5" count when [max] is set.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun TagInput(
  tags: List<String>,
  onTagsChange: (List<String>) -> Unit,
  label: String,
  modifier: Modifier = Modifier,
  placeholder: String = "Add…",
  hint: String? = null,
  error: String? = null,
  optional: Boolean = false,
  max: Int? = null,
  avatar: Boolean = false,
  splitOnSpace: Boolean = false,
  enabled: Boolean = true,
  validate: ((String) -> String?)? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = TagInputSpec.metrics(t.shape)
  val shape = RoundedCornerShape(m.radius)
  var draft by remember { mutableStateOf("") }
  var problem by remember { mutableStateOf<String?>(null) }
  // A duplicate flashes the chip it repeats (700ms); the count replays it for the same tag
  var flash by remember { mutableStateOf<Pair<String, Int>?>(null) }
  val source = remember { MutableInteractionSource() }
  val focused by source.collectIsFocusedAsState()
  val full = max != null && tags.size >= max
  val shownError = error ?: problem
  val invalid = shownError != null
  val message = shownError ?: hint
  val separators = if (splitOnSpace) charArrayOf(',', ' ', '\n') else charArrayOf(',', '\n')
  // Chips grow with the font scale like their text
  val scale = LocalDensity.current.fontScale
  val motion = LocalStylebaseMotion.current

  fun add(text: String) {
    val next = tags.toMutableList()
    val rest = mutableListOf<String>()
    for (piece in text.split(*separators).map { it.trim() }) {
      if (piece.isEmpty()) continue
      if (piece in next) {
        if (piece in tags) flash = piece to (flash?.second ?: 0) + 1
        continue
      }
      if (max != null && next.size >= max) { rest += piece; continue }
      val wrong = validate?.invoke(piece)
      if (wrong != null) { problem = wrong; rest += piece; continue }
      next += piece
    }
    if (next != tags) onTagsChange(next)
    draft = rest.joinToString(", ")
  }

  val edge = when {
    invalid -> {
      val red = TagInputSpec.dangerEdge(t).resolve(dark)
      listOf(SBShadow(0f, 0f, 0f, 1f, red), SBShadow(0f, 1f, 2f, 0f, rgba(0, 0, 0, 0.05f)))
    }
    focused -> TagInputSpec.shadowFocus(t).resolve(dark)
    else -> TagInputSpec.shadow(t).resolve(dark)
  }
  val ink = TagInputSpec.ink(t).resolve(dark)
  val subtle = TagInputSpec.subtle(t).resolve(dark)
  val chipText = SBText.Callout.style(t, ink).copy(fontSize = 14.sp)

  Column(modifier.graphicsLayer { alpha = if (enabled) 1f else 0.55f }, verticalArrangement = Arrangement.spacedBy(6.dp)) {
    Row(Modifier.clearAndSetSemantics {}, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
      BasicText(label, Modifier.alignByBaseline(), style = SBText.Footnote.style(t, TagInputSpec.title(t).resolve(dark), FontWeight.Medium))
      if (optional) BasicText("Optional", Modifier.alignByBaseline(), style = SBText.Caption.style(t, subtle))
    }
    FlowRow(
      Modifier
        .fillMaxWidth()
        .sbShadow(edge, shape)
        .background(TagInputSpec.surface(t).resolve(dark), shape)
        .heightIn(min = m.height * scale)
        .padding(m.padding),
      horizontalArrangement = Arrangement.spacedBy(m.columnGap),
      verticalArrangement = Arrangement.spacedBy(m.rowGap, Alignment.CenterVertically),
      itemVerticalAlignment = Alignment.CenterVertically,
    ) {
      tags.forEachIndexed { i, tag -> key(tag) {
        val chip = RoundedCornerShape(5.dp)
        val chipFill = TagInputSpec.chip(t).resolve(dark)
        val flashFill = TagInputSpec.flash(t).resolve(dark)
        val flashed = flash?.takeIf { it.first == tag }
        val glow = remember(flashed) { Animatable(if (flashed != null && motion) 0f else 1f) }
        LaunchedEffect(glow) { glow.animateTo(1f, tween(700, easing = LinearEasing)) }
        Row(
          Modifier
            .semantics(mergeDescendants = true) {}
            .chipIn()
            .drawBehind {
              // The flash: up to the blue wash by 20%, held to 60%, then back
              val p = glow.value
              val k = when {
                p < 0.2f -> FlashEase.transform(p / 0.2f)
                p < 0.6f -> 1f
                else -> 1f - FlashEase.transform((p - 0.6f) / 0.4f)
              }
              drawRoundRect(lerp(chipFill, flashFill, if (p >= 1f) 0f else k), cornerRadius = CornerRadius(5.dp.toPx()))
            }
            .border(0.5.dp, TagInputSpec.chipEdge(t).resolve(dark), chip)
            .heightIn(min = m.chip * scale)
            .padding(start = if (avatar) 3.dp else 8.dp, end = if (enabled) m.chipEnd else 8.dp),
          horizontalArrangement = Arrangement.spacedBy(5.dp),
          verticalAlignment = Alignment.CenterVertically,
        ) {
          if (avatar) {
            Box(Modifier.size(18.dp).background(TagInputSpec.avatar(t).resolve(dark), CircleShape), contentAlignment = Alignment.Center) {
              BasicText(
                tag.take(1).uppercase(),
                style = with(LocalDensity.current) { SBText.Caption.style(t, TagInputSpec.muted(t).resolve(dark), FontWeight.Medium).copy(fontSize = 10.dp.toSp(), lineHeight = 10.dp.toSp()) },
              )
            }
          }
          BasicText(tag, Modifier.weight(1f, fill = false), style = chipText, maxLines = 1, overflow = TextOverflow.Ellipsis)
          if (enabled) {
            // Takes m.remove in the chip, as on the web; its touch area is m.remove - 2 × removeInset (48dp) around it,
            // which the gaps and the box's padding leave room for
            val hit = m.remove - m.removeInset * 2
            Box(
              Modifier
                .layout { measurable, _ ->
                  val side = hit.roundToPx()
                  val placeable = measurable.measure(Constraints.fixed(side, side))
                  val own = m.remove.roundToPx()
                  layout(own, own) { placeable.place((own - side) / 2, (own - side) / 2) }
                }
                .clickable(role = Role.Button) { onTagsChange(tags.filterIndexed { k, _ -> k != i }) }
                .semantics { contentDescription = "Remove $tag" },
              contentAlignment = Alignment.Center,
            ) {
              BasicText("×", style = SBText.Callout.style(t, subtle))
            }
          }
        }
      } }
      if (!full) {
        BasicTextField(
          value = draft,
          onValueChange = { v ->
            if (v.any { it in separators }) add(v) else { draft = v; problem = null }
          },
          enabled = enabled,
          singleLine = true,
          interactionSource = source,
          textStyle = m.text.style(t, ink),
          cursorBrush = SolidColor(ink),
          keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
          keyboardActions = KeyboardActions(onDone = { add(draft) }),
          modifier = Modifier
            .weight(1f)
            .widthIn(min = 80.dp)
            .heightIn(min = m.chip * scale)
            .semantics {
              contentDescription = label
              if (invalid) error(shownError!!)
            },
          decorationBox = { input ->
            Box(Modifier.padding(horizontal = 6.dp), contentAlignment = Alignment.CenterStart) {
              if (draft.isEmpty()) {
                BasicText(if (tags.isEmpty()) placeholder else "Add more…", style = m.text.style(t, TagInputSpec.faint(t).resolve(dark)), maxLines = 1, softWrap = false, overflow = TextOverflow.Ellipsis)
              }
              input()
            }
          },
        )
      }
    }
    if (message != null || max != null) {
      Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        if (message != null) {
          BasicText(
            message,
            Modifier.weight(1f).messageIn(if (invalid) "error" else "hint").then(if (invalid) Modifier.clearAndSetSemantics {} else Modifier),
            style = SBText.Caption.style(t, if (invalid) TagInputSpec.danger(t).resolve(dark) else subtle),
          )
        } else Spacer(Modifier.weight(1f))
        if (max != null) {
          BasicText(
            "${tags.size}/$max",
            Modifier.clearAndSetSemantics { contentDescription = "${tags.size} of $max" },
            style = SBText.Caption.style(t, (if (full) TagInputSpec.muted(t) else TagInputSpec.faint(t)).resolve(dark)).copy(textAlign = TextAlign.End, fontFeatureSettings = "tnum"),
          )
        }
      }
    }
  }
}

private val FlashEase = CubicBezierEasing(0.25f, 0.1f, 0.25f, 1f)

/** A new chip grows in from 0.85 out of a 2dp blur (220ms), as the web's ui-tagc-in; at rest when motion is off */
@Composable
private fun Modifier.chipIn(): Modifier {
  val motion = LocalStylebaseMotion.current
  val p = remember { Animatable(if (motion) 0f else 1f) }
  LaunchedEffect(Unit) { p.animateTo(1f, tween(220, easing = TagInputSpec.Ease)) }
  return graphicsLayer {
    val rest = 1f - p.value
    alpha = p.value
    scaleX = 1f - 0.15f * rest
    scaleY = scaleX
    val blur = 2.dp.toPx() * rest
    renderEffect = if (blur > 0.01f) BlurEffect(blur, blur) else null
  }
}

