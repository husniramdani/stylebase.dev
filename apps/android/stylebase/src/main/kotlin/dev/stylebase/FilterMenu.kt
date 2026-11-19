package dev.stylebase

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.PressInteraction
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.SubcomposeLayout
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** One choice in a [FilterGroup] */
data class FilterOption(val id: String, val label: String)

/** A foldable group of options; [chipPrefix] goes in front of the option on its chip, e.g. "Score: " → "Score: 80–100" */
data class FilterGroup(val id: String, val label: String, val options: List<FilterOption>, val chipPrefix: String? = null)

/**
 * Grouped filters with chips, in the Stylebase look: one card with the title and Clear all, the picked filters as
 * removable chips on one line ("+N" for the rest), and foldable groups that list their options as checkboxes with a
 * count of what's picked. [value] is the picked option ids per group id; [onChange] gets the whole new map.
 * [defaultOpen] lists the groups that start open (by default the first).
 */
@Composable
fun FilterMenu(
  groups: List<FilterGroup>,
  value: Map<String, List<String>>,
  onChange: (Map<String, List<String>>) -> Unit,
  modifier: Modifier = Modifier,
  title: String = "Filters",
  defaultOpen: List<String>? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val m = FilterMenuSpec.metrics(t.shape)
  var open by remember { mutableStateOf(defaultOpen?.toSet() ?: groups.take(1).map { it.id }.toSet()) }
  val glow = remember { MenuGlow() }
  val spots = remember { RowSpots(glow) }
  // Where TalkBack's focus goes when the control it was on goes away (Clear all turning off, a chip's ×): the row
  // touched last, or the first group, as the web hands the focus to the list's tab stop
  val listTarget = rememberSBFocusTarget()
  var lastRow by remember { mutableStateOf<Int?>(null) }

  fun pickedIn(g: String) = value[g].orEmpty()
  fun toggle(g: String, o: String) {
    val cur = pickedIn(g)
    onChange(value + (g to if (o in cur) cur.filter { it != o } else cur + o))
  }

  // One chip per picked option, in the order of the groups and their options
  val chips = groups.flatMap { g -> g.options.filter { it.id in pickedIn(g.id) }.distinctBy { it.id }.map { o -> FilterChip(g, o, (g.chipPrefix ?: "") + o.label) } }
  val shape = RoundedCornerShape(m.radius)
  val ink = FilterMenuSpec.ink(t).resolve(dark)
  val line = FilterMenuSpec.line(t).resolve(dark)

  Column(
    modifier
      .widthIn(max = m.maxWidth)
      .fillMaxWidth()
      .sbShadow(FilterMenuSpec.shadow(t).resolve(dark), shape)
      .clip(shape)
      .background(t.colors.surface.resolve(dark)),
  ) {
    // The title and Clear all
    Row(
      Modifier.fillMaxWidth().padding(start = 16.dp, top = 12.dp, end = 10.dp, bottom = 8.dp),
      // justify-content: space-between with a 12 gap – the title keeps its own width
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically,
    ) {
      BasicText(
        title,
        Modifier.weight(1f, fill = false).padding(end = 12.dp),
        style = SBText.Subheadline.style(t, FilterMenuSpec.strong(t).resolve(dark), FontWeight.Medium).copy(lineHeight = 24.sp, textDirection = TextDirection.ContentOrLtr),
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
      QuietButton("Clear all", enabled = chips.isNotEmpty(), height = m.clear) {
        onChange(emptyMap())
        listTarget.request()
      }
    }

    // The picked filters on one line; the box glides to its new height as the line comes and goes
    ChipLine(
      chips,
      Modifier
        .fillMaxWidth()
        .then(if (motion) Modifier.animateContentSize(tween(320, easing = FilterMenuSpec.Ease)) else Modifier)
        .semantics { liveRegion = LiveRegionMode.Polite }
        .padding(start = 16.dp, end = 16.dp, top = if (chips.isEmpty()) 0.dp else m.chipsTop, bottom = if (chips.isEmpty()) 0.dp else 12.dp),
    ) { chip -> toggle(chip.group.id, chip.option.id); listTarget.request() }

    // The groups, under a hairline (it takes 1, as the web's 0.5 border does on screen)
    Column(
      Modifier
        .fillMaxWidth()
        .drawBehind { drawLine(line, Offset(0f, 0.25.dp.toPx()), Offset(size.width, 0.25.dp.toPx()), 0.5.dp.toPx()) }
        .padding(top = 1.dp)
        .padding(4.dp)
        .onGloballyPositioned { spots.area(it) }
        .menuGlow(glow, FilterMenuSpec.wash(t).resolve(dark), m.rowRadius),
    ) {
      groups.forEachIndexed { gi, g ->
        val isOpen = g.id in open
        val headKey = gi * 1000
        val count = pickedIn(g.id).filter { id -> g.options.any { it.id == id } }.toSet().size
        GroupHead(
          g.label,
          g.options.size,
          count,
          isOpen,
          Modifier
            .onGloballyPositioned { spots.row(headKey, it) }
            .then(if (lastRow == headKey || (gi == 0 && (lastRow == null || !spots.has(lastRow!!)))) Modifier.sbFocusTarget(listTarget) else Modifier),
          onPress = { glow.at = headKey },
        ) {
          lastRow = headKey
          open = if (isOpen) open - g.id else open + g.id
          // A glow on a row that folds away goes with it
          if (isOpen && glow.at?.let { it / 1000 == gi && it % 1000 != 0 } == true) glow.at = null
        }
        val fold = remember { MutableTransitionState(isOpen) }.apply { targetState = isOpen }
        AnimatedVisibility(
          fold,
          enter = if (motion) expandVertically(tween(320, easing = FilterMenuSpec.Ease), expandFrom = Alignment.Top) + fadeIn(tween(220)) else EnterTransition.None,
          exit = if (motion) shrinkVertically(tween(320, easing = FilterMenuSpec.Ease), shrinkTowards = Alignment.Top) + fadeOut(tween(220)) else ExitTransition.None,
        ) {
          // A long list scrolls inside the open group, so the card keeps a sane height
          Column(
            Modifier
              .fillMaxWidth()
              .semantics { isTraversalGroup = true }
              .heightIn(max = 320.dp)
              .verticalScroll(rememberScrollState())
              .padding(bottom = 4.dp),
          ) {
            g.options.forEachIndexed { oi, o ->
              val k = headKey + oi + 1
              OptionRow(
                o.label,
                checked = o.id in pickedIn(g.id),
                Modifier
                  .onGloballyPositioned { spots.row(k, it) }
                  .then(if (lastRow == k) Modifier.sbFocusTarget(listTarget) else Modifier),
                onPress = { glow.at = k },
              ) {
                lastRow = k
                toggle(g.id, o.id)
              }
            }
          }
        }
      }
    }
  }
}

private class FilterChip(val group: FilterGroup, val option: FilterOption, val label: String) {
  val key = "${group.id}\u0000${option.id}"
}

/** Row bounds for the glow, in the groups list's coordinates, kept up to date as groups fold above them */
private class RowSpots(val glow: MenuGlow) {
  private var area: LayoutCoordinates? = null
  private val rows = mutableMapOf<Int, LayoutCoordinates>()

  fun has(key: Int) = rows[key]?.isAttached == true

  fun area(c: LayoutCoordinates) {
    area = c
    rows.forEach { (k, r) -> place(k, r) }
  }

  fun row(key: Int, c: LayoutCoordinates) {
    rows[key] = c
    place(key, c)
  }

  private fun place(key: Int, c: LayoutCoordinates) {
    val a = area ?: return
    if (a.isAttached && c.isAttached) {
      val r = a.localBoundingBoxOf(c, clipBounds = false)
      if (glow.rows[key] != r) glow.rows[key] = r
    }
  }
}

/** Clear all: a quiet ghost button, faint while there is nothing to clear */
@Composable
private fun QuietButton(label: String, enabled: Boolean, height: androidx.compose.ui.unit.Dp, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val m = FilterMenuSpec.metrics(t.shape)
  val wash by animateColorAsState(if (pressed && enabled) FilterMenuSpec.wash(t).resolve(dark) else Color.Transparent, tween(160), label = "wash")
  val ink by animateColorAsState(
    when {
      !enabled -> FilterMenuSpec.faint(t)
      pressed -> FilterMenuSpec.ink(t)
      else -> FilterMenuSpec.text(t)
    }.resolve(dark),
    tween(160),
    label = "ink",
  )
  Box(
    Modifier
      .clickable(source, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
      .background(wash, RoundedCornerShape(m.rowRadius))
      .height(height)
      .padding(horizontal = 8.dp),
    contentAlignment = Alignment.Center,
  ) {
    BasicText(label, style = SBText.Footnote.style(t, ink, FontWeight.Medium), maxLines = 1)
  }
}

/** As many chips as fit on the line, then "+N" for the rest – measured before they are placed, as the web's hidden copy is */
@Composable
private fun ChipLine(chips: List<FilterChip>, modifier: Modifier, onRemove: (FilterChip) -> Unit) {
  val t = StylebaseTheme.current
  val m = FilterMenuSpec.metrics(t.shape)
  SubcomposeLayout(modifier) { c ->
    val loose = c.copy(minWidth = 0, minHeight = 0)
    val gap = m.chipGap.roundToPx()
    val measured = chips.map { chip -> subcompose(chip.key) { Chip(chip) { onRemove(chip) } }.first().measure(loose) }
    val sample = subcompose("+99") { MoreChip("+99", null) }.first().measure(loose)
    val room = c.maxWidth + gap
    var used = 0
    var n = 0
    while (n < chips.size) {
      val w = measured[n].width + gap
      val rest = if (n + 1 < chips.size) sample.width + gap else 0
      if (used + w + rest > room) break
      used += w
      n++
    }
    val hidden = chips.drop(n)
    val more = if (hidden.isEmpty()) null else subcompose("more") {
      MoreChip("+${hidden.size}", "${hidden.size} more: ${hidden.joinToString(", ") { it.label }}")
    }.first().measure(loose)
    val shown = measured.take(n) + listOfNotNull(more)
    val h = shown.maxOfOrNull { it.height } ?: 0
    layout(c.maxWidth, h) {
      var x = 0
      for (p in shown) {
        p.placeRelative(x, (h - p.height) / 2)
        x += p.width + gap
      }
    }
  }
}

@Composable
private fun Chip(chip: FilterChip, onRemove: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = FilterMenuSpec.metrics(t.shape)
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val chipIn = rememberEntrance(260)
  val fill by animateColorAsState(if (pressed) FilterMenuSpec.fill(t).resolve(dark) else Color.Transparent, tween(140), label = "fill")
  val x by animateColorAsState((if (pressed) FilterMenuSpec.ink(t) else FilterMenuSpec.icon(t)).resolve(dark), tween(140), label = "x")
  Row(
    Modifier
      .graphicsLayer {
        alpha = chipIn.value
        scaleX = 0.9f + 0.1f * chipIn.value
        scaleY = scaleX
      }
      .height(m.chip)
      .background(t.colors.subtle.resolve(dark), RoundedCornerShape(m.rowRadius))
      .padding(start = 8.dp, end = 3.dp),
    horizontalArrangement = Arrangement.spacedBy(2.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    BasicText(
      chip.label,
      Modifier.widthIn(max = 180.dp),
      style = SBText.Caption.style(t, FilterMenuSpec.ink(t).resolve(dark), FontWeight.Medium).copy(textDirection = TextDirection.ContentOrLtr),
      maxLines = 1,
      overflow = TextOverflow.Ellipsis,
    )
    Box(
      Modifier
        .clickable(source, indication = null, role = Role.Button, onClick = onRemove)
        .semantics { contentDescription = "Remove ${chip.label}" }
        .background(fill, RoundedCornerShape(t.shape.radiusSm - 1.dp))
        .size(m.chipRemove),
      contentAlignment = Alignment.Center,
    ) {
      Image(rememberVectorPainter(ChipX), null, Modifier.size(12.dp), colorFilter = ColorFilter.tint(x))
    }
  }
}

/** "+N": the chips that didn't fit, named in full for TalkBack; the number rolls up when it changes */
@Composable
private fun MoreChip(text: String, description: String?) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = FilterMenuSpec.metrics(t.shape)
  Box(
    Modifier
      .then(if (description != null) Modifier.semantics(mergeDescendants = true) { contentDescription = description } else Modifier)
      .height(m.chip)
      .background(t.colors.subtle.resolve(dark), RoundedCornerShape(m.rowRadius))
      .padding(horizontal = 8.dp),
    contentAlignment = Alignment.Center,
  ) {
    key(text) {
      BasicText(text, Modifier.roll(), style = SBText.Caption.style(t, FilterMenuSpec.text(t).resolve(dark), FontWeight.Medium).copy(fontFeatureSettings = "tnum"), maxLines = 1)
    }
  }
}

/** Rises in from 60% below while it fades in, over 300ms – a count that changed */
@Composable
private fun Modifier.roll(): Modifier {
  val p = rememberEntrance(300)
  return graphicsLayer {
    alpha = p.value
    translationY = size.height * 0.6f * (1f - p.value)
  }
}

/** A group's row: the chevron, the label, its number of options and how many are picked; folds the group */
@Composable
private fun GroupHead(
  label: String,
  options: Int,
  picked: Int,
  open: Boolean,
  modifier: Modifier,
  onPress: () -> Unit,
  onClick: () -> Unit,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = FilterMenuSpec.metrics(t.shape)
  val source = remember { MutableInteractionSource() }
  LaunchedEffect(source) { source.interactions.collect { if (it is PressInteraction.Press) onPress() } }
  val motion = LocalStylebaseMotion.current
  // The chevron points down while open and toward the end side while folded (rotate(-90deg) on the web, mirrored)
  val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
  val turn by animateFloatAsState(if (open) 0f else if (rtl) 90f else -90f, if (motion) tween(260, easing = FilterMenuSpec.Ease) else tween(0), label = "chevron")
  Row(
    modifier
      .fillMaxWidth()
      .height(m.groupHead)
      .clip(RoundedCornerShape(m.rowRadius))
      .semantics { stateDescription = if (open) "Expanded" else "Collapsed" }
      .clickable(source, indication = null, role = Role.Button, onClick = onClick)
      .padding(horizontal = 8.dp),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Image(rememberVectorPainter(Chevron), null, Modifier.size(16.dp).rotate(turn), colorFilter = ColorFilter.tint(FilterMenuSpec.icon(t).resolve(dark)))
    // The label and its number of options take the room; the picked count sits at the end (margin-left: auto)
    Row(Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
      BasicText(
        label,
        Modifier.weight(1f, fill = false),
        style = SBText.Footnote.style(t, FilterMenuSpec.ink(t).resolve(dark), FontWeight.Medium).copy(textDirection = TextDirection.ContentOrLtr),
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
      BasicText(
        "%,d".format(java.util.Locale.US, options),
        style = SBText.Caption.style(t, FilterMenuSpec.faint(t).resolve(dark)).copy(fontFeatureSettings = "tnum"),
        maxLines = 1,
      )
    }
    if (picked > 0) {
      key(picked) {
        BasicText(
          "$picked filter${if (picked == 1) "" else "s"}",
          Modifier.roll(),
          style = SBText.Caption.style(t, FilterMenuSpec.muted(t).resolve(dark)).copy(fontFeatureSettings = "tnum"),
          maxLines = 1,
          softWrap = false,
        )
      }
    }
  }
}

/** An option: a checkbox that fills blue and draws its check in, and the label – TalkBack reads it as a checkbox */
@Composable
private fun OptionRow(label: String, checked: Boolean, modifier: Modifier, onPress: () -> Unit, onToggle: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = FilterMenuSpec.metrics(t.shape)
  val source = remember { MutableInteractionSource() }
  LaunchedEffect(source) { source.interactions.collect { if (it is PressInteraction.Press) onPress() } }
  val box by animateColorAsState((if (checked) FilterMenuSpec.accent(t) else FilterMenuSpec.card(t)).resolve(dark), tween(160), label = "box")
  val ring by animateFloatAsState(if (checked) 0f else 1f, tween(160), label = "ring")
  val boxRing = FilterMenuSpec.boxRing(t).resolve(dark)
  val boxShape = RoundedCornerShape(m.boxRadius)
  Row(
    modifier
      .fillMaxWidth()
      .height(m.option)
      .clip(RoundedCornerShape(m.rowRadius))
      .toggleable(checked, source, indication = null, role = Role.Checkbox) { onToggle() }
      .padding(start = 32.dp, end = 8.dp),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Box(
      Modifier
        .sbShadow(listOf(SBShadow(0f, 1f, 1f, 0f, Color.Black.copy(alpha = 0.04f * ring))), boxShape)
        .background(box, boxShape)
        .drawBehind {
          // inset 0 0 0 0.5px – a hairline inside the edge
          val w = 0.5.dp.toPx()
          drawRoundRect(
            boxRing.copy(alpha = boxRing.alpha * ring),
            topLeft = Offset(w / 2, w / 2),
            size = androidx.compose.ui.geometry.Size(size.width - w, size.height - w),
            cornerRadius = androidx.compose.ui.geometry.CornerRadius(m.boxRadius.toPx() - w / 2),
            style = androidx.compose.ui.graphics.drawscope.Stroke(w),
          )
        }
        .size(m.box),
      contentAlignment = Alignment.Center,
    ) {
      if (checked) DrawnTick(FmcTick, 2.4f, FilterMenuSpec.check(t).resolve(dark), Modifier.size(14.dp))
    }
    BasicText(
      label,
      Modifier.weight(1f, fill = false),
      style = SBText.Footnote.style(t, FilterMenuSpec.ink(t).resolve(dark)).copy(textDirection = TextDirection.ContentOrLtr),
      maxLines = 1,
      overflow = TextOverflow.Ellipsis,
    )
  }
}

// The web's 16-grid glyphs: the chevron (1.1 line), the chip's × (1.4 line, drawn at 12) and the check (1.6, on the 24 grid here)
private val Chevron = svgIcon("Chevron", 16f, listOf("M4.5 6.25 8 9.75l3.5-3.5"), width = 1.1f)
private val ChipX = svgIcon("ChipX", 16f, listOf("M4.5 4.5l7 7M11.5 4.5l-7 7"), width = 1.4f)
private val FmcTick = listOf(Offset(6.375f, 12.375f), Offset(10.125f, 16.125f), Offset(17.625f, 7.875f))
