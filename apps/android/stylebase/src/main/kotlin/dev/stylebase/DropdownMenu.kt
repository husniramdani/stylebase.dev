package dev.stylebase

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.AnimationVector1D
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.PressInteraction
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathMeasure
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.boundsInParent
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupPositionProvider
import androidx.compose.ui.window.PopupProperties
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.launch
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * One row of a [DropdownMenu]. [checked] makes it a choice with a check (true or false; leave it null for a plain
 * action). [divider] draws a line above it. [keepOpen] leaves the menu open after the pick, for choices you tick
 * several of. [submenu] items open in a small menu to the side.
 */
data class MenuItem(
  val label: String,
  val onClick: () -> Unit = {},
  val description: String? = null,
  val icon: ImageVector? = null,
  val checked: Boolean? = null,
  val danger: Boolean = false,
  val shortcut: String? = null,
  val divider: Boolean = false,
  val disabled: Boolean = false,
  val keepOpen: Boolean = false,
  val submenu: List<MenuItem> = emptyList(),
)

/**
 * A menu of actions or choices in the Stylebase look: a white card with a soft drop, rows with an icon, a quiet second
 * line, a shortcut, red rows for what can't be undone, checks for choices and submenus that open to the side. A soft
 * highlight glides to the row you press.
 *
 * Put it in a Box with its trigger: it opens under the trigger ([side] Top: above it), its start edge on the
 * trigger's ([align] End: the end edges line up), and flips to whichever side has room. A pick closes it unless the
 * item says [MenuItem.keepOpen]; Back or a tap outside calls [onDismissRequest]. [empty] shows when there are no items
 * ("Nothing here yet" when null).
 */
@Composable
fun DropdownMenu(
  items: List<MenuItem>,
  expanded: Boolean,
  onDismissRequest: () -> Unit,
  modifier: Modifier = Modifier,
  title: String? = null,
  align: DropdownMenuSpec.Align = DropdownMenuSpec.Align.Start,
  side: DropdownMenuSpec.Side = DropdownMenuSpec.Side.Bottom,
  empty: String? = null,
) {
  if (!expanded) return
  val density = LocalDensity.current
  val placement = remember { MenuPlacement() }
  val provider = remember(align, side, density) { DropdownPosition(density, align, side, placement) }
  MenuPopup(provider, placement, onDismissRequest) { outside ->
    DropdownMenuPanel(
      items,
      title,
      empty ?: "Nothing here yet",
      onPick = { item ->
        item.onClick()
        if (!item.keepOpen) onDismissRequest()
      },
      onClose = onDismissRequest,
      modifier = modifier.then(outside).heightIn(max = placement.maxHeight ?: Dp.Unspecified).menuEntrance(placement, 220, 0.96f, 4.dp),
    )
  }
}

/** The open panel's content, as the menu draws it – the snapshot tests draw it on its own, since a popup isn't in the capture */
@Composable
internal fun DropdownMenuPanel(
  items: List<MenuItem>,
  title: String?,
  empty: String,
  onPick: (MenuItem) -> Unit,
  modifier: Modifier = Modifier,
  onClose: () -> Unit = {},
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = DropdownMenuSpec.metrics(t.shape)
  val shape = RoundedCornerShape(m.radius)
  val rowShape = RoundedCornerShape(m.rowRadius)
  val faint = DropdownMenuSpec.faint(t).resolve(dark)
  val glow = remember { MenuGlow() }
  var open by remember { mutableStateOf<Int?>(null) }

  Column(
    modifier
      .sbShadow(DropdownMenuSpec.shadow(t).resolve(dark), shape)
      .background(DropdownMenuSpec.surface(t).resolve(dark), shape)
      .widthIn(min = m.minWidth, max = 320.dp)
      .width(IntrinsicSize.Max)
      .padding(4.dp),
  ) {
    if (title != null) {
      BasicText(
        title,
        Modifier.padding(start = 10.dp, top = 6.dp, end = 10.dp, bottom = 4.dp).semantics { heading() },
        style = SBText.Caption.style(t, faint, FontWeight.Medium),
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
    }
    val danger = items.getOrNull(glow.at ?: -1)?.danger == true
    Column(
      Modifier
        .weight(1f, fill = false)
        .fillMaxWidth()
        .verticalScroll(rememberScrollState())
        .menuGlow(glow, (if (danger) DropdownMenuSpec.dangerGlow(t) else DropdownMenuSpec.glow(t)).resolve(dark), m.rowRadius),
      verticalArrangement = Arrangement.spacedBy(1.dp),
    ) {
      if (items.isEmpty()) {
        BasicText(empty, Modifier.padding(horizontal = 8.dp, vertical = 6.dp), style = SBText.Footnote.style(t, faint))
      }
      items.forEachIndexed { i, item ->
        if (item.divider && i > 0) {
          Box(
            Modifier
              .padding(horizontal = 6.dp, vertical = 4.dp)
              .fillMaxWidth()
              .height(1.dp)
              .background(DropdownMenuSpec.line(t).resolve(dark)),
          )
        }
        MenuRow(
          item,
          rowShape,
          active = glow.at == i,
          subOpen = open == i,
          onPress = { glow.at = i },
          onClick = {
            if (item.submenu.isNotEmpty()) open = if (open == i) null else i else onPick(item)
          },
          modifier = Modifier.onPlaced { glow.rows[i] = it.boundsInParent() },
        ) {
          // The submenu sits in its own popup beside this row; its picks go to the same place. It doesn't take the
          // focus, so a tap outside it reaches the menu's popup and closes the whole menu, as on the web
          val density = LocalDensity.current
          val placement = remember { MenuPlacement() }
          val provider = remember(density) { SubmenuPosition(density, placement) }
          MenuPopup(provider, placement, onDismissRequest = { open = null }, focusable = false, onTapOutside = onClose) { outside ->
            DropdownMenuPanel(
              item.submenu,
              title = null,
              empty = empty,
              onPick = onPick,
              onClose = onClose,
              modifier = outside.heightIn(max = placement.maxHeight ?: Dp.Unspecified).menuEntrance(placement, 160, 0.98f, 0.dp),
            )
          }
        }
      }
    }
  }
}

@Composable
private fun MenuRow(
  item: MenuItem,
  shape: RoundedCornerShape,
  active: Boolean,
  subOpen: Boolean,
  onPress: () -> Unit,
  onClick: () -> Unit,
  modifier: Modifier,
  submenu: @Composable () -> Unit,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val source = remember { MutableInteractionSource() }
  LaunchedEffect(source) { source.interactions.collect { if (it is PressInteraction.Press) onPress() } }
  val choice = item.checked != null && item.submenu.isEmpty()
  val rich = item.description != null
  val ink = DropdownMenuSpec.ink(t).resolve(dark)
  val faint = DropdownMenuSpec.faint(t).resolve(dark)
  val text by animateColorAsState(
    when {
      item.disabled -> faint
      item.danger -> DropdownMenuSpec.danger(t).resolve(dark)
      (choice && item.checked == true) || active || subOpen -> ink
      else -> DropdownMenuSpec.text(t).resolve(dark)
    },
    tween(120),
    label = "text",
  )
  val iconColor by animateColorAsState(
    when {
      item.disabled -> DropdownMenuSpec.icon(t).resolve(dark).opacity(0.5f)
      item.danger -> DropdownMenuSpec.danger(t).resolve(dark)
      active || subOpen -> ink
      else -> DropdownMenuSpec.icon(t).resolve(dark)
    },
    tween(120),
    label = "icon",
  )

  val interaction = when {
    item.disabled -> Modifier.clickable(source, indication = null, enabled = false, role = Role.Button) {}
    choice -> Modifier.toggleable(item.checked == true, source, indication = null) { onClick() }
    else -> Modifier
      .semantics { if (item.submenu.isNotEmpty()) stateDescription = if (subOpen) "Expanded" else "Collapsed" }
      .clickable(source, indication = null, role = Role.Button, onClick = onClick)
  }

  // A box around the row, so the submenu's popup takes the row as its anchor
  Box(modifier.fillMaxWidth()) {
    Row(
      Modifier
        .fillMaxWidth()
        .heightIn(min = DropdownMenuSpec.metrics(t.shape).item)
        .clip(shape)
        .then(interaction)
        .padding(horizontal = 10.dp, vertical = if (rich) 6.dp else 0.dp),
      horizontalArrangement = Arrangement.spacedBy(9.dp),
      verticalAlignment = Alignment.CenterVertically,
    ) {
      if (item.icon != null) {
        Box(Modifier.size(16.dp), contentAlignment = Alignment.Center) {
          Image(rememberVectorPainter(item.icon), contentDescription = null, Modifier.size(15.dp), colorFilter = ColorFilter.tint(iconColor))
        }
      }
      Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(1.dp)) {
        BasicText(
          item.label,
          style = SBText.Footnote.style(t, text, if (choice && item.checked == true) FontWeight.Medium else FontWeight.Normal),
          maxLines = 1,
          softWrap = false,
          overflow = TextOverflow.Ellipsis,
        )
        if (rich) {
          BasicText(item.description!!, style = SBText.Caption.style(t, faint), maxLines = 1, softWrap = false, overflow = TextOverflow.Ellipsis)
        }
      }
      if (item.shortcut != null) {
        BasicText(
          item.shortcut,
          // padding-start 16 on top of the row's 9 gap; a key combination reads left to right in any language
          Modifier.padding(start = 16.dp),
          style = SBText.Footnote.style(t, faint).copy(fontSize = 12.sp, letterSpacing = 0.04.em, textDirection = TextDirection.Ltr),
          maxLines = 1,
          softWrap = false,
        )
      }
      if (item.submenu.isNotEmpty()) {
        // › points to where the submenu opens: the end side, so it turns round in right-to-left
        val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
        Image(
          rememberVectorPainter(MoreIcon),
          contentDescription = null,
          Modifier.size(14.dp).graphicsLayer { scaleX = if (rtl) -1f else 1f },
          colorFilter = ColorFilter.tint(faint),
        )
      }
      if (choice) {
        Box(Modifier.size(14.dp), contentAlignment = Alignment.Center) {
          if (item.checked == true) DrawnTick(DmcTick, 1.8f, ink, Modifier.size(14.dp))
        }
      }
    }
    if (subOpen) submenu()
  }
}

private val MoreIcon = svgIcon("More", 24f, listOf("M9 6s6 4.42 6 6-6 6-6 6"), width = 1.5f)
private val DmcTick = listOf(Offset(5f, 14f), Offset(8.5f, 17.5f), Offset(19f, 6.5f))

// ---------- Shared with Select: the popup, its placement, the entrance, the glow and the drawn check ----------

/** Room around a panel inside its popup window, so the drop shadow isn't cut by the window's edge */
internal val ShadowRoom = 40.dp

/** What the position provider found, read by the panel: which way it opens, where it grows from, how tall it may be */
internal class MenuPlacement {
  var up by mutableStateOf(false)
  var originX by mutableStateOf(0f)
  var maxHeight by mutableStateOf<Dp?>(null)
  /** The shadow room the popup left on each side, in px: up to [ShadowRoom], less where the window is too small for it */
  var roomX = 0
  var roomY = 0
  /** The room above and under the panel: [roomY], or less on the side toward the trigger when the popup asks for that */
  var roomTop = 0
  var roomBottom = 0
}

/**
 * A popup with [ShadowRoom] around its content. [focusable] (the default), Back and a tap outside call
 * [onDismissRequest]; otherwise it leaves the focus and outside taps to the window under it, and a tap outside still
 * calls [onDismissRequest] (and goes on to the window under it) when [dismissOnClickOutside]. A tap in the shadow room
 * calls [onTapOutside]. [anchorRoom] caps the room on the side toward the trigger, so the popup's window doesn't
 * cover the trigger (the panel says which side that is through [MenuPlacement.up]). [content] gets a modifier for its
 * panel that tells the popup where the panel is.
 */
@Composable
internal fun MenuPopup(
  provider: PopupPositionProvider,
  placement: MenuPlacement,
  onDismissRequest: () -> Unit,
  focusable: Boolean = true,
  onTapOutside: () -> Unit = onDismissRequest,
  dismissOnClickOutside: Boolean = focusable,
  anchorRoom: Dp = ShadowRoom,
  content: @Composable (Modifier) -> Unit,
) {
  Popup(
    popupPositionProvider = provider,
    onDismissRequest = onDismissRequest,
    properties = PopupProperties(focusable = focusable, dismissOnClickOutside = dismissOnClickOutside, clippingEnabled = false),
  ) {
    var panel by remember { mutableStateOf(Rect.Zero) }
    Layout(
      content = { content(Modifier.onPlaced { panel = it.boundsInRoot() }) },
      modifier = Modifier.pointerInput(Unit) { detectTapGestures { if (!panel.contains(it)) onTapOutside() } },
    ) { measurables, constraints ->
      // The panel keeps its own size; the room around it shrinks where the window has no space for it
      val p = measurables.first().measure(constraints.copy(minWidth = 0, minHeight = 0))
      val room = ShadowRoom.roundToPx()
      val rx = min(room, max(0, (constraints.maxWidth - p.width) / 2))
      val ry = min(room, max(0, (constraints.maxHeight - p.height) / 2))
      placement.roomX = rx
      placement.roomY = ry
      val near = if (anchorRoom < ShadowRoom) min(ry, anchorRoom.roundToPx()) else ry
      val top = if (near == ry || placement.up) ry else near
      val bottom = if (near == ry || !placement.up) ry else near
      placement.roomTop = top
      placement.roomBottom = bottom
      layout(p.width + 2 * rx, p.height + top + bottom) { p.place(rx, top) }
    }
  }
}

/** The panel grows in: fading, from [scale], [shift] toward the trigger, out of the corner placement found; at rest without motion */
@Composable
internal fun Modifier.menuEntrance(placement: MenuPlacement, duration: Int, scale: Float, shift: Dp): Modifier {
  val p = rememberEntrance(duration)
  return graphicsLayer {
    val rest = 1f - p.value
    alpha = p.value
    val s = scale + (1f - scale) * p.value
    scaleX = s
    scaleY = s
    translationY = shift.toPx() * rest * if (placement.up) 1f else -1f
    transformOrigin = TransformOrigin(placement.originX, if (placement.up) 1f else 0f)
  }
}

/** 0 → 1 once, over [duration] with the Stylebase ease; 1 from the start when motion is off */
@Composable
internal fun rememberEntrance(duration: Int, delay: Int = 0): Animatable<Float, AnimationVector1D> {
  val motion = LocalStylebaseMotion.current
  val p = remember { Animatable(if (motion) 0f else 1f) }
  LaunchedEffect(p) { p.animateTo(1f, tween(duration, delay, SBMotion.EaseOut)) }
  return p
}

/** The soft highlight behind the row at [at], gliding between rows (row bounds by index, in the list's coordinates) */
internal class MenuGlow {
  var at by mutableStateOf<Int?>(null)
  val rows = mutableStateMapOf<Int, Rect>()
}

@Composable
internal fun Modifier.menuGlow(glow: MenuGlow, color: Color, radius: Dp): Modifier {
  val motion = LocalStylebaseMotion.current
  val target = glow.at?.let { glow.rows[it] }
  val top = remember { Animatable(0f) }
  val height = remember { Animatable(0f) }
  val shown = remember { mutableStateOf(false) }
  LaunchedEffect(target) {
    if (target == null) {
      shown.value = false
      return@LaunchedEffect
    }
    // It appears in place, then glides from row to row over 180ms
    if (!shown.value || !motion) {
      top.snapTo(target.top)
      height.snapTo(target.height)
      shown.value = true
    } else {
      coroutineScope {
        launch { top.animateTo(target.top, tween(180, easing = SBMotion.EaseOut)) }
        launch { height.animateTo(target.height, tween(180, easing = SBMotion.EaseOut)) }
      }
    }
  }
  val fill by animateColorAsState(color, tween(120), label = "glow")
  return drawBehind {
    if (shown.value) drawRoundRect(fill, Offset(0f, top.value), Size(size.width, height.value), CornerRadius(radius.toPx()))
  }
}

/** A check that draws itself in over 280ms after 40ms, on a 24 grid scaled to the box; drawn at rest without motion */
@Composable
internal fun DrawnTick(points: List<Offset>, width: Float, color: Color, modifier: Modifier) {
  val draw = rememberEntrance(280, 40)
  Canvas(modifier.clearAndSetSemantics {}) {
    val s = size.minDimension / 24f
    val path = Path().apply {
      points.forEachIndexed { i, p -> if (i == 0) moveTo(p.x * s, p.y * s) else lineTo(p.x * s, p.y * s) }
    }
    val part = Path()
    PathMeasure().apply { setPath(path, false) }.let { it.getSegment(0f, it.length * draw.value, part, true) }
    drawPath(part, color, style = Stroke(width * s, cap = StrokeCap.Round, join = StrokeJoin.Round))
  }
}

/** Under the trigger (or above it), its start or end edge on the trigger's, flipping side and edge to stay on screen */
private class DropdownPosition(
  val density: androidx.compose.ui.unit.Density,
  val align: DropdownMenuSpec.Align,
  val side: DropdownMenuSpec.Side,
  val placement: MenuPlacement,
) : PopupPositionProvider {
  override fun calculatePosition(anchorBounds: IntRect, windowSize: IntSize, layoutDirection: LayoutDirection, popupContentSize: IntSize): IntOffset =
    with(density) {
      val rx = placement.roomX
      val ry = placement.roomY
      val gap = 6.dp.roundToPx()
      val pad = 8.dp.roundToPx()
      val w = popupContentSize.width - 2 * rx
      val h = popupContentSize.height - 2 * ry
      val below = windowSize.height - anchorBounds.bottom - gap - pad
      val above = anchorBounds.top - gap - pad
      var down = side == DropdownMenuSpec.Side.Bottom
      val preferred = if (down) below else above
      if (preferred < h && (if (down) above else below) > preferred) down = !down
      // Too tall for the room it gets, it scrolls
      setMax(placement, max(120.dp.roundToPx(), if (down) below else above))

      val ltr = layoutDirection == LayoutDirection.Ltr
      val startX = if (ltr) anchorBounds.left else anchorBounds.right - w
      val endX = if (ltr) anchorBounds.right - w else anchorBounds.left
      val fits = { x: Int -> x >= pad && x + w <= windowSize.width - pad }
      var atStart = align == DropdownMenuSpec.Align.Start
      if (!fits(if (atStart) startX else endX) && fits(if (atStart) endX else startX)) atStart = !atStart
      val x = (if (atStart) startX else endX).coerceIn(pad, max(pad, windowSize.width - pad - w))
      val y = if (down) anchorBounds.bottom + gap else anchorBounds.top - gap - h
      placement.up = !down
      placement.originX = if (atStart == ltr) 0f else 1f
      IntOffset(x - rx, y - ry)
    }

  private fun androidx.compose.ui.unit.Density.setMax(p: MenuPlacement, px: Int) {
    val d = px.toDp()
    if (p.maxHeight != d) p.maxHeight = d
  }
}

/**
 * Beside the row that opened it, toward the end side, 4 from the row with its first row level with it; on the other
 * side when that has more room, and under the row, a little indented, when neither side has room.
 */
private class SubmenuPosition(
  val density: androidx.compose.ui.unit.Density,
  val placement: MenuPlacement,
) : PopupPositionProvider {
  override fun calculatePosition(anchorBounds: IntRect, windowSize: IntSize, layoutDirection: LayoutDirection, popupContentSize: IntSize): IntOffset =
    with(density) {
      val rx = placement.roomX
      val ry = placement.roomY
      val gap = 4.dp.roundToPx()
      val pad = 8.dp.roundToPx()
      val grow = 4.dp.roundToPx()
      val r = IntRect(anchorBounds.left - grow, anchorBounds.top - grow, anchorBounds.right + grow, anchorBounds.bottom + grow)
      val w = popupContentSize.width - 2 * rx
      val h = popupContentSize.height - 2 * ry
      val ltr = layoutDirection == LayoutDirection.Ltr
      val right = windowSize.width - r.right - gap - pad
      val left = r.left - gap - pad
      var toRight = ltr
      if ((if (toRight) right else left) < w && (if (toRight) left else right) > (if (toRight) right else left)) toRight = !toRight
      val x: Int
      var y: Int
      if ((if (toRight) right else left) < w) {
        // No room beside it: under the row, indented 16
        y = r.bottom - 2.dp.roundToPx()
        val indented = if (ltr) r.left + 16.dp.roundToPx() else r.right - 16.dp.roundToPx() - w
        x = indented.coerceIn(pad, max(pad, windowSize.width - pad - w))
        val d = max(120.dp.roundToPx(), windowSize.height - y - pad).toDp()
        if (placement.maxHeight != d) placement.maxHeight = d
        placement.originX = if (ltr) 0f else 1f
      } else {
        x = if (toRight) r.right + gap else r.left - gap - w
        y = r.top
        if (y + h > windowSize.height - pad) y = max(pad, windowSize.height - pad - h)
        if (y < pad) y = pad
        val d = (windowSize.height - 2 * pad).toDp()
        if (placement.maxHeight != d) placement.maxHeight = d
        placement.originX = if (toRight) 0f else 1f
      }
      placement.up = false
      IntOffset(x - rx, y - ry)
    }
}
