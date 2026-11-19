package dev.stylebase

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.max

/**
 * One option of a [SmartRecommendation]: a short [label] (used in "Accept …"), one sentence [reason] – `**bold**` in
 * it is set in medium weight – and a confidence [signal] from 0 (none) to 3 (strong).
 */
@Immutable
data class Recommendation(val id: String, val label: String, val reason: String, val signal: Int)

/**
 * A suggestion card with a confidence signal, alternatives and one-tap accept: one white card whose heading row folds
 * the reason in and out; the last row holds the signal and the actions. The first option is the recommendation, the
 * rest open from "Alternatives" in a [DropdownMenu]; picking one shows its reason with an "Alternative" pill.
 * Accept turns the button into a green "… accepted" with Undo.
 */
@Composable
fun SmartRecommendation(
  options: List<Recommendation>,
  modifier: Modifier = Modifier,
  title: String = "Smart recommendation",
  defaultOpen: Boolean = true,
  onAccept: ((Recommendation) -> Unit)? = null,
  onUndo: ((Recommendation) -> Unit)? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  // By position, so two options with the same id stay apart
  var chosen by remember { mutableIntStateOf(0) }
  var accepted by remember { mutableStateOf<Int?>(null) }
  var open by remember { mutableStateOf(defaultOpen) }
  var menu by remember { mutableStateOf(false) }
  val at = if (chosen < options.size) chosen else 0
  // Nothing to recommend – nothing to show
  val current = options.getOrNull(at) ?: return
  val recommended = at == 0
  val done = accepted == at
  val signal = level(current.signal)
  val acceptText = "Accept ${lowerFirst(current.label)}"
  val shape = RoundedCornerShape(t.shape.radiusLg)
  val line = SmartRecommendationSpec.line(t).resolve(dark)
  val m = SmartRecommendationSpec.metrics(t.shape)

  Column(
    modifier
      .widthIn(max = 440.dp)
      .fillMaxWidth()
      .semantics { isTraversalGroup = true; paneTitle = title }
      .sbShadow(SmartRecommendationSpec.shadow(t).resolve(dark), shape)
      .clip(shape)
      .background(SmartRecommendationSpec.card(t).resolve(dark)),
  ) {
    // @container (max-width: 340px): a little less inset
    androidx.compose.foundation.layout.BoxWithConstraints(Modifier.fillMaxWidth()) {
      val narrow = maxWidth <= 340.dp
      val inset = if (narrow) 14.dp else 16.dp
      Column(Modifier.fillMaxWidth()) {
        Head(title, open, recommended, at, narrow, m.head) { open = !open }

        // Only the reason folds – the last row never gets clipped
        val fold = remember { MutableTransitionState(open) }.apply { targetState = open }
        AnimatedVisibility(
          fold,
          enter = if (motion) expandVertically(tween(340, easing = SmartRecommendationSpec.Ease), expandFrom = Alignment.Top) else EnterTransition.None,
          exit = if (motion) shrinkVertically(tween(340, easing = SmartRecommendationSpec.Ease), shrinkTowards = Alignment.Top) else ExitTransition.None,
        ) {
          val text = SmartRecommendationSpec.text(t).resolve(dark)
          val ink = SmartRecommendationSpec.ink(t).resolve(dark)
          androidx.compose.runtime.key(at) {
            BasicText(
              strong(current.reason, ink),
              Modifier
                .fillMaxWidth()
                .swapIn(motion, 360)
                .padding(start = inset, end = inset, bottom = 14.dp),
              style = SBText.Footnote.style(t, text).copy(textDirection = TextDirection.Content),
            )
          }
        }

        // The last row: the signal at the start, the actions at the end (on their own row when they don't fit)
        Foot(
          Modifier
            .fillMaxWidth()
            .drawBehind { drawLine(line, Offset(0f, 0.25.dp.toPx()), Offset(size.width, 0.25.dp.toPx()), 0.5.dp.toPx()) }
            .padding(top = 1.dp)
            .heightIn(min = 48.dp - 1.dp)
            .padding(start = inset, end = 10.dp, top = 10.dp, bottom = 10.dp),
        ) {
          Signal(signal)
          Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            if (options.size > 1 && !done) {
              Box {
                SrcButton(
                  "Alternatives",
                  icon = AlternativesIcon,
                  primary = false,
                  expanded = menu,
                  modifier = Modifier.semantics { stateDescription = if (menu) "Expanded" else "Collapsed" },
                ) { menu = !menu }
                DropdownMenu(
                  options.mapIndexed { i, o ->
                    MenuItem(
                      o.label,
                      onClick = {
                        chosen = i
                        open = true
                      },
                      // The web shows a "Recommended" tag and the signal bars here; a menu row has a second line instead
                      description = (if (i == 0) "Recommended · " else "") + signalText[level(o.signal)],
                      checked = i == at,
                    )
                  },
                  expanded = menu,
                  onDismissRequest = { menu = false },
                  align = DropdownMenuSpec.Align.End,
                  side = DropdownMenuSpec.Side.Top,
                )
              }
            }
            if (done) Accepted(current.label, Modifier.weight(1f, fill = false))
            // One button that turns from Accept into Undo and back: the same node, so TalkBack's focus stays on it (the web hands the focus to the last button)
            SrcButton(
              if (done) "Undo" else acceptText,
              icon = if (done) UndoIcon else null,
              primary = !done,
              modifier = if (done) Modifier else Modifier.weight(1f, fill = false),
            ) {
              if (done) {
                accepted = null
                onUndo?.invoke(current)
              } else {
                accepted = at
                menu = false
                onAccept?.invoke(current)
              }
            }
          }
        }
      }
    }
  }
}

/** The heading row: the mark, the title, "Alternative" while one is picked, and a chevron; folds the reason */
@Composable
private fun Head(title: String, open: Boolean, recommended: Boolean, at: Int, narrow: Boolean, height: Dp, onToggle: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  // On touch there is no hover, so a press shows the web's hover look
  val wash by animateColorAsState(if (pressed) SmartRecommendationSpec.wash(t).resolve(dark) else Color.Transparent, tween(140), label = "wash")
  val chevronInk by animateColorAsState((if (pressed) SmartRecommendationSpec.ink(t) else SmartRecommendationSpec.icon(t)).resolve(dark), tween(140), label = "chevron")
  val turn by animateFloatAsState(if (open) 0f else -90f, if (motion) tween(280, easing = SmartRecommendationSpec.Ease) else snap(), label = "turn")
  val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
  Row(
    Modifier
      .fillMaxWidth()
      .semantics(mergeDescendants = true) { stateDescription = if (open) "Expanded" else "Collapsed" }
      .clickable(source, indication = null, role = Role.Button, onClick = onToggle)
      .then(if (focused) Modifier.insideRing(SmartRecommendationSpec.focus(t).resolve(dark)) else Modifier)
      .background(wash)
      .heightIn(min = height)
      .padding(start = if (narrow) 14.dp else 16.dp, end = if (narrow) 10.dp else 12.dp),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Image(rememberVectorPainter(SparkMark), null, Modifier.size(16.dp), colorFilter = ColorFilter.tint(SmartRecommendationSpec.accent(t).resolve(dark)))
    Row(Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
    BasicText(
      title,
      Modifier.weight(1f, fill = false),
      style = SBText.Footnote.style(t, SmartRecommendationSpec.strong(t).resolve(dark), FontWeight.Medium).copy(textDirection = TextDirection.Content),
      maxLines = 1,
      softWrap = false,
      overflow = TextOverflow.Ellipsis,
    )
    if (!recommended) {
      androidx.compose.runtime.key(at) {
        BasicText(
          "Alternative",
          Modifier
            .swapIn(motion, 300)
            .background(SmartRecommendationSpec.altBg(t).resolve(dark), RoundedCornerShape(t.shape.radiusSm))
            .padding(horizontal = 6.dp),
          style = SBText.Caption.style(t, SmartRecommendationSpec.alt(t).resolve(dark), FontWeight.Medium).copy(lineHeight = 20.sp),
          maxLines = 1,
        )
      }
    }
    }
    // The chevron points down while open and toward the start while folded, as rotate(-90deg) does on the web
    Box(Modifier.size(20.dp).graphicsLayer { rotationZ = if (rtl) -turn else turn }, contentAlignment = Alignment.Center) {
      Image(rememberVectorPainter(ChevronIcon), null, Modifier.size(16.dp), colorFilter = ColorFilter.tint(chevronInk))
    }
  }
}

/** Three bars (5, 8 and 11 tall) and the signal in words; amber, blue or green by level */
@Composable
private fun Signal(level: Int) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val on = when (level) {
    1 -> SmartRecommendationSpec.warn(t)
    2 -> SmartRecommendationSpec.accent(t)
    else -> SmartRecommendationSpec.ok(t)
  }.resolve(dark)
  val off = SmartRecommendationSpec.bar(t).resolve(dark)
  val faint = SmartRecommendationSpec.faint(t).resolve(dark)
  Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
    Canvas(Modifier.size(13.dp, 11.dp)) {
      val w = 3.dp.toPx()
      val gap = 2.dp.toPx()
      val rtl = layoutDirection == LayoutDirection.Rtl
      listOf(5, 8, 11).forEachIndexed { i, h ->
        val color = when {
          level >= i + 1 -> on
          level == 0 && i == 0 -> faint
          else -> off
        }
        val x = (w + gap) * i
        val hp = h.dp.toPx()
        drawRoundRect(color, Offset(if (rtl) size.width - x - w else x, size.height - hp), Size(w, hp), CornerRadius(1.dp.toPx()))
      }
    }
    BasicText(signalText[level], style = SBText.Caption.style(t, SmartRecommendationSpec.text(t).resolve(dark)), maxLines = 1, softWrap = false)
  }
}

/** Secondary: white with the card's hairline shadow · primary: the dark chip; 36 tall, radius - 1, 14 in (12 before an icon) */
@Composable
private fun SrcButton(label: String, icon: ImageVector?, primary: Boolean, modifier: Modifier = Modifier, expanded: Boolean = false, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radius - 1.dp
  val shape = RoundedCornerShape(radius)
  val fill by animateColorAsState(
    when {
      primary && pressed -> SmartRecommendationSpec.solidHover(t).resolve(dark)
      primary -> SmartRecommendationSpec.solid(t).resolve(dark)
      expanded -> SmartRecommendationSpec.wash(t).resolve(dark).compositeOver(SmartRecommendationSpec.card(t).resolve(dark))
      else -> SmartRecommendationSpec.card(t).resolve(dark)
    },
    tween(140),
    label = "fill",
  )
  val scale by animateFloatAsState(if (pressed) 0.97f else 1f, tween(160, easing = SmartRecommendationSpec.Ease), label = "scale")
  Row(
    modifier
      .clickable(source, indication = null, role = Role.Button, onClick = onClick)
      .graphicsLayer {
        scaleX = scale
        scaleY = scale
      }
      .then(if (focused) Modifier.focusRing(SmartRecommendationSpec.focus(t).resolve(dark), radius) else Modifier)
      .sbShadow(if (primary) emptyList() else (if (pressed) SmartRecommendationSpec.shadowHover(t) else SmartRecommendationSpec.shadow(t)).resolve(dark), shape)
      .background(fill, shape)
      .heightIn(min = SmartRecommendationSpec.metrics(t.shape).button)
      .padding(start = if (icon != null) 12.dp else 14.dp, end = 14.dp),
    horizontalArrangement = Arrangement.spacedBy(6.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    if (icon != null) {
      Image(rememberVectorPainter(icon), null, Modifier.size(16.dp), colorFilter = ColorFilter.tint(SmartRecommendationSpec.icon(t).resolve(dark)))
    }
    BasicText(
      label,
      style = SBText.Footnote.style(t, (if (primary) SmartRecommendationSpec.onSolid(t) else SmartRecommendationSpec.strong(t)).resolve(dark), FontWeight.Medium),
      maxLines = 1,
      softWrap = false,
      overflow = TextOverflow.Ellipsis,
    )
  }
}

/** Accepted: a minimal green fill in the place of the button, announced politely */
@Composable
private fun Accepted(label: String, modifier: Modifier) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val ok = SmartRecommendationSpec.ok(t).resolve(dark)
  Row(
    modifier
      .semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite }
      .swapIn(LocalStylebaseMotion.current, 300)
      .background(SmartRecommendationSpec.okBg(t).resolve(dark), RoundedCornerShape(t.shape.radius - 1.dp))
      .heightIn(min = SmartRecommendationSpec.metrics(t.shape).button)
      .padding(start = 12.dp, end = 14.dp),
    horizontalArrangement = Arrangement.spacedBy(6.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Image(rememberVectorPainter(CheckIcon), null, Modifier.size(16.dp), colorFilter = ColorFilter.tint(ok))
    BasicText(
      "$label accepted",
      style = SBText.Footnote.style(t, ok, FontWeight.Medium),
      maxLines = 1,
      softWrap = false,
      overflow = TextOverflow.Ellipsis,
    )
  }
}

/**
 * The signal and the actions on one row (the signal at the start, the actions at the end, both centred), or, when
 * they don't fit, the actions on a row of their own under it, 8 below, still at the end – the web's wrapping flex row.
 */
@Composable
private fun Foot(modifier: Modifier, content: @Composable () -> Unit) {
  Layout(content, modifier) { measurables, constraints ->
    val gapX = 10.dp.roundToPx()
    val gapY = 8.dp.roundToPx()
    val free = constraints.copy(minWidth = 0, minHeight = 0)
    val signal = measurables[0].measure(free)
    val wanted = measurables[1].maxIntrinsicWidth(Int.MAX_VALUE)
    val oneRow = signal.width + gapX + wanted <= constraints.maxWidth
    val actions = measurables[1].measure(
      if (oneRow) free.copy(maxWidth = constraints.maxWidth - signal.width - gapX) else free,
    )
    val w = constraints.maxWidth
    if (oneRow) {
      val h = max(constraints.minHeight, max(signal.height, actions.height))
      layout(w, h) {
        signal.placeRelative(0, (h - signal.height) / 2)
        actions.placeRelative(w - actions.width, (h - actions.height) / 2)
      }
    } else {
      val h = max(constraints.minHeight, signal.height + gapY + actions.height)
      layout(w, h) {
        signal.placeRelative(0, 0)
        actions.placeRelative(w - actions.width, signal.height + gapY)
      }
    }
  }
}

/** A part that has just changed fades in from 2 below, the web's ui-src-swap; at rest without motion */
@Composable
private fun Modifier.swapIn(motion: Boolean, duration: Int): Modifier {
  val p = remember { Animatable(if (motion) 0f else 1f) }
  LaunchedEffect(Unit) { p.animateTo(1f, tween(duration, easing = SmartRecommendationSpec.Ease)) }
  return graphicsLayer {
    alpha = p.value
    translationY = (1f - p.value) * 2.dp.toPx()
  }
}

/** The keyboard focus ring inside a full-width row, which has no room around it */
private fun Modifier.insideRing(color: Color): Modifier = drawBehind {
  val w = 2.dp.toPx()
  drawRect(color, Offset(w / 2, w / 2), Size(size.width - w, size.height - w), style = androidx.compose.ui.graphics.drawscope.Stroke(w))
}

/** `**bold**` set in medium weight and the ink color, as the web's <strong> */
private fun strong(text: String, ink: Color): AnnotatedString = buildAnnotatedString {
  text.split("**").forEachIndexed { i, part ->
    if (i % 2 == 1) withStyle(SpanStyle(fontWeight = FontWeight.Medium, color = ink)) { append(part) } else append(part)
  }
}

private val signalText = listOf("No signal", "Weak signal", "Good signal", "Strong signal")

/** Any signal outside 0–3 is read as the nearest valid level */
private fun level(s: Int): Int = s.coerceIn(0, 3)

/** "Incremental sync" → "incremental sync", but "AWS backup" and "S3 sync" keep their capitals */
private fun lowerFirst(s: String): String =
  if (s.length > 1 && s[0].isUpperCase() && s[1].isLowerCase()) s[0].lowercase() + s.substring(1) else s

/** The assistant mark: a solid sparkle with a small one beside it */
private val SparkMark = svgIcon("Spark", 16f, listOf(
  "M6.5 2.2c.2 0 .36.14.4.33.53 2.6 1.4 3.48 4 4.02a.4.4 0 0 1 0 .79c-2.6.53-3.47 1.4-4 4a.4.4 0 0 1-.8 0c-.53-2.6-1.4-3.47-4-4a.4.4 0 0 1 0-.79c2.6-.54 3.47-1.42 4-4.02a.4.4 0 0 1 .4-.33Z",
  "M12 9.6c.12 0 .22.08.25.2.28 1.3.72 1.75 2.03 2.03a.25.25 0 0 1 0 .49c-1.31.28-1.75.72-2.03 2.03a.25.25 0 0 1-.5 0c-.28-1.31-.72-1.75-2.03-2.03a.25.25 0 0 1 0-.49c1.31-.28 1.75-.73 2.03-2.03a.25.25 0 0 1 .25-.2Z",
))
private val ChevronIcon = svgIcon("Chevron", 16f, listOf("m4.5 6.25 3.5 3.5 3.5-3.5"), width = 1.1f)
private val AlternativesIcon = svgIcon("Alternatives", 16f, listOf("M5 12.5v-9M2.75 5.75 5 3.5l2.25 2.25M11 3.5v9M8.75 10.25 11 12.5l2.25-2.25"), width = 1.1f)
private val UndoIcon = svgIcon("Undo", 16f, listOf("M3.5 6.5h6.25a2.75 2.75 0 0 1 0 5.5H8M5.75 4.25 3.5 6.5l2.25 2.25"), width = 1.1f)
private val CheckIcon = svgIcon("Check", 16f, listOf("m3.5 8.5 3 3 6-7"), width = 1.1f)
