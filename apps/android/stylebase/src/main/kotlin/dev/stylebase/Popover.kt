package dev.stylebase

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.heightIn
import androidx.compose.ui.layout.layout
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.PopupPositionProvider
import kotlin.math.max
import kotlin.math.min

/**
 * A small card of content next to its trigger, in the Stylebase look: a white card with a soft drop, an optional
 * [title] and quiet [description], then [content]. Put it in a Box with the trigger, as with [DropdownMenu].
 *
 * It opens on [side] of the trigger, [offset] from it, its [align] edge on the trigger's (Start: the start edge, or
 * the top beside it), and flips side and edge to stay on screen; beside the trigger with no room either way it goes
 * under or over. [width] fixes its width; without it the card fits its content up to 360. Back or a tap outside calls
 * [onDismissRequest]. TalkBack's focus goes to its first control (or its title) on open and back to the trigger on close.
 */
@Composable
fun Popover(
  expanded: Boolean,
  onDismissRequest: () -> Unit,
  modifier: Modifier = Modifier,
  title: String? = null,
  description: String? = null,
  side: PopoverSpec.Side = PopoverSpec.Side.Bottom,
  align: PopoverSpec.Align = PopoverSpec.Align.Start,
  offset: Dp = 6.dp,
  width: Dp? = null,
  content: @Composable ColumnScope.() -> Unit,
) {
  // Back to where TalkBack was (the trigger) once it closes
  val back = rememberSBFocusReturn()
  var was by remember { mutableStateOf(false) }
  if (expanded != was) {
    if (expanded) back.capture()
    was = expanded
  }
  DisposableEffect(expanded) { onDispose { if (expanded) back.restore() } }
  if (!expanded) return

  val density = LocalDensity.current
  val placement = remember { MenuPlacement() }
  val fit = remember { PopoverFit(side, align) }
  val provider = remember(side, align, offset, density) { PopoverPosition(density, side, align, offset, placement, fit) }
  MenuPopup(provider, placement, onDismissRequest) { outside ->
    // TalkBack's focus on the first control inside, or on the title (the card when it has none), as the web does
    val focus = rememberSBFocusTarget()
    val head = rememberSBFocusTarget()
    LaunchedEffect(Unit) { (if (title.isNullOrEmpty() && description.isNullOrEmpty()) focus else head).requestFirstControl(focus) }
    PopoverCard(
      title,
      description,
      width,
      modifier
        .then(outside)
        // Never wider than the window less 8 on each side
        .layout { m, c ->
          val cap = max(0, c.maxWidth - 16.dp.roundToPx())
          val p = m.measure(c.copy(maxWidth = min(c.maxWidth, cap), minWidth = min(c.minWidth, cap)))
          layout(p.width, p.height) { p.place(0, 0) }
        }
        .heightIn(max = placement.maxHeight ?: Dp.Unspecified)
        .popoverEntrance(fit),
      focus,
      head,
      content,
    )
  }
}

/** The open card, as the popover draws it – the snapshot tests draw it on its own, since a popup isn't in the capture */
@Composable
internal fun PopoverCard(
  title: String?,
  description: String?,
  width: Dp?,
  modifier: Modifier = Modifier,
  focus: SBFocusTarget? = null,
  head: SBFocusTarget? = null,
  content: @Composable ColumnScope.() -> Unit,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = PopoverSpec.metrics(t.shape)
  val shape = RoundedCornerShape(m.radius)
  Column(
    modifier
      .sbShadow(PopoverSpec.shadow(t).resolve(dark), shape)
      .background(PopoverSpec.surface(t).resolve(dark), shape)
      .then(if (width != null) Modifier.width(width) else Modifier.widthIn(max = 360.dp).width(IntrinsicSize.Max))
      .semantics {
        isTraversalGroup = true
        if (title != null) paneTitle = title
      }
      .then(if (focus != null) Modifier.sbFocusTarget(focus) else Modifier)
      .verticalScroll(rememberScrollState())
      .padding(m.padding),
  ) {
    if (!title.isNullOrEmpty() || !description.isNullOrEmpty()) {
      Column(
        Modifier
          .semantics(mergeDescendants = true) { if (!title.isNullOrEmpty()) heading() }
          .then(if (head != null) Modifier.sbFocusTarget(head) else Modifier),
        verticalArrangement = Arrangement.spacedBy(2.dp),
      ) {
        if (!title.isNullOrEmpty()) {
          BasicText(title, style = m.text.style(t, PopoverSpec.strong(t).resolve(dark), FontWeight.Medium))
        }
        if (!description.isNullOrEmpty()) {
          // 13/18 on touch
          BasicText(
            description,
            style = m.text.style(t, PopoverSpec.muted(t).resolve(dark)).copy(fontSize = 13.sp, lineHeight = 18.sp),
          )
        }
      }
    }
    Column(Modifier.padding(top = if (!title.isNullOrEmpty() || !description.isNullOrEmpty()) m.headGap else 0.dp)) { content() }
  }
}

/** The body text of a popover: the card's 15/22 in its ink */
@Composable
internal fun PopoverText(text: String, modifier: Modifier = Modifier) {
  val t = StylebaseTheme.current
  BasicText(text, modifier, style = PopoverSpec.metrics(t.shape).text.style(t, PopoverSpec.ink(t).resolve(t.isDark)))
}

/** The side and edge the card landed on, for its entrance */
private class PopoverFit(side: PopoverSpec.Side, align: PopoverSpec.Align) {
  var side by mutableStateOf(side)
  var align by mutableStateOf(align)
  var rtl = false
}

/** Fades in from 0.96, 4 toward the trigger, out of the corner it is attached to, over 220ms; at rest without motion */
@Composable
private fun Modifier.popoverEntrance(fit: PopoverFit): Modifier {
  val p = rememberEntrance(220)
  return graphicsLayer {
    val rest = 1f - p.value
    alpha = p.value
    val s = 0.96f + 0.04f * p.value
    scaleX = s
    scaleY = s
    val shift = 4.dp.toPx() * rest
    val along = when (fit.align) {
      PopoverSpec.Align.Start -> 0f
      PopoverSpec.Align.Center -> 0.5f
      PopoverSpec.Align.End -> 1f
    }
    when (fit.side) {
      PopoverSpec.Side.Bottom -> { translationY = -shift; transformOrigin = TransformOrigin(if (fit.rtl) 1f - along else along, 0f) }
      PopoverSpec.Side.Top -> { translationY = shift; transformOrigin = TransformOrigin(if (fit.rtl) 1f - along else along, 1f) }
      PopoverSpec.Side.Right -> { translationX = -shift; transformOrigin = TransformOrigin(0f, along) }
      PopoverSpec.Side.Left -> { translationX = shift; transformOrigin = TransformOrigin(1f, along) }
    }
  }
}

/**
 * The web's placing: the preferred side, or the opposite one when that has more room; beside the trigger with no room
 * either way, under or over it. The edge it lines up with switches when it would stick out. 8 from the window's edges.
 * Bottom and top line up by the start edge (the right one in right-to-left); right and left are the screen's sides.
 */
private class PopoverPosition(
  val density: Density,
  val side: PopoverSpec.Side,
  val align: PopoverSpec.Align,
  val offset: Dp,
  val placement: MenuPlacement,
  val fit: PopoverFit,
) : PopupPositionProvider {
  override fun calculatePosition(anchorBounds: IntRect, windowSize: IntSize, layoutDirection: LayoutDirection, popupContentSize: IntSize): IntOffset =
    with(density) {
      val rx = placement.roomX
      val ry = placement.roomY
      val gap = offset.roundToPx()
      val pad = 8.dp.roundToPx()
      val w = popupContentSize.width - 2 * rx
      val h = popupContentSize.height - 2 * ry
      val r = anchorBounds
      val room = mapOf(
        PopoverSpec.Side.Bottom to windowSize.height - r.bottom - gap - pad,
        PopoverSpec.Side.Top to r.top - gap - pad,
        PopoverSpec.Side.Right to windowSize.width - r.right - gap - pad,
        PopoverSpec.Side.Left to r.left - gap - pad,
      )
      val flip = mapOf(
        PopoverSpec.Side.Bottom to PopoverSpec.Side.Top,
        PopoverSpec.Side.Top to PopoverSpec.Side.Bottom,
        PopoverSpec.Side.Right to PopoverSpec.Side.Left,
        PopoverSpec.Side.Left to PopoverSpec.Side.Right,
      )
      val vertical = { s: PopoverSpec.Side -> s == PopoverSpec.Side.Bottom || s == PopoverSpec.Side.Top }
      var s = side
      if (room.getValue(s) < (if (vertical(s)) h else w) && room.getValue(flip.getValue(s)) > room.getValue(s)) s = flip.getValue(s)
      if (!vertical(s) && room.getValue(s) < w) s = if (room.getValue(PopoverSpec.Side.Bottom) >= room.getValue(PopoverSpec.Side.Top)) PopoverSpec.Side.Bottom else PopoverSpec.Side.Top

      // Along the trigger: start and end are logical across it, top and bottom beside it
      val rtl = layoutDirection == LayoutDirection.Rtl && vertical(s)
      val lo = if (vertical(s)) r.left else r.top
      val hi = if (vertical(s)) r.right else r.bottom
      val size = if (vertical(s)) w else h
      val max = if (vertical(s)) windowSize.width else windowSize.height
      // Start in right-to-left lines up the right edges
      val startAt = { a: PopoverSpec.Align ->
        when (a) {
          PopoverSpec.Align.Center -> lo + (hi - lo) / 2 - size / 2
          PopoverSpec.Align.Start -> if (rtl) hi - size else lo
          PopoverSpec.Align.End -> if (rtl) lo else hi - size
        }
      }
      val fits = { x: Int -> x >= pad && x + size <= max - pad }
      var a = align
      if (a != PopoverSpec.Align.Center) {
        val other = if (a == PopoverSpec.Align.Start) PopoverSpec.Align.End else PopoverSpec.Align.Start
        if (!fits(startAt(a)) && fits(startAt(other))) a = other
      }
      val along = startAt(a).coerceIn(pad, max(pad, max - pad - size))
      val (x, y) = when (s) {
        PopoverSpec.Side.Bottom -> along to r.bottom + gap
        PopoverSpec.Side.Top -> along to r.top - gap - h
        PopoverSpec.Side.Right -> r.right + gap to along
        PopoverSpec.Side.Left -> r.left - gap - w to along
      }
      // Never taller than the room on the side it opens on – it scrolls instead
      val tall = if (vertical(s)) room.getValue(s) else windowSize.height - 2 * pad
      val d = max(120.dp.roundToPx(), tall).toDp()
      if (placement.maxHeight != d) placement.maxHeight = d
      fit.side = s
      fit.align = a
      fit.rtl = rtl
      IntOffset(x - rx, y - ry)
    }
}
