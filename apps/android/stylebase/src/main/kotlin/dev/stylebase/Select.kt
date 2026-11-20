package dev.stylebase

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.PressInteraction
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.layout.boundsInParent
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.PopupPositionProvider
import kotlin.math.max
import kotlin.math.min

/** One choice of a [Select]: a [label], an optional quiet second line and 16dp [icon]; a [disabled] one shows but can't be picked */
data class SelectOption(
  val value: String,
  val label: String,
  val description: String? = null,
  val icon: ImageVector? = null,
  val disabled: Boolean = false,
)

/**
 * Pick one option from a list: a field in the Text Field's look – a [label] above ("Optional" beside it when
 * [optional]), a [hint] under it or the [error] in its place with a red edge – that opens a list under it, or above
 * when there is no room below, at least as wide as the field. The chosen option shows a check and medium weight, and
 * a soft highlight glides to the option you press. Picking one closes the list and calls [onChange] when the value
 * changes; Back or a tap outside closes it.
 *
 * TalkBack reads the field as a dropdown list with its label (or [accessibilityLabel], which names it when there is no
 * visible label and wins over the label), value and expanded state; the options are selectable, in a group.
 */
@Composable
fun Select(
  options: List<SelectOption>,
  value: String?,
  onChange: (String) -> Unit,
  modifier: Modifier = Modifier,
  label: String? = null,
  placeholder: String = "Choose…",
  hint: String? = null,
  error: String? = null,
  optional: Boolean = false,
  size: SelectSpec.Size = SelectSpec.Size.Md,
  enabled: Boolean = true,
  accessibilityLabel: String? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val m = SelectSpec.metrics(size, t.shape)
  val shape = RoundedCornerShape(m.radius)
  val chosen = options.firstOrNull { it.value == value }
  val invalid = !error.isNullOrEmpty()
  val message = if (invalid) error else hint?.takeIf { it.isNotEmpty() }
  var open by remember { mutableStateOf(false) }
  if (!enabled && open) open = false
  val source = remember { MutableInteractionSource() }
  val focused by source.collectIsFocusedAsState()

  val shadow = when {
    !enabled -> SBShadowSet(
      listOf(SBShadow(0f, 0f, 0f, 0.5f, rgba(0, 0, 0, 0.06f))),
      listOf(SBShadow(0f, 0f, 0f, 0.5f, rgba(0, 0, 0, 0.06f))),
    )
    open -> SelectSpec.shadowOpen(t)
    invalid -> {
      val edge = SelectSpec.dangerEdge(t)
      SBShadowSet(
        listOf(SBShadow(0f, 0f, 0f, 1f, edge.light), SBShadow(0f, 1f, 2f, 0f, rgba(0, 0, 0, 0.05f))),
        listOf(SBShadow(0f, 0f, 0f, 1f, edge.dark), SBShadow(0f, 1f, 2f, 0f, rgba(0, 0, 0, 0.05f))),
      )
    }
    else -> SelectSpec.shadow(t)
  }.resolve(dark)
  val fill by animateColorAsState(
    (if (enabled) SelectSpec.surface(t) else SelectSpec.readonly(t)).resolve(dark),
    tween(SBMotion.Fast),
    label = "fill",
  )
  val turn by animateFloatAsState(if (open) 180f else 0f, if (motion) tween(240, easing = SelectSpec.Ease) else snap(), label = "chevron")

  val ink = SelectSpec.ink(t).resolve(dark)
  val subtle = SelectSpec.subtle(t).resolve(dark)
  val iconInk = SelectSpec.icon(t).resolve(dark)
  var fieldWidth by remember { mutableIntStateOf(0) }

  Column(modifier.graphicsLayer { alpha = if (enabled) 1f else 0.55f }, verticalArrangement = Arrangement.spacedBy(6.dp)) {
    if (label != null) {
      Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        BasicText(
          label,
          // The field says its label; this is only what you see
          Modifier.weight(1f, fill = false).alignByBaseline().clearAndSetSemantics {},
          style = SBText.Footnote.style(t, SelectSpec.title(t).resolve(dark), FontWeight.Medium),
        )
        if (optional) BasicText("Optional", Modifier.alignByBaseline(), style = SBText.Caption.style(t, subtle))
      }
    }
    Box(Modifier.fillMaxWidth().onPlaced { fieldWidth = it.size.width }) {
      Row(
        Modifier
          .fillMaxWidth()
          .semantics(mergeDescendants = true) {
            role = Role.DropdownList
            (accessibilityLabel ?: label)?.let { contentDescription = it }
            stateDescription = if (open) "Expanded" else "Collapsed"
            if (invalid) error(error!!)
            if (enabled) {
              if (open) collapse { open = false; true } else expand { open = true; true }
            }
          }
          .clickable(source, indication = null, enabled = enabled, role = Role.DropdownList) { if (options.isNotEmpty()) open = !open }
          .then(if (focused) Modifier.focusRing(SelectSpec.focus(t).resolve(dark), m.radius) else Modifier)
          .sbShadow(shadow, shape)
          .background(fill, shape)
          .heightIn(min = m.height)
          .padding(start = m.paddingX, end = m.paddingX - 2.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        if (chosen?.icon != null) {
          Image(rememberVectorPainter(chosen.icon), contentDescription = null, Modifier.size(16.dp), colorFilter = ColorFilter.tint(iconInk))
        }
        BasicText(
          chosen?.label ?: placeholder,
          Modifier.weight(1f),
          style = m.text.style(t, if (chosen != null) ink else SelectSpec.faint(t).resolve(dark)),
          maxLines = 1,
          softWrap = false,
          overflow = TextOverflow.Ellipsis,
        )
        Box(Modifier.size(16.dp).graphicsLayer { rotationZ = turn }, contentAlignment = Alignment.Center) {
          Image(rememberVectorPainter(ChevronDown), contentDescription = null, Modifier.size(14.dp), colorFilter = ColorFilter.tint(iconInk))
        }
      }
      if (open) {
        val density = LocalDensity.current
        val placement = remember { MenuPlacement().apply { originX = 0.5f } }
        val provider = remember(density) { SelectPosition(density, placement) }
        MenuPopup(provider, placement, onDismissRequest = { open = false }) { outside ->
          SelectList(
            options,
            value,
            onPick = {
              open = false
              if (it.value != value) onChange(it.value)
            },
            modifier = outside
              .width(with(density) { maxOf(fieldWidth.toDp(), 180.dp) })
              .heightIn(max = placement.maxHeight ?: 288.dp)
              .menuEntrance(placement, 200, 0.98f, 4.dp),
          )
        }
      }
    }
    if (message != null) {
      BasicText(
        message,
        // An error is announced once, as the field's error, not again as text
        Modifier.fillMaxWidth().messageIn(if (invalid) "error" else "hint").then(if (invalid) Modifier.clearAndSetSemantics {} else Modifier),
        style = SBText.Caption.style(t, if (invalid) SelectSpec.danger(t).resolve(dark) else subtle),
      )
    }
  }
}

/** The open list: a white card with the options, the highlight on the chosen one (or the first) until you press another */
@Composable
private fun SelectList(options: List<SelectOption>, value: String?, onPick: (SelectOption) -> Unit, modifier: Modifier) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val shape = RoundedCornerShape(10.dp)
  val rowShape = RoundedCornerShape(6.dp)
  val glow = remember {
    MenuGlow().apply {
      at = options.indexOfFirst { it.value == value && !it.disabled }.takeIf { it >= 0 } ?: options.indexOfFirst { !it.disabled }.takeIf { it >= 0 }
    }
  }

  Column(
    modifier
      .sbShadow(SelectSpec.shadowMenu(t).resolve(dark), shape)
      .background(SelectSpec.menu(t).resolve(dark), shape)
      .clip(shape)
      .verticalScroll(rememberScrollState())
      .padding(4.dp)
      .menuGlow(glow, SelectSpec.glow(t).resolve(dark), 6.dp)
      .selectableGroup(),
  ) {
    options.forEachIndexed { i, o ->
      OptionRow(o.label, o.value == value, o.disabled, i, glow, rowShape, description = o.description, icon = o.icon) { onPick(o) }
    }
  }
}

/**
 * One option of a list that picks (Select's, Combobox's): at least 48 high, the label in 15 (medium when [selected]),
 * a quiet second line and 16dp [icon], and a check 8 from the end when [selected]; dimmed and not pickable when
 * [disabled]. Pressing it moves [glow] to [index]; put it straight in the column that draws the glow.
 */
@Composable
internal fun OptionRow(
  label: String,
  selected: Boolean,
  disabled: Boolean,
  index: Int,
  glow: MenuGlow,
  shape: RoundedCornerShape,
  description: String? = null,
  icon: ImageVector? = null,
  lineHeight: TextUnit = 20.sp,
  tick: List<Offset> = SelcTick,
  tickSize: Dp = 14.dp,
  onPick: () -> Unit,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val ink = SelectSpec.ink(t).resolve(dark)
  val faint = SelectSpec.faint(t).resolve(dark)
  val source = remember { MutableInteractionSource() }
  LaunchedEffect(source, index, disabled) { source.interactions.collect { if (it is PressInteraction.Press && !disabled) glow.at = index } }
  Row(
    Modifier
      .fillMaxWidth()
      .onPlaced { glow.rows[index] = it.boundsInParent() }
      .heightIn(min = SelectSpec.metrics(SelectSpec.Size.Md, t.shape).option)
      .clip(shape)
      .selectable(selected, source, indication = null, enabled = !disabled, onClick = onPick)
      .padding(horizontal = 8.dp, vertical = 6.dp),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    if (icon != null) {
      Image(
        rememberVectorPainter(icon),
        contentDescription = null,
        Modifier.size(16.dp).graphicsLayer { alpha = if (disabled) 0.5f else 1f },
        colorFilter = ColorFilter.tint(SelectSpec.icon(t).resolve(dark)),
      )
    }
    Column(Modifier.weight(1f)) {
      BasicText(
        label,
        style = SBText.Footnote.style(t, if (disabled) faint else ink, if (selected) FontWeight.Medium else FontWeight.Normal).copy(fontSize = 15.sp, lineHeight = lineHeight),
        maxLines = 1,
        softWrap = false,
        overflow = TextOverflow.Ellipsis,
      )
      if (description != null) {
        BasicText(description, style = SBText.Caption.style(t, if (disabled) faint else SelectSpec.subtle(t).resolve(dark)), maxLines = 1, softWrap = false, overflow = TextOverflow.Ellipsis)
      }
    }
    Box(Modifier.size(16.dp), contentAlignment = Alignment.Center) {
      if (selected) DrawnTick(tick, 2f, ink, Modifier.size(tickSize))
    }
  }
}

private val ChevronDown = svgIcon("ChevronDown", 24f, listOf("m7 10 5 5 5-5"), width = 1.8f)
private val SelcTick = listOf(Offset(5f, 12.5f), Offset(9.5f, 17f), Offset(19f, 7f))

/**
 * Under the field, 4 below it, or above it when the room below is short of what the list wants (up to 160) and there
 * is more above; its start edge on the field's, kept 8 inside the window; at most 288 tall (at least 120), scrolling past that.
 */
private class SelectPosition(val density: Density, val placement: MenuPlacement) : PopupPositionProvider {
  override fun calculatePosition(anchorBounds: IntRect, windowSize: IntSize, layoutDirection: LayoutDirection, popupContentSize: IntSize): IntOffset =
    with(density) {
      val rx = placement.roomX
      val ry = placement.roomY
      val gap = 4.dp.roundToPx()
      val edge = 8.dp.roundToPx()
      val w = popupContentSize.width - 2 * rx
      val h = popupContentSize.height - 2 * ry
      val below = windowSize.height - anchorBounds.bottom - gap - edge
      val above = anchorBounds.top - gap - edge
      val want = min(h, 288.dp.roundToPx())
      val up = below < min(want, 160.dp.roundToPx()) && above > below
      val d = max(120.dp.roundToPx(), min(288.dp.roundToPx(), if (up) above else below)).toDp()
      if (placement.maxHeight != d) placement.maxHeight = d
      placement.up = up
      val start = if (layoutDirection == LayoutDirection.Ltr) anchorBounds.left else anchorBounds.right - w
      val x = start.coerceIn(edge, max(edge, windowSize.width - w - edge))
      val y = if (up) anchorBounds.top - gap - h else anchorBounds.bottom + gap
      IntOffset(x - rx, y - ry)
    }
}
